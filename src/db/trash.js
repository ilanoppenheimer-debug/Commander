import { db } from './database';
import { createAutoBackup } from '../services/backupService';
import { isExpired, planRoutineRestore, planBlockRestore } from '../utils/trash';

// Papelera de sesiones y plantillas (tabla aparte `trash`). Mover a la papelera saca la fila de `history` /
// `routines`, así que TODO lo que lee esas tablas (historial, 1RM, CONTEXTO, reportes, conteos de bloque, series por
// ejercicio, exportaciones) la deja de ver sin filtrar nada. Se actúa por FILA (_id), nunca por historyId/routineId:
// dos filas con el mismo routineId son dos plantillas distintas.
//   trash: { id, kind: 'session' | 'routine' | 'block', deletedAt (ISO), name, data: <la fila completa, con su _id> }

const moveToTrash = (kind, table, key) =>
  db.transaction('rw', table, db.trash, async () => {
    const row = await table.get(key);
    if (!row) return false;
    await db.trash.add({ kind, deletedAt: new Date().toISOString(), name: row.name || '', data: row });
    await table.delete(key);
    return true;
  });

export const trashSession = (_id) => moveToTrash('session', db.history, _id);
export const trashRoutine = (_id) => moveToTrash('routine', db.routines, _id);
// Bloques: la clave es `id` (string), no `_id`.
export const trashBlock = (id) => moveToTrash('block', db.blocks, id);
const newBlockId = () => `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const getTrash = () => db.trash.orderBy('deletedAt').reverse().toArray();

// Restaura un ítem. Devuelve { ok, kind, name, archivedReason } (archivedReason: 'block-closed' | 'name-conflict' |
// null). Una plantilla que no puede volver activa vuelve ARCHIVADA, nunca se rechaza.
export const restoreTrashItem = (id) =>
  db.transaction('rw', db.history, db.routines, db.blocks, db.trash, async () => {
    const item = await db.trash.get(id);
    if (!item) return { ok: false, reason: 'not-found' };
    if (item.kind === 'block') {
      const ids = new Set((await db.blocks.toArray()).map((b) => b.id));
      const { row: blockRow, idChanged } = planBlockRestore(item.data, ids, newBlockId);
      await db.blocks.put(blockRow);
      await db.trash.delete(id);
      return { ok: true, kind: 'block', name: item.name, archivedReason: null, restoredAsDraft: true, idChanged };
    }
    const table = item.kind === 'routine' ? db.routines : db.history;
    let row = item.data;
    let archivedReason = null;
    if (item.kind === 'routine') {
      const [routines, blocks] = await Promise.all([db.routines.toArray(), db.blocks.toArray()]);
      ({ row, archivedReason } = planRoutineRestore(row, { routines, blocks }));
    }
    // Vuelve con su _id original si está libre; si no, entra como fila nueva.
    if (row._id != null && (await table.get(row._id))) { const { _id, ...rest } = row; row = rest; } // eslint-disable-line no-unused-vars
    await table.put(row);
    await db.trash.delete(id);
    return { ok: true, kind: item.kind, name: item.name, archivedReason };
  });

export const deleteTrashItem = (id) => db.trash.delete(id);
export const emptyTrash = async () => { const n = await db.trash.count(); await db.trash.clear(); return n; };

// Elimina de verdad lo que lleva 30 días o más. Se llama al abrir la app. Hace un backup automático ANTES, solo si
// hay algo que eliminar; si el backup falla no elimina nada (se reintenta la próxima apertura).
export const purgeExpiredTrash = async (now = Date.now()) => {
  const expired = (await db.trash.toArray()).filter((t) => isExpired(t, now));
  if (expired.length === 0) return { purged: 0 };
  const backup = await createAutoBackup('pre-trash-purge');
  if (!backup.success) return { purged: 0, skipped: 'backup-failed' };
  await db.trash.bulkDelete(expired.map((t) => t.id));
  return { purged: expired.length };
};
