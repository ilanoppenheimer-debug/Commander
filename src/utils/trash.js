import { findActiveByName } from './routineNaming';

// Papelera: reglas puras (sin base de datos). El IO está en db/trash.js.
export const TRASH_DAYS = 30;
const DAY_MS = 86400000;

const ts = (v) => { const t = Date.parse(v ?? ''); return Number.isFinite(t) ? t : null; };

// Días que le quedan a un ítem antes de eliminarse de verdad (0 = se elimina en la próxima apertura).
export const daysLeft = (deletedAt, now = Date.now()) => {
  const t = ts(deletedAt);
  if (t == null) return TRASH_DAYS;
  return Math.max(0, Math.min(TRASH_DAYS, Math.ceil((t + TRASH_DAYS * DAY_MS - now) / DAY_MS)));
};

// Vencido: pasaron los 30 días. Una fecha de borrado en el FUTURO (reloj raro) o ilegible nunca vence.
export const isExpired = (item, now = Date.now()) => {
  const t = ts(item?.deletedAt);
  return t != null && t <= now - TRASH_DAYS * DAY_MS;
};

export const RESTORE_ARCHIVED_REASON = { 'block-closed': 'su bloque ya está cerrado', 'name-conflict': 'ya hay una activa con ese nombre' };
export const restoredArchivedMessage = (reason) => `Volvió archivada: ${RESTORE_ARCHIVED_REASON[reason]}`;

// Cómo vuelve una plantilla de la papelera. Si ya estaba archivada al borrarla, vuelve igual (sin aviso). Si estaba
// activa pero NO puede volver activa, vuelve archivada con la razón: primero "su bloque ya está cerrado"
// (se evalúa antes), después "ya hay una activa con ese nombre" (regla de nombres únicos entre activas).
export const planRoutineRestore = (row, { routines = [], blocks = [] } = {}) => {
  if (row.archived) return { row, archivedReason: null };
  const block = row.blockId != null ? (Array.isArray(blocks) ? blocks : []).find((b) => b?.id === row.blockId) : null;
  if (block && (block.status === 'completed' || block.status === 'archived')) {
    return { row: { ...row, archived: true }, archivedReason: 'block-closed' };
  }
  if (findActiveByName(row.name, routines)) {
    return { row: { ...row, archived: true }, archivedReason: 'name-conflict' };
  }
  return { row, archivedReason: null }; // vuelve tal cual estaba (sin agregarle campos)
};

// Plantillas (filas) que apuntan a un bloque: las que lo tienen como bloque propio o como el que las archivó.
export const routinesReferencingBlock = (routines, blockId) =>
  (Array.isArray(routines) ? routines : []).filter((r) => r && blockId != null && (r.blockId === blockId || r.archivedByBlockId === blockId));

// Un bloque vuelve SIEMPRE como borrador (nunca activo: no pisa al bloque activo de hoy) y con su id si está libre;
// si el id ya existe, entra con id nuevo (`newId`) y las plantillas que apuntaban al viejo no lo enlazan.
export const planBlockRestore = (row, existingIds, makeId) => {
  const taken = (existingIds instanceof Set ? existingIds : new Set(existingIds || [])).has(row?.id);
  const { startedAt, completedAt, ...rest } = row || {}; // eslint-disable-line no-unused-vars
  return { row: { ...rest, status: 'draft', ...(taken || row?.id == null ? { id: makeId() } : {}) }, idChanged: taken || row?.id == null };
};
