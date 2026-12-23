// Cierre automático del ejercicio (solo vista nueva): sin finishedAt el reporte pierde el «Tiempo» de ese ejercicio y el del siguiente.
// Unidad = ejercicio suelto, o todos los miembros de un superset. Cada función recibe la lista del store y devuelve { [exId]: finishedAt | null }
// con lo que hay que cambiar (vacío = nada). Sin campos nuevos en la sesión: la hora de antes de reabrir vive en memoria.

const setsOf = (ex) => (Array.isArray(ex?.sets) ? ex.sets : []).filter(Boolean);

export const unitOf = (exercises, exId) => {
  const ex = exercises.find((e) => e?.id === exId);
  if (!ex) return [];
  return ex.supersetId ? exercises.filter((e) => e?.supersetId === ex.supersetId) : [ex];
};

const pendingCount = (unit) => unit.reduce((n, e) => n + setsOf(e).filter((s) => !s.completed).length, 0);
const hasDone = (unit) => unit.some((e) => setsOf(e).some((s) => s.completed));
const stampOpen = (unit, at) => Object.fromEntries(unit.filter((e) => !e.finishedAt).map((e) => [e.id, at])); // nunca pisa una hora que ya existe

export const snapshotFinished = (exercises, exId) => Object.fromEntries(unitOf(exercises, exId).map((e) => [e.id, e.finishedAt ?? null]));

export const reopen = (exercises, exId) => Object.fromEntries(unitOf(exercises, exId).filter((e) => e.finishedAt).map((e) => [e.id, null]));

// Se llama ANTES de desmarcar: recuerda con qué hora y cuántas pendientes estaba cerrada la unidad.
export const rememberClose = (memory, exercises, exId) => {
  const unit = unitOf(exercises, exId);
  const pending = pendingCount(unit);
  for (const e of unit) if (e.finishedAt) memory.set(e.id, { at: e.finishedAt, pending });
};

export const forgetClose = (memory, exercises, exId) => { for (const e of unitOf(exercises, exId)) memory.delete(e.id); };

// Tras marcar una serie. Corrección (se vuelve a marcar y ya hay series hechas más abajo): recupera la hora de antes. Si no, cierra con `now` cuando no queda nada pendiente.
export const closeAfterComplete = (memory, exercises, exId, now) => {
  const unit = unitOf(exercises, exId);
  const pending = pendingCount(unit);
  const known = unit.filter((e) => memory.has(e.id));
  const lastIndex = Math.max(...unit.map((e) => exercises.indexOf(e)));
  if (known.length && pending <= memory.get(known[0].id).pending && hasDone(exercises.slice(lastIndex + 1))) {
    return Object.fromEntries(known.filter((e) => !e.finishedAt).map((e) => [e.id, memory.get(e.id).at]));
  }
  return pending === 0 && unit.length ? stampOpen(unit, now) : {};
};

// Tras borrar una serie: cierra si no quedó nada pendiente y hay al menos una hecha.
export const closeAfterDelete = (exercises, exId, now) => {
  const unit = unitOf(exercises, exId);
  return pendingCount(unit) === 0 && hasDone(unit) ? stampOpen(unit, now) : {};
};
