import { db } from '../db/database';
import { useSessionStore } from '../stores/sessionStore';
import { applyMetaChanges, renameInMeta, readStoredMeta, loadExerciseMeta } from '../constants/exerciseMetadata';
import { DEFAULT_EXERCISE_DB } from '../constants/gymConstants';
import { getFamilyEntry } from '../constants/exerciseFamilies';
import { sameExercise, buildDisplayNameIndex, displayNameFor } from './exerciseName';
import { writeVerified } from './verifiedStorage';
import { unionContext, unionImplements, implementName } from './unionImplements';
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

const NINGUNO = { origin: null, destination: null };
const moves = (ex, from, to) => ex?.name !== to && sameExercise(ex?.name, from);
const lacks = (ex, name) => !ex?.equipment && sameExercise(ex?.name, name);

// Una fila (sesión, plantilla) o lo de la papelera con `from` —en cualquier escritura— pasado a `to`; la misma fila si no cambia.
// Al unir, además, se anota el implemento donde falta (ver unionImplements): nunca se reemplaza uno.
const renameIn = (row, from, to, add = NINGUNO) => {
  let changed = false;
  const exercises = list(row?.exercises).map((ex) => {
    let next = ex;
    if (moves(ex, from, to)) next = { ...ex, name: to, ...(add.origin && !ex.equipment ? { equipment: add.origin } : {}) };
    else if (add.destination && lacks(ex, to)) next = { ...ex, equipment: add.destination };
    if (next !== ex) changed = true;
    return next;
  });
  return changed ? { ...row, exercises } : row;
};
const changedRows = (rows, from, to, add) => rows.map((r) => [r, renameIn(r, from, to, add)]).filter(([a, b]) => a !== b).map(([, b]) => b);
// Cuántas filas tienen el ejercicio que se renombra, y cuántas reciben implemento en lo que ya era del destino.
const countMoved = (rows, from, to) => rows.filter((r) => list(r.exercises).some((ex) => moves(ex, from, to))).length;
const countAnnotated = (rows, to, add) => (add.destination ? rows.filter((r) => list(r.exercises).some((ex) => lacks(ex, to))).length : 0);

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

  const add = willMerge ? unionImplements(historyRows, unionContext(oldName, to)) : NINGUNO;
  const annotated = countAnnotated(historyRows, to, add);

  return {
    ok: true,
    oldName,
    newName: to,
    sessionsAffected: countMoved(historyRows, oldName, to),
    routinesAffected: countMoved(routineRows, oldName, to),
    annotation: annotated ? { sessions: annotated, name: to, implement: implementName(add.destination) } : null,
    willMerge,
    mergedMetaPreview: willMerge ? renameInMeta(loadExerciseMeta(), oldName, to, { union: true }).merged : null,
    caseOnly,
    changes,
  };
};

// Historial, papelera, plantillas y propios, todo o nada. Se lee DENTRO de la transacción: una sesión guardada mientras tanto
// también cambia de nombre y no se pisa.
const renameInDb = (from, to, union) => db.transaction('rw', db.history, db.routines, db.trash, db.customExercises, async () => {
  const history = await db.history.toArray();
  const add = union ? unionImplements(history, union) : NINGUNO; // con el historial de antes de unir
  const sessions = changedRows(history, from, to, add);
  if (sessions.length) await db.history.bulkPut(sessions);

  // Lo que está en la papelera se renombra también: si no, al restaurarlo volvería con el nombre viejo.
  const trash = (await db.trash.toArray()).map((t) => [t, renameIn(t?.data, from, to, add)]).filter(([t, data]) => data !== t?.data)
    .map(([t, data]) => ({ ...t, data }));
  if (trash.length) await db.trash.bulkPut(trash);

  const routineRows = await db.routines.toArray();
  const routines = changedRows(routineRows, from, to, add);
  if (routines.length) await db.routines.bulkPut(routines);

  // Unique index on customExercises.name. Los del nombre viejo salen; el nuevo entra solo si no está ya como propio, en el
  // catálogo o en la tabla.
  const customs = await db.customExercises.toArray();
  const old = customs.filter((r) => sameExercise(r.name, from));
  await db.customExercises.bulkDelete(old.map((r) => r._id));
  const alreadyThere = officialName(to) || customs.some((r) => !old.includes(r) && sameExercise(r.name, to));
  if (!alreadyThere) await db.customExercises.put({ name: to });

  return { sessionsChanged: countMoved(history, from, to), routinesChanged: countMoved(routineRows, from, to), sessionsAnnotated: countAnnotated(history, to, add) };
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

    const union = willMerge ? unionContext(from, to) : null; // lo que dicen las fichas antes de escribirlas
    const meta = readStoredMeta();
    const next = renameInMeta(willMerge ? meta.all : applyMetaChanges(meta.all, changes), from, to, { union: willMerge }).all;
    written.push(writeVerified(meta.key, JSON.stringify(next)));
    if (!written.at(-1).ok) return fail('write-failed');

    if (ready) {
      written.push(writeReadyRaw(ready));
      if (!written.at(-1).ok) return fail('write-failed');
    }

    const counts = await renameInDb(from, to, union);
    logger.info('renameExercise', { from, to, ...counts, willMerge });
    return { ok: true, from, to, ...counts, willMerge };
  } catch (e) {
    return fail('write-failed', e);
  }
};
