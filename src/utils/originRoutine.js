// Plantilla de origen de la sesión: la fila de mayor _id con ese routineId (por si hubiera repetidas), o null. Puede estar archivada.
export const originRow = (routines, routineId) => {
  if (!routineId || !Array.isArray(routines)) return null;
  return routines
    .filter((r) => (r.routineId ?? r.id) === routineId)
    .reduce((best, r) => (!best || r._id > best._id ? r : best), null);
};
