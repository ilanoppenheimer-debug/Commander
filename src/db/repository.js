import { db } from './database';
import { escriturasBloqueadas } from '../utils/escrituras';

// ── History ────────────────────────────────────────────────────────────────
export const saveSession = (session) =>
  db.history.put({ ...session, updatedAt: new Date().toISOString() });

// Cierre de sesión: guarda por historyId (upsert). `history` tiene clave autoincremental (_id) e índice NO único en historyId, así
// que un `put` sin _id siempre INSERTA; acá, si ya hay una fila con ese historyId (un cierre anterior que falló a mitad), se
// reutiliza su _id y se la reemplaza: reintentar no duplica la sesión. Solo lo usa el cierre; el editor sigue con saveSession.
export const saveClosedSession = (session) =>
  db.transaction('rw', db.history, async () => {
    const existing = session.historyId != null ? await db.history.where('historyId').equals(session.historyId).first() : null;
    return db.history.put({ ...session, ...(existing ? { _id: existing._id } : {}), updatedAt: new Date().toISOString() });
  });

export const getSessionById = (historyId) =>
  db.history.where('historyId').equals(historyId).first();

export const getAllHistory = () =>
  db.history.orderBy('completedAt').reverse().toArray();

// ── Routines ───────────────────────────────────────────────────────────────
// `routines` tiene clave autoincremental (_id) e índice NO único en routineId, así que un `put` sin _id
// siempre INSERTA. Para que guardar una rutina con un id que ya existe (import en modo "replace") la
// ACTUALICE en vez de agregar otra fila, se busca por routineId y se reutiliza su _id.
//  - Si la rutina trae _id (viene de la lista y se edita), manda ese: se actualiza esa fila.
//  - Si no trae _id y ya hay fila(s) con ese routineId, se actualiza una sola (la de mayor _id): no se tocan
//    las demás. Los duplicados que ya existan en la base se resuelven aparte, no acá.
//  - lastPerformed se conserva de la fila existente cuando la rutina entrante no lo define (un replace no debe
//    borrar cuándo la hiciste). archived queda en false salvo que la entrante diga otra cosa: reimportar una
//    rutina es para usarla, así que una archivada vuelve a la lista activa.
export const saveRoutine = (routine) =>
  db.transaction('rw', db.routines, async () => {
    const now = new Date().toISOString();
    let existing = null;
    if (routine._id == null && routine.id != null) {
      const rows = await db.routines.where('routineId').equals(routine.id).toArray();
      existing = rows.reduce((best, r) => (!best || r._id > best._id ? r : best), null);
    }
    const row = { ...routine };
    if (existing) {
      row._id = existing._id;
      if (row.lastPerformed === undefined && existing.lastPerformed !== undefined) row.lastPerformed = existing.lastPerformed;
      // Reimportar es para usarla: la fila vuelve a quedar activa aunque estuviera archivada.
      if (row.archived === undefined) row.archived = false;
    }
    return db.routines.put({
      ...row,
      routineId: routine.id,
      updatedAt: now,
      createdAt: routine.createdAt || now,
    });
  });

// Marca "última vez" de la plantilla que se acaba de entrenar. Toca la misma fila que saveRoutine (la de mayor _id) y
// solo lastPerformed: no cambia nombre, ejercicios ni archived. Si la plantilla ya no existe, no hace nada.
export const markRoutinePerformed = (routineId, whenISO = new Date().toISOString()) =>
  db.transaction('rw', db.routines, async () => {
    if (routineId == null) return false;
    const rows = await db.routines.where('routineId').equals(routineId).toArray();
    const row = rows.reduce((best, r) => (!best || r._id > best._id ? r : best), null);
    if (!row) return false;
    await db.routines.put({ ...row, lastPerformed: whenISO });
    return true;
  });

export const getAllRoutines = () => db.routines.toArray();

// ── Custom Exercises ───────────────────────────────────────────────────────
export const getCustomExercises = () =>
  db.customExercises.toArray().then(rows => rows.map(r => r.name));

export const addCustomExercise = (name) =>
  db.customExercises.put({ name });

export const removeCustomExercise = (name) =>
  db.customExercises.where('name').equals(name).delete();

// ── Settings ───────────────────────────────────────────────────────────────
export const getSetting = async (key) => {
  const row = await db.settings.get(key);
  return row?.value;
};

// Con una restauración en curso no se escribe (ver utils/escrituras).
export const setSetting = (key, value) =>
  (escriturasBloqueadas() ? Promise.resolve() : db.settings.put({ key, value }));

export const deleteSetting = (key) =>
  (escriturasBloqueadas() ? Promise.resolve() : db.settings.delete(key));

// ── Bulk operations ────────────────────────────────────────────────────────
export const getDatabaseCounts = async () => ({
  history:         await db.history.count(),
  routines:        await db.routines.count(),
  trash:           await db.trash.count(),
  customExercises: await db.customExercises.count(),
  logs:            await db.logs.count(),
});

export const clearAllData = () =>
  db.transaction('rw', db.history, db.routines, db.customExercises, db.settings, db.logs, db.trash,
    () => Promise.all([
      db.history.clear(),
      db.routines.clear(),
      db.customExercises.clear(),
      db.settings.clear(),
      db.logs.clear(),
      db.trash.clear(),
    ])
  );
