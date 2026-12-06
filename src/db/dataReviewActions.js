// "Revisar datos" con acciones: ÚNICO lugar de la función que escribe. Toda acción pasa por runAction:
//   1. relee los datos y vuelve a detectar el hallazgo (si ya no está, no hace nada);
//   2. backup automático previo (si falla, no escribe nada);
//   3. aplica en UNA transacción y guarda en `reviewUndoV1` cómo estaban las filas (diario de Deshacer);
//   4. Deshacer repone esas filas, pero solo las que siguen como las dejó la acción (nunca pisa lo que cambió después).
// Los descartes ("falso positivo") viven en `reviewDismissedV1`; valen mientras la huella del hallazgo siga igual.
import { db } from './database';
import { loadReviewSnapshot } from './dataReview';
import { DETECTORS, runDetectors } from '../utils/dataReview/registry';
import { planAction, actionSummary, applyDismissals, fingerprint } from '../utils/dataReview/actions';
import { stableId } from '../utils/dataReview/shared';
import { createAutoBackup, downloadBackupAsFile } from '../services/backupService';
import { applyTaxonomyMigration } from './migrations/migrateTaxonomyV1';
import { DEDUPE_ROUTINES_FLAG, rollbackRoutineDedupe } from './migrations/migrateDedupeRoutines';
import { restoreTrashItem } from './trash';
import { logger } from '../services/logger';

export const UNDO_KEY = 'reviewUndoV1';
export const DISMISSED_KEY = 'reviewDismissedV1';
export const UNDO_MAX = 10;
export const UNDO_DAYS = 30;
const DAY_MS = 86400000;

const getSet = async (key, fallback) => (await db.settings.get(key))?.value ?? fallback;
const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((kk) => [kk, x[kk]])) : x));
const rowHash = (row) => (row ? stableId('row', [stable(row)]) : null);

// ── revisar (con acciones y descartes) ──────────────────────────────────────────────────────────────────────────────
export const reviewWithActions = async (detectors = DETECTORS) => {
  const snapshot = await loadReviewSnapshot();
  const raw = runDetectors(snapshot, detectors);
  for (const g of raw.groups) for (const f of g.findings) { f.fingerprint = fingerprint(f); f.action = actionSummary(planAction(f, snapshot)); }
  const dismissedMap = await getSet(DISMISSED_KEY, {});
  const { result, dismissed, stale } = applyDismissals(raw, dismissedMap, { detectorsRun: detectors.map((d) => d.id) });
  if (stale.length) { // el dato cambió o ya no existe: el descarte deja de valer
    const next = { ...dismissedMap }; for (const id of stale) delete next[id];
    await db.settings.put({ key: DISMISSED_KEY, value: next });
  }
  return { result, dismissed };
};

export const dismissFinding = async (f) => {
  const map = await getSet(DISMISSED_KEY, {});
  map[f.id] = { at: new Date().toISOString(), fingerprint: f.fingerprint ?? fingerprint(f), what: f.what };
  await db.settings.put({ key: DISMISSED_KEY, value: map });
};
export const restoreDismissed = async (id) => {
  const map = await getSet(DISMISSED_KEY, {});
  if (!(id in map)) return false;
  delete map[id];
  await db.settings.put({ key: DISMISSED_KEY, value: map });
  return true;
};

// ── diario de Deshacer ──────────────────────────────────────────────────────────────────────────────────────────────
const live = (entries, now = Date.now()) => (Array.isArray(entries) ? entries : []).filter((e) => e && now - Date.parse(e.at) < UNDO_DAYS * DAY_MS).slice(0, UNDO_MAX);

// Cambios recientes: el diario nuevo + el registro del orden de plantillas anterior (routinesDedupeV1), que sigue siendo deshacible.
export const getRecentChanges = async () => {
  const entries = live(await getSet(UNDO_KEY, []));
  const legacy = await getSet(DEDUPE_ROUTINES_FLAG, null);
  const out = entries.map(({ id, at, label }) => ({ id, at, label }));
  if (legacy?.appliedAt) out.push({ id: 'legacy-dedupe', at: legacy.appliedAt, label: `Orden de plantillas · ${legacy.removed?.length || 0} quitadas, ${legacy.archived?.length || 0} archivadas`, legacy: true });
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
};

const describe = (plan, f) => {
  const what = String(f.what).replace(/^«?(.*?)»?:.*$/s, '$1');
  return `${plan.label} · ${what.length > 60 ? `${what.slice(0, 57)}…` : what}`;
};

// ── ejecutar ───────────────────────────────────────────────────────────────────────────────────────────────────────
const TABLES = () => ({ history: db.history, routines: db.routines, blocks: db.blocks });

const runTaxonomy = async () => {
  try { await downloadBackupAsFile(); } catch { return { ok: false, reason: 'download-failed' }; }
  const r = await applyTaxonomyMigration({ backupDownloaded: true });
  if (!r.ok) return { ok: false, reason: r.reason };
  logger.info('review:taxonomy', { ran: r.ran });
  return { ok: true, ran: r.ran, undoable: false };
};

export const runAction = async (finding) => {
  const detector = DETECTORS.find((d) => d.id === finding?.detector);
  if (!detector) return { ok: false, reason: 'no-detector' };
  const snapshot = await loadReviewSnapshot();
  const found = detector.run(snapshot).find((x) => x.id === finding.id);
  if (!found) return { ok: false, reason: 'gone' };   // ya no aplica (la data cambió)
  const plan = planAction(found, snapshot);
  if (!plan) return { ok: false, reason: 'no-action' };
  if (plan.type === 'taxonomy') return runTaxonomy();

  let backup;
  try { backup = await createAutoBackup(`pre-review-${plan.type}`); } catch (e) { backup = { success: false, error: String(e) }; }
  if (!backup?.success) return { ok: false, reason: 'backup-failed' };

  const entry = { id: `rv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString(), type: plan.type, label: describe(plan, found), ops: [] };
  try {
    await db.transaction('rw', db.history, db.routines, db.blocks, db.trash, db.settings, async () => {
      const t = TABLES();
      for (const op of plan.ops) {
        const table = t[op.table];
        const before = await table.get(op.key);
        if (!before) throw new Error(`fila inexistente ${op.table}:${op.key}`);
        if (op.op === 'patch') {
          const next = { ...before, ...op.patch };
          await table.put(next);
          entry.ops.push({ table: op.table, key: op.key, before, afterHash: rowHash(await table.get(op.key)) });
        } else if (op.op === 'delete') {
          await table.delete(op.key);
          entry.ops.push({ table: op.table, key: op.key, before, afterHash: null });
        } else { // trash
          const trashId = await db.trash.add({ kind: op.kind, deletedAt: new Date().toISOString(), name: before.name || '', data: before });
          await table.delete(op.key);
          entry.ops.push({ table: op.table, key: op.key, trashId });
        }
      }
      const journal = live(await getSet(UNDO_KEY, []));
      await db.settings.put({ key: UNDO_KEY, value: [entry, ...journal].slice(0, UNDO_MAX) });
    });
  } catch (e) {
    logger.error('review:action write failed', { type: plan.type, error: String(e) });
    return { ok: false, reason: 'write-failed' };
  }
  logger.info('review:action', { type: plan.type, ops: entry.ops.length });
  // Verificación: el hallazgo tiene que haber desaparecido. Si no, se avisa en el registro (no se deshace sola).
  const after = detector.run(await loadReviewSnapshot());
  if (after.some((x) => x.id === found.id)) logger.warn('review:action: el hallazgo sigue después de aplicar', { type: plan.type, id: found.id });
  return { ok: true, undoable: true, entryId: entry.id, label: entry.label };
};

// ── Deshacer ───────────────────────────────────────────────────────────────────────────────────────────────────────
export const undoChange = async (id) => {
  if (id === 'legacy-dedupe') {
    const r = await rollbackRoutineDedupe();
    return r.ok ? { ok: true, restored: r.restored ?? 0, skipped: 0 } : { ok: false, reason: r.reason };
  }
  const journal = await getSet(UNDO_KEY, []);
  const entry = (Array.isArray(journal) ? journal : []).find((e) => e.id === id);
  if (!entry) return { ok: false, reason: 'not-found' };
  let restored = 0; let skipped = 0;
  const t = TABLES();
  for (const op of entry.ops) {
    if (op.trashId != null) { // se mandó a la Papelera: se saca de ahí (si ya no está, no hay nada que devolver)
      const r = await restoreTrashItem(op.trashId);
      if (r.ok) restored += 1; else skipped += 1;
      continue;
    }
    const table = t[op.table];
    const ok = await db.transaction('rw', table, async () => {
      const current = await table.get(op.key);
      if (op.afterHash == null) { if (current) return false; await table.put(op.before); return true; } // fila borrada: se reinserta si su clave sigue libre
      if (!current || rowHash(current) !== op.afterHash) return false;                                  // cambió después de la acción: no se pisa
      await table.put(op.before); return true;
    });
    if (ok) restored += 1; else skipped += 1;
  }
  await db.settings.put({ key: UNDO_KEY, value: journal.filter((e) => e.id !== id) });
  logger.info('review:undo', { id, restored, skipped });
  return { ok: true, restored, skipped };
};
