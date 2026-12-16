// Reglas PURAS de «dónde voy» en la sesión activa (vista nueva, zona 1). Sin React ni store: reciben la lista de ejercicios del store.
//
// Serie pendiente  = serie (no nula) con `completed` distinto de true.
// Ejercicio pendiente = no está finalizado (`finishedAt` vacío) y tiene al menos una serie pendiente.
//   Un ejercicio finalizado con series sin hacer (el atleta saltó) NO cuenta: no es «en curso».
// Serie actual de un ejercicio = la PRIMERA serie pendiente (por posición). Se recalcula siempre desde los datos, así que
//   borrar una serie, deshacer o agregar una cambian la serie actual solas.
// Unidad = ejercicio suelto, o todos los miembros de un mismo `supersetId` (un solo grupo, ancla = su primer miembro en la lista).
// Ejercicio en curso = dentro de la primera unidad (en el orden de la sesión) que tenga algún ejercicio pendiente:
//   · suelto → ese ejercicio;
//   · superset → el que toca en la ronda: r = la menor «primera serie pendiente» entre los miembros pendientes, y entre ellos el primero
//     en el orden de la lista con esa ronda (mismo criterio que describeNextSet: un miembro con menos series se salta las rondas que no tiene).
// Si no queda nada pendiente → null (sesión completa).

const setsOf = (ex) => (Array.isArray(ex?.sets) ? ex.sets : []);

export const firstPendingSetIndex = (ex) => setsOf(ex).findIndex((s) => s && !s.completed);

export const isExercisePending = (ex) => !!ex && !ex.finishedAt && firstPendingSetIndex(ex) >= 0;

// Series hechas / totales de toda la sesión (las series nulas no cuentan).
export const progressCounts = (exercises) => {
  let done = 0; let total = 0;
  for (const ex of Array.isArray(exercises) ? exercises : []) {
    for (const s of setsOf(ex)) { if (!s) continue; total += 1; if (s.completed) done += 1; }
  }
  return { done, total };
};

export const currentExerciseId = (exercises) => {
  const list = Array.isArray(exercises) ? exercises : [];
  const seen = new Set();
  for (const ex of list) {
    if (!ex) continue;
    if (!ex.supersetId) { if (isExercisePending(ex)) return ex.id; continue; }
    if (seen.has(ex.supersetId)) continue;
    seen.add(ex.supersetId);
    const pending = list.filter((e) => e?.supersetId === ex.supersetId && isExercisePending(e));
    if (pending.length === 0) continue;
    const round = Math.min(...pending.map(firstPendingSetIndex));
    return pending.find((e) => firstPendingSetIndex(e) === round).id;
  }
  return null;
};

// Resumen de una línea para la fila plegada: la serie que sigue; si todas están hechas, la última. null si no tiene series.
export const summarySetIndex = (ex) => {
  const i = firstPendingSetIndex(ex);
  if (i >= 0) return i;
  for (let k = setsOf(ex).length - 1; k >= 0; k--) if (setsOf(ex)[k]) return k;
  return -1;
};
