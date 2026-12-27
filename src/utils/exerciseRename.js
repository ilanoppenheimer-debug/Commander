import { db } from '../db/database';
import { useSessionStore } from '../stores/sessionStore';
import { applyMetaChanges, renameInMeta, readStoredMeta, loadExerciseMeta } from '../constants/exerciseMetadata';
import { DEFAULT_EXERCISE_DB } from '../constants/gymConstants';
import { getFamilyEntry } from '../constants/exerciseFamilies';
import { sameExercise, buildDisplayNameIndex, displayNameFor } from './exerciseName';
import { writeVerified } from './verifiedStorage';
import { readyAfterRename, writeReadyRaw } from './routineImport/readyRoutine';
import { createAutoBackup } from '../services/backupService';
import { logger } from '../services/logger';

// Custom-only for now: DEFAULT_EXERCISE_DB / EXERCISE_TO_MUSCLE in gymConstants.js are
// hardcoded arrays, not data — a renamed catalogue exercise would fall out of them
// (muscle-group classification, tab membership) with no way to fix it at runtime. Scope
// stays custom until that's addressed separately.
export const canRenameExercise = async (name) => {
  const count = await db.customExercises.where('name').equals(name).count();
  return count > 0;
};

const list = (v) => (Array.isArray(v) ? v : []);
// El nombre del catálogo o de la tabla para ese ejercicio, si está en alguno.
const officialName = (name) => getFamilyEntry(name)?.name ?? DEFAULT_EXERCISE_DB.find((n) => sameExercise(n, name)) ?? null;

// Una fila (sesión, plantilla) o lo de la papelera con `from` —en cualquier escritura— pasado a `to`; la misma fila si no cambia.
const renameIn = (row, from, to) => {
  let changed = false;
  const exercises = list(row?.exercises).map((ex) => {
    if (ex?.name === to || !sameExercise(ex?.name, from)) return ex;
    changed = true;
    return { ...ex, name: to };
  });
  return changed ? { ...row, exercises } : row;
};
const changedRows = (rows, from, to) => rows.map((r) => [r, renameIn(r, from, to)]).filter(([a, b]) => a !== b).map(([, b]) => b);

const activeSessionHas = (name) => list(useSessionStore.getState().session?.exercises).some((ex) => sameExercise(ex?.name, name));

/**
 * Computes what a rename WOULD do, without writing anything. Used both to render the
 * confirmation screen and, re-run internally by renameExercise right before it writes,
 * as the live guard — a preview shown to the user seconds earlier is not trusted blindly
 * at write time.
 *
 * `changes`: what was edited in the form (see applyMetaChanges); it is written together with the rename, and NOT applied when
 * joining an exercise that already exists (that one rules).
 * `newName` comes back as it will be stored: when joining an exercise that already exists, with THAT one's spelling.
 */
export const previewRenameExercise = async (oldName, newName, { changes = [] } = {}) => {
  const typed = (newName || '').trim();
  if (!typed) return { ok: false, reason: 'empty-name' };
  // Literal comparison on purpose: a change that only alters case/accents/spacing
  // ("Remo en punta" -> "Remo en Punta") is a REAL rename — it unifies the stored
  // spelling in history and routines — so it must not be swallowed as 'same-name'.
  if (typed === oldName) return { ok: false, reason: 'same-name' };

  const isCustom = await canRenameExercise(oldName);
  if (!isCustom) return { ok: false, reason: 'not-custom' };
  if (activeSessionHas(oldName)) return { ok: false, reason: 'active-session-conflict' };

  const [historyRows, routineRows, customRows] = await Promise.all([db.history.toArray(), db.routines.toArray(), db.customExercises.toArray()]);
  const caseOnly = sameExercise(oldName, typed);

  // ¿Ya existe otro con ese nombre? En el catálogo, la tabla, los propios, el historial o las plantillas.
  let existing = null;
  if (!caseOnly) {
    const own = customRows.find((r) => r.name === typed) ?? customRows.find((r) => sameExercise(r.name, typed));
    const used = [...historyRows, ...routineRows].flatMap((r) => list(r.exercises)).find((ex) => sameExercise(ex?.name, typed));
    existing = officialName(typed) ?? own?.name ?? (used ? displayNameFor(buildDisplayNameIndex(historyRows), used.name) : null);
  }
  const to = existing ?? typed;
  const willMerge = existing != null;

  return {
    ok: true,
    oldName,
    newName: to,
    sessionsAffected: changedRows(historyRows, oldName, to).length,
    routinesAffected: changedRows(routineRows, oldName, to).length,
    willMerge,
    mergedMetaPreview: willMerge ? renameInMeta(loadExerciseMeta(), oldName, to, { union: true }).merged : null,
    caseOnly,
    changes,
  };
};

// Historial, papelera, plantillas y propios, todo o nada. Se lee DENTRO de la transacción: una sesión guardada mientras tanto
// también cambia de nombre y no se pisa.
const renameInDb = (from, to) => db.transaction('rw', db.history, db.routines, db.trash, db.customExercises, async () => {
  const sessions = changedRows(await db.history.toArray(), from, to);
  if (sessions.length) await db.history.bulkPut(sessions);

  // Lo que está en la papelera se renombra también: si no, al restaurarlo volvería con el nombre viejo.
  const trash = (await db.trash.toArray()).map((t) => [t, renameIn(t?.data, from, to)]).filter(([t, data]) => data !== t?.data)
    .map(([t, data]) => ({ ...t, data }));
  if (trash.length) await db.trash.bulkPut(trash);

  const routines = changedRows(await db.routines.toArray(), from, to);
  if (routines.length) await db.routines.bulkPut(routines);

  // Unique index on customExercises.name. Los del nombre viejo salen; el nuevo entra solo si no está ya como propio, en el
  // catálogo o en la tabla.
  const customs = await db.customExercises.toArray();
  const old = customs.filter((r) => sameExercise(r.name, from));
  await db.customExercises.bulkDelete(old.map((r) => r._id));
  const alreadyThere = officialName(to) || customs.some((r) => !old.includes(r) && sameExercise(r.name, to));
  if (!alreadyThere) await db.customExercises.put({ name: to });

  return { sessionsChanged: sessions.length, routinesChanged: routines.length };
});

/**
 * Renames a custom exercise everywhere it's used as identity (in any spelling of it): db.history, db.routines, db.trash,
 * db.customExercises, the localStorage metadata blob and the ready routine's replacements. Does NOT touch db.backups
 * (historical snapshots, not rewriting the past) and does NOT touch an in-progress session (blocked by the live guard).
 *
 * Order: guards → backup (the whole previous state) → metadata and ready routine, each read back → database in ONE
 * transaction. Whatever fails, what was already written is put back; if that fails too, the reason is 'revert-failed'.
 */
export const renameExercise = async (oldName, newName, { changes = [] } = {}) => {
  const preview = await previewRenameExercise(oldName, newName, { changes });
  if (!preview.ok) return preview;

  const { oldName: from, newName: to, willMerge } = preview;

  const backupResult = await createAutoBackup('pre-rename-exercise');
  if (!backupResult?.success) {
    logger.error('renameExercise: backup failed, aborting', { from, to, error: backupResult?.error });
    return { ok: false, reason: 'backup-failed', error: backupResult?.error };
  }

  const written = []; // lo escrito fuera de la base, para devolverlo
  const fail = (reason, error) => {
    const restored = [...written].reverse().map((w) => w.revert()).every(Boolean);
    logger.error('renameExercise: failed', { from, to, reason, restored, error: error ? String(error) : null });
    return { ok: false, reason: restored ? reason : 'revert-failed' };
  };

  try {
    const ready = await readyAfterRename(from, to); // solo lee, con los nombres de antes
    if (activeSessionHas(from)) return { ok: false, reason: 'active-session-conflict' };

    const meta = readStoredMeta();
    const next = renameInMeta(willMerge ? meta.all : applyMetaChanges(meta.all, changes), from, to, { union: willMerge }).all;
    written.push(writeVerified(meta.key, JSON.stringify(next)));
    if (!written.at(-1).ok) return fail('write-failed');

    if (ready) {
      written.push(writeReadyRaw(ready));
      if (!written.at(-1).ok) return fail('write-failed');
    }

    const counts = await renameInDb(from, to);
    logger.info('renameExercise', { from, to, ...counts, willMerge });
    return { ok: true, from, to, ...counts, willMerge };
  } catch (e) {
    return fail('write-failed', e);
  }
};
