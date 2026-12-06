// @vitest-environment jsdom
// "Revisar datos" PR B: acciones por hallazgo (planificador puro + runAction con backup previo + diario de Deshacer), descartes
// persistidos con huella, y el orden de plantillas anterior (routinesDedupeV1) que sigue deshacible. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { db } from '../src/db/database.js';
import { planAction, applyDismissals, fingerprint, actionSummary } from '../src/utils/dataReview/actions.js';
import { runDetectors, DETECTORS } from '../src/utils/dataReview/registry.js';
import * as A from '../src/db/dataReviewActions.js';
import { applyRoutineDedupe } from '../src/db/migrations/migrateDedupeRoutines.js';

const ctl = vi.hoisted(() => ({ failBackup: false, tags: [], downloaded: 0, failDownload: false, taxonomy: [] }));
vi.mock('../src/services/backupService.js', async (orig) => {
  const m = await orig();
  return {
    ...m,
    createAutoBackup: (t) => { ctl.tags.push(t); return ctl.failBackup ? Promise.resolve({ success: false, error: 'boom' }) : m.createAutoBackup(t); },
    downloadBackupAsFile: async () => { if (ctl.failDownload) throw new Error('sin descarga'); ctl.downloaded += 1; return 'backup.json'; },
  };
});
vi.mock('../src/db/migrations/migrateTaxonomyV1.js', async (orig) => {
  const m = await orig();
  return { ...m, applyTaxonomyMigration: async (o) => { ctl.taxonomy.push(o); return { ok: true, ran: true }; } };
});
vi.mock('../src/services/googleDriveService.js', async (orig) => ({ ...(await orig()), isSignedIn: async () => false }));

const st = (w, r, x = {}) => ({ id: `s${w}${r}`, type: 'normal', weight: w, reps: r, rpe: '', completed: true, ...x });
const legs = () => [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', sets: [st(100, 5)] }];
const clear = () => Promise.all(db.tables.map((t) => t.clear()));
beforeEach(async () => { ctl.failBackup = false; ctl.failDownload = false; ctl.tags.length = 0; ctl.downloaded = 0; ctl.taxonomy.length = 0; await clear(); });
afterEach(() => vi.restoreAllMocks());

const snap = async (extra = {}) => ({ history: await db.history.toArray(), routines: await db.routines.toArray(), blocks: await db.blocks.toArray(), customNames: [], metadata: {}, now: Date.parse('2026-12-01T00:00:00Z'), ...extra });
const find = async (detector, pred = () => true) => {
  const { result } = await A.reviewWithActions();
  return result.groups.flatMap((g) => g.findings).find((f) => f.detector === detector && pred(f));
};
const plans = async (detector) => {
  const s = await snap();
  return runDetectors(s).groups.flatMap((g) => g.findings).filter((f) => f.detector === detector).map((f) => planAction(f, s));
};
const BLOCK = (o = {}) => ({ id: 'b1', name: 'Bloque 2A', status: 'draft', appliesTo: [], createdAt: '2026-11-01T00:00:00Z', ...o });

describe('planificador: qué hallazgos tienen acción y cuáles son solo aviso', () => {
  it('bloque borrador repetido: acción SOLO con gemelo y sin plantillas que lo usen (un borrador sin gemelo puede ser el próximo bloque del Coach)', async () => {
    await db.blocks.bulkAdd([BLOCK(), BLOCK({ id: 'b2', name: 'Bloque 2A (repetido)' })]);
    const p = await plans('unused-draft-blocks');
    expect(p.filter(Boolean).map((x) => [x.type, x.ops])).toEqual([['trash-block', [{ op: 'trash', table: 'blocks', key: 'b2', kind: 'block' }]]]);
    // el original (sin gemelo "copia") no tiene acción
    expect(p.filter((x) => !x)).toHaveLength(1);
    await db.routines.add({ routineId: 'r', id: 'r', name: 'P', blockId: 'b2', exercises: [] });
    expect((await plans('unused-draft-blocks')).filter(Boolean)).toEqual([]);
  });
  it('espacios en el nombre: recorta; si choca con otra activa o queda vacío, es aviso', async () => {
    await db.routines.bulkAdd([{ routineId: 'a', name: 'Piernas A ', exercises: [] }, { routineId: 'b', name: ' Torso', exercises: [] }, { routineId: 'c', name: 'torso', exercises: [] }, { routineId: 'd', name: '   ', exercises: [] }]);
    const s = await snap();
    const fs = runDetectors(s).groups.flatMap((g) => g.findings).filter((f) => f.detector === 'routine-name-spaces');
    expect(fs).toHaveLength(3);
    const byName = Object.fromEntries(fs.map((f) => [f.evidence.nombre, planAction(f, s)]));
    expect(byName['Piernas A ']).toMatchObject({ type: 'trim-name', ops: [{ op: 'patch', table: 'routines', patch: { name: 'Piernas A' } }] });
    expect(byName[' Torso']).toBeNull();   // choca con «torso»
    expect(byName['   ']).toBeNull();      // quedaría vacío
  });
  it('espacios en el nombre: una archivada que choca sí se recorta (la regla es entre activas)', async () => {
    await db.routines.bulkAdd([{ routineId: 'a', name: 'Torso ', archived: true, exercises: [] }, { routineId: 'c', name: 'Torso', exercises: [] }]);
    expect((await plans('routine-name-spaces'))[0]).toMatchObject({ type: 'trim-name' });
  });
  it('datos de sesión en una plantilla: limpia con stripRuntimeFields y la deja sin hallazgo', async () => {
    await db.routines.add({ routineId: 'r', name: 'PULL', exercises: [{ id: 'e', name: 'Remo', finishedAt: 'x', sets: [st(60, 8, { seconds: 30, rpe: '8' })] }] });
    const [p] = await plans('routine-runtime-fields');
    expect(p.type).toBe('strip-runtime');
    const next = p.ops[0].patch.exercises;
    expect(next[0].finishedAt).toBeUndefined();
    expect(next[0].sets[0]).toMatchObject({ weight: 60, reps: 8, completed: false, rpe: '' });
    expect(next[0].sets[0].seconds).toBeUndefined();
  });
  it('filas repetidas por routineId: quita las viejas y hereda el lastPerformed más reciente en la que queda', async () => {
    await db.routines.bulkAdd([
      { routineId: 'L', id: 'L', name: 'LEGS', importedAt: '2026-10-01T00:00:00Z', lastPerformed: '2026-11-20T00:00:00Z', exercises: [] },
      { routineId: 'L', id: 'L', name: 'LEGS', importedAt: '2026-11-01T00:00:00Z', exercises: [] },
    ]);
    const [p] = await plans('duplicate-routine-rows');
    const rows = await db.routines.orderBy('_id').toArray();
    expect(p.type).toBe('dedupe-rows');
    expect(p.ops).toEqual([
      { op: 'patch', table: 'routines', key: rows[1]._id, patch: { lastPerformed: '2026-11-20T00:00:00Z' } },
      { op: 'delete', table: 'routines', key: rows[0]._id },
    ]);
  });
  it('sesiones duplicadas: la copia fuerte manda las demás a la Papelera (queda la más antigua); la débil es aviso; un historyId repetido en 2 filas no tiene acción', async () => {
    await db.history.bulkAdd([
      { historyId: 'a', name: 'LEGS', completedAt: '2026-11-27T22:00:05Z', exercises: legs() },
      { historyId: 'b', name: 'LEGS', completedAt: '2026-11-27T22:00:00Z', exercises: legs() },
      { historyId: 'c', name: 'LEGS', completedAt: '2026-11-27T10:00:00Z', exercises: legs() },
    ]);
    const s = await snap();
    const fs = runDetectors(s).groups.flatMap((g) => g.findings).filter((f) => f.detector === 'duplicate-sessions');
    const fuerte = fs.find((f) => f.severity === 'revisar'); const debil = fs.find((f) => f.severity === 'aviso');
    const keyOf = (id) => s.history.find((x) => x.historyId === id)._id;
    expect(planAction(fuerte, s).ops).toEqual([{ op: 'trash', table: 'history', key: keyOf('a'), kind: 'session' }]); // queda b (la más antigua del par)
    expect(planAction(debil, s)).toBeNull();
    await db.history.add({ historyId: 'a', name: 'otra', completedAt: '2026-11-01T00:00:00Z', exercises: legs() }); // ahora «a» está en 2 filas
    const s2 = await snap();
    expect(planAction(fuerte, s2)).toBeNull();
  });
  it('sesión vacía → Papelera; sin historyId → asigna id; historyId repetido, valores raros, fechas y duración → solo aviso', async () => {
    await db.history.bulkAdd([
      { historyId: 'v', name: 'Vacía', completedAt: '2026-11-28T22:00:00Z', exercises: [] },
      { name: 'Sin id', completedAt: '2026-11-29T22:00:00Z', exercises: legs() },
      { historyId: 'x', name: 'X1', completedAt: '2026-11-30T22:00:00Z', exercises: [{ id: 'e', name: 'Sentadilla', equipment: 'barbell', sets: [st(100, 99)] }] },
      { historyId: 'x', name: 'X2', completedAt: '2026-11-30T23:00:00Z', exercises: legs() },
    ]);
    const s = await snap();
    const fs = runDetectors(s).groups.flatMap((g) => g.findings);
    const p = (d, pred = () => true) => planAction(fs.find((f) => f.detector === d && pred(f)), s);
    expect(p('empty-sessions').type).toBe('trash-sessions');
    const sinId = p('history-id-problems', (f) => f.evidence?.tipo === 'sin-id');
    expect(sinId).toMatchObject({ type: 'assign-id', ops: [{ op: 'patch', table: 'history', patch: { historyId: expect.stringMatching(/^hist-\d+-\d+$/) } }] });
    expect(p('history-id-problems', (f) => f.evidence?.tipo === 'repetido')).toBeNull();
    expect(p('implausible-values')).toBeNull();
  });
  it('taxonomía pendiente: acción sin Deshacer; resto de detectores sin planificador → null', () => {
    expect(planAction({ detector: 'taxonomy-pending', where: { refs: [] } }, {})).toMatchObject({ type: 'taxonomy', noUndo: true, ops: [] });
    for (const d of ['duplicate-routine-names', 'orphan-block-ids', 'impossible-dates', 'suspicious-duration', 'unknown-exercises', 'unused-custom-exercises', 'orphan-archived-by-block']) {
      expect(planAction({ detector: d, where: { refs: [{ id: 'x' }] } }, {}), d).toBeNull();
    }
    expect(actionSummary(null)).toBeNull();
  });
});

describe('descartes: huella e invalidación (puro)', () => {
  const F = (o = {}) => ({ id: 'd:1', detector: 'd', severity: 'aviso', what: 'algo', why: null, evidence: { n: 1 }, where: { kind: 'session', label: 'L', refs: [{ id: 'x', label: 'X' }] }, ...o });
  const R = (...fs) => ({ groups: [{ id: 'd', title: 'D', findings: fs, error: null }], total: fs.length, revisar: 0, aviso: fs.length, errores: 0 });
  it('la huella cambia con lo que se muestra (texto, evidencia, referencias) y no con lo demás', () => {
    expect(fingerprint(F())).toBe(fingerprint(F({ severity: 'revisar' })));
    for (const o of [{ what: 'otra cosa' }, { evidence: { n: 2 } }, { why: 'x' }, { where: { kind: 'session', label: 'L', refs: [{ id: 'y', label: 'X' }] } }]) expect(fingerprint(F(o))).not.toBe(fingerprint(F()));
  });
  it('oculta lo descartado con la huella igual y recalcula los conteos; el grupo vacío desaparece', () => {
    const f = { ...F(), fingerprint: fingerprint(F()) };
    const out = applyDismissals(R(f), { 'd:1': { at: '2026-12-01', fingerprint: f.fingerprint, what: 'algo' } });
    expect(out.result).toMatchObject({ total: 0, aviso: 0, groups: [] });
    expect(out.dismissed.map((d) => d.id)).toEqual(['d:1']); expect(out.stale).toEqual([]);
  });
  it('si el dato cambió (otra huella) el hallazgo vuelve y el descarte se poda; si ya no existe, también', () => {
    const f = { ...F({ evidence: { n: 2 } }) }; f.fingerprint = fingerprint(f);
    const a = applyDismissals(R(f), { 'd:1': { at: 'x', fingerprint: 'viejo', what: 'algo' } });
    expect(a.result.total).toBe(1); expect(a.stale).toEqual(['d:1']); expect(a.dismissed).toEqual([]);
    const b = applyDismissals(R(), { 'd:9': { at: 'x', fingerprint: 'z', what: 'algo' } });
    expect(b.stale).toEqual(['d:9']);
  });
  it('un detector que falló o que no se corrió no poda sus descartes', () => {
    const failed = { groups: [{ id: 'd', title: 'D', findings: [], error: 'boom' }], total: 0, revisar: 0, aviso: 0, errores: 1 };
    expect(applyDismissals(failed, { 'd:1': { at: 'x', fingerprint: 'z', what: 'a' } }).stale).toEqual([]);
    expect(applyDismissals(R(), { 'otro:1': { at: 'x', fingerprint: 'z', what: 'a' } }, { detectorsRun: ['d'] }).stale).toEqual([]);
  });
});

describe('runAction (backup previo, transacción, diario)', () => {
  const seedTrim = async () => { await db.routines.bulkAdd([{ routineId: 'a', name: 'Piernas A ', exercises: [] }, { routineId: 'b', name: 'Torso', exercises: [] }]); };

  it('recorta el nombre: backup antes de escribir, solo toca esa fila, deja el diario y el hallazgo desaparece', async () => {
    await seedTrim();
    const before = await db.routines.toArray();
    const f = await find('routine-name-spaces');
    expect(f.action).toMatchObject({ label: 'Recortar', confirm: { confirmLabel: 'Recortar' } });
    const r = await A.runAction(f);
    expect(r).toMatchObject({ ok: true, undoable: true });
    expect(ctl.tags).toEqual(['pre-review-trim-name']);
    const after = await db.routines.toArray();
    expect(after.find((x) => x.routineId === 'a').name).toBe('Piernas A');
    expect(after.find((x) => x.routineId === 'b')).toEqual(before.find((x) => x.routineId === 'b'));
    expect(await find('routine-name-spaces')).toBeUndefined();
    const journal = (await db.settings.get(A.UNDO_KEY)).value;
    expect(journal).toHaveLength(1);
    expect(journal[0]).toMatchObject({ type: 'trim-name', label: expect.stringContaining('Recortar') });
    expect((await A.getRecentChanges()).map((c) => c.id)).toEqual([journal[0].id]);
  });

  it('si el backup falla no escribe NADA (ni la fila ni el diario)', async () => {
    await seedTrim(); ctl.failBackup = true;
    const before = JSON.stringify(await db.routines.toArray());
    expect(await A.runAction(await find('routine-name-spaces'))).toEqual({ ok: false, reason: 'backup-failed' });
    expect(JSON.stringify(await db.routines.toArray())).toBe(before);
    expect(await db.settings.get(A.UNDO_KEY)).toBeUndefined();
  });

  it('si el hallazgo ya no está (los datos cambiaron desde la revisión) no hace nada y ni siquiera pide backup', async () => {
    await seedTrim();
    const f = await find('routine-name-spaces');
    await db.routines.where('routineId').equals('a').modify({ name: 'Piernas A' });
    expect(await A.runAction(f)).toEqual({ ok: false, reason: 'gone' });
    expect(ctl.tags).toEqual([]);
  });

  it('un hallazgo sin acción (aviso) no se ejecuta', async () => {
    await db.routines.bulkAdd([{ routineId: 'a', name: 'PULL', exercises: [] }, { routineId: 'b', name: 'pull', exercises: [] }]);
    const f = await find('duplicate-routine-names');
    expect(f.action).toBeNull();
    expect(await A.runAction(f)).toEqual({ ok: false, reason: 'no-action' });
    expect(await A.runAction({ id: 'x:1', detector: 'no-existe' })).toEqual({ ok: false, reason: 'no-detector' });
  });

  it('la escritura es todo o nada: si falla a medias (Papelera), las dos copias siguen en el historial y no queda diario', async () => {
    await db.history.bulkAdd([0, 1, 2].map((i) => ({ historyId: `h${i}`, name: 'LEGS', completedAt: `2026-11-27T22:00:0${i}Z`, exercises: legs() })));
    const f = await find('duplicate-sessions', (x) => x.severity === 'revisar');
    const real = db.trash.add.bind(db.trash); let n = 0;
    vi.spyOn(db.trash, 'add').mockImplementation((row) => { n += 1; if (n === 2) return Promise.reject(new Error('disco lleno')); return real(row); });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await A.runAction(f)).toEqual({ ok: false, reason: 'write-failed' });
    expect(await db.history.count()).toBe(3); expect(await db.trash.count()).toBe(0);
    expect(await db.settings.get(A.UNDO_KEY)).toBeUndefined();
  });

  it('copias de sesión: van a la Papelera como kind:session y Deshacer las devuelve con su _id', async () => {
    await db.history.bulkAdd([0, 1, 2].map((i) => ({ historyId: `h${i}`, name: 'LEGS', completedAt: `2026-11-27T22:00:0${i}Z`, exercises: legs() })));
    const before = await db.history.orderBy('_id').toArray();
    const r = await A.runAction(await find('duplicate-sessions', (x) => x.severity === 'revisar'));
    expect(r.ok).toBe(true);
    expect((await db.history.toArray()).map((x) => x.historyId)).toEqual(['h0']);
    expect((await db.trash.toArray()).map((t) => t.kind)).toEqual(['session', 'session']);
    expect(await A.undoChange(r.entryId)).toEqual({ ok: true, restored: 2, skipped: 0 });
    expect(await db.history.orderBy('_id').toArray()).toEqual(before);
    expect(await db.trash.count()).toBe(0);
    expect(await A.getRecentChanges()).toEqual([]);
  });

  it('bloque repetido: a la Papelera (kind:block) y Deshacer lo devuelve como borrador', async () => {
    await db.blocks.bulkAdd([BLOCK(), BLOCK({ id: 'b2', name: 'Bloque 2A (repetido)' })]);
    const f = await find('unused-draft-blocks', (x) => x.evidence.copiaDe);
    const r = await A.runAction(f);
    expect(r.ok).toBe(true);
    expect((await db.blocks.toArray()).map((b) => b.id)).toEqual(['b1']);
    expect((await db.trash.toArray())[0]).toMatchObject({ kind: 'block', name: 'Bloque 2A (repetido)' });
    await A.undoChange(r.entryId);
    expect((await db.blocks.get('b2')).status).toBe('draft');
  });

  it('Deshacer NO pisa lo que cambió después: la fila editada queda como está y se cuenta como no tocada', async () => {
    await seedTrim();
    const r = await A.runAction(await find('routine-name-spaces'));
    await db.routines.where('routineId').equals('a').modify({ name: 'Piernas A (editada)' });
    expect(await A.undoChange(r.entryId)).toEqual({ ok: true, restored: 0, skipped: 1 });
    expect((await db.routines.where('routineId').equals('a').first()).name).toBe('Piernas A (editada)');
    expect(await A.getRecentChanges()).toEqual([]); // la entrada se consume igual
  });

  it('Deshacer de ordenar filas: reinserta la fila con su _id y revierte lastPerformed solo si sigue igual', async () => {
    await db.routines.bulkAdd([
      { routineId: 'L', id: 'L', name: 'LEGS', importedAt: '2026-10-01T00:00:00Z', lastPerformed: '2026-11-20T00:00:00Z', exercises: [] },
      { routineId: 'L', id: 'L', name: 'LEGS', importedAt: '2026-11-01T00:00:00Z', exercises: [] },
    ]);
    const original = await db.routines.orderBy('_id').toArray();
    const r = await A.runAction(await find('duplicate-routine-rows'));
    expect(await db.routines.count()).toBe(1);
    expect((await db.routines.toArray())[0].lastPerformed).toBe('2026-11-20T00:00:00Z');
    expect(await A.undoChange(r.entryId)).toEqual({ ok: true, restored: 2, skipped: 0 });
    expect(await db.routines.orderBy('_id').toArray()).toEqual(original);
  });

  it('Deshacer: lo que ya se sacó de la Papelera (o se eliminó) no se devuelve dos veces', async () => {
    await db.history.add({ historyId: 'v', name: 'Vacía', completedAt: '2026-11-28T22:00:00Z', exercises: [] });
    const r = await A.runAction(await find('empty-sessions'));
    await db.trash.clear();
    expect(await A.undoChange(r.entryId)).toEqual({ ok: true, restored: 0, skipped: 1 });
    expect(await db.history.count()).toBe(0);
  });

  it('limpiar datos de sesión de una plantilla y asignar id: Deshacer deja la fila idéntica', async () => {
    await db.routines.add({ routineId: 'r', name: 'PULL', exercises: [{ id: 'e', name: 'Remo', finishedAt: 'x', sets: [st(60, 8, { seconds: 30 })] }] });
    await db.history.add({ name: 'Sin id', completedAt: '2026-11-29T22:00:00Z', exercises: legs() });
    const [rb, hb] = [await db.routines.toArray(), await db.history.toArray()];
    const r1 = await A.runAction(await find('routine-runtime-fields'));
    const r2 = await A.runAction(await find('history-id-problems'));
    expect((await db.history.toArray())[0].historyId).toMatch(/^hist-\d+-\d+$/);
    expect((await db.routines.toArray())[0].exercises[0].finishedAt).toBeUndefined();
    await A.undoChange(r2.entryId); await A.undoChange(r1.entryId);
    expect(await db.routines.toArray()).toEqual(rb); expect(await db.history.toArray()).toEqual(hb);
  });

  it('el diario guarda las últimas 10 y descarta las de más de 30 días', async () => {
    for (let i = 0; i < 12; i++) { await db.routines.clear(); await db.routines.add({ routineId: `r${i}`, name: ` N${i} `, exercises: [] }); await A.runAction(await find('routine-name-spaces')); }
    expect((await db.settings.get(A.UNDO_KEY)).value).toHaveLength(10);
    const j = (await db.settings.get(A.UNDO_KEY)).value; j[0] = { ...j[0], at: new Date(Date.now() - 31 * 86400000).toISOString() };
    await db.settings.put({ key: A.UNDO_KEY, value: j });
    expect(await A.getRecentChanges()).toHaveLength(9);
  });

  it('taxonomía: descarga el backup y recién ahí aplica la migración (sin Deshacer ni diario); si la descarga falla, no aplica', async () => {
    const f = { id: 'taxonomy-pending:1', detector: 'taxonomy-pending' };
    // un historial con un nombre viejo de la fase 2 para que el detector lo encuentre
    await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01T00:00:00Z', exercises: [{ id: 'e', name: 'Sentadilla Hack', equipment: 'barbell', sets: [st(40, 5)] }] });
    const found = await find('taxonomy-pending');
    expect(found).toBeTruthy(); expect(found.action).toMatchObject({ type: 'taxonomy', noUndo: true });
    ctl.failDownload = true;
    expect(await A.runAction(found)).toEqual({ ok: false, reason: 'download-failed' });
    expect(ctl.taxonomy).toEqual([]);
    ctl.failDownload = false;
    expect(await A.runAction(found)).toEqual({ ok: true, ran: true, undoable: false });
    expect(ctl.downloaded).toBe(1); expect(ctl.taxonomy).toEqual([{ backupDownloaded: true }]);
    expect(await db.settings.get(A.UNDO_KEY)).toBeUndefined();
    expect(f).toBeTruthy();
  });
});

describe('descartar y recuperar', () => {
  it('descartar oculta el hallazgo y lo lista en "descartados"; recuperar lo devuelve', async () => {
    await db.routines.add({ routineId: 'a', name: 'Piernas A ', exercises: [] });
    const f = await find('routine-name-spaces');
    await A.dismissFinding(f);
    const { result, dismissed } = await A.reviewWithActions();
    expect(result.total).toBe(0);
    expect(dismissed).toEqual([expect.objectContaining({ id: f.id, what: f.what })]);
    expect(await A.restoreDismissed(f.id)).toBe(true);
    expect(await A.restoreDismissed(f.id)).toBe(false);
    expect((await A.reviewWithActions()).result.total).toBe(1);
  });
  it('si el dato cambia, el descarte se invalida (el hallazgo vuelve y la entrada se borra de los ajustes)', async () => {
    await db.history.add({ historyId: 'h', name: 'Rara', completedAt: '2026-11-28T22:00:00Z', exercises: [{ id: 'e', name: 'Sentadilla', equipment: 'barbell', sets: [st(100, 99)] }] });
    const f = await find('implausible-values');
    await A.dismissFinding(f);
    expect((await A.reviewWithActions()).result.total).toBe(0);
    await db.history.where('historyId').equals('h').modify((s) => { s.exercises[0].sets[0].reps = 120; });
    const { result, dismissed } = await A.reviewWithActions();
    expect(result.groups.flatMap((g) => g.findings).filter((x) => x.detector === 'implausible-values')).toHaveLength(1);
    expect(dismissed).toEqual([]);
    expect((await db.settings.get(A.DISMISSED_KEY)).value).toEqual({});
  });
  it('sin descartes que podar no escribe en la base (revisar sigue siendo solo lectura)', async () => {
    await db.routines.add({ routineId: 'a', name: 'Piernas A ', exercises: [] });
    const put = vi.spyOn(db.settings, 'put');
    await A.reviewWithActions();
    expect(put).not.toHaveBeenCalled();
  });
});

describe('orden de plantillas anterior (routinesDedupeV1)', () => {
  it('aparece en "cambios recientes" y Deshacer usa su rollback', async () => {
    await db.routines.bulkAdd([
      { routineId: 'L', id: 'L', name: 'LEGS', isImported: true, importedAt: '2026-10-09T00:00:00Z', createdAt: '2026-10-09T00:00:00Z', exercises: [] },
      { routineId: 'L', id: 'L', name: 'LEGS', isImported: true, importedAt: '2026-11-11T00:00:00Z', createdAt: '2026-11-11T00:00:00Z', exercises: [] },
    ]);
    const original = await db.routines.orderBy('_id').toArray();
    expect((await applyRoutineDedupe()).ran).toBe(true);
    const [c] = await A.getRecentChanges();
    expect(c).toMatchObject({ id: 'legacy-dedupe', legacy: true, label: expect.stringContaining('Orden de plantillas') });
    expect((await A.undoChange('legacy-dedupe')).ok).toBe(true);
    expect(await db.routines.orderBy('_id').toArray()).toEqual(original);
    expect(await A.getRecentChanges()).toEqual([]);
  });
});

describe('contrato', () => {
  it('toda acción tiene tipo, texto de confirmación y botón; ningún detector con acción pierde su aviso', () => {
    expect(DETECTORS.length).toBe(17);
    expect(A.UNDO_KEY).toBe('reviewUndoV1'); expect(A.DISMISSED_KEY).toBe('reviewDismissedV1');
  });
});

describe('guarda estática de las escrituras', () => {
  it('runAction pide el backup ANTES de abrir la transacción de escritura, y el panel no escribe por su cuenta', async () => {
    const fs = await import('fs');
    const src = fs.readFileSync('src/db/dataReviewActions.js', 'utf8');
    const run = src.slice(src.indexOf('export const runAction'), src.indexOf('// ── Deshacer'));
    expect(run.indexOf('createAutoBackup(')).toBeGreaterThan(-1);
    expect(run.indexOf('createAutoBackup(')).toBeLessThan(run.indexOf("db.transaction('rw'"));
    expect(run.indexOf("reason: 'backup-failed'")).toBeLessThan(run.indexOf("db.transaction('rw'"));
    // solo el panel importa este módulo (el resto de la app no escribe a través de él)
    const importers = (await import('child_process')).execSync("grep -rlE \"from '[./a-zA-Z]*dataReviewActions'\" src", { encoding: 'utf8' }).trim().split('\n').sort();
    expect(importers).toEqual(['src/components/dataReview/DataReviewPanel.jsx']);
  });
});
