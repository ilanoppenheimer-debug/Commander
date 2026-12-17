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

// Entre los miembros pendientes de un grupo, el que toca en la ronda: la menor «primera serie pendiente» y, de ellos, el primero de la lista.
const turnOf = (pending) => {
  const round = Math.min(...pending.map(firstPendingSetIndex));
  return pending.find((e) => firstPendingSetIndex(e) === round);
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
    return turnOf(pending).id;
  }
  return null;
};

// ── Superset en curso (tarjeta única) ────────────────────────────────────────────────────────────────────────────
// Miembros de un grupo, en el orden de la lista.
export const groupMembers = (exercises, supersetId) => (supersetId ? (Array.isArray(exercises) ? exercises : []).filter((e) => e?.supersetId === supersetId) : []);

// El miembro al que le toca (mismo criterio que el ejercicio en curso); null si el grupo no tiene nada pendiente.
export const groupTurn = (members) => {
  const pending = (Array.isArray(members) ? members : []).filter(isExercisePending);
  return pending.length ? turnOf(pending) : null;
};

// «ronda N de M»: M = el mayor número de series entre los miembros; N = la ronda de la serie que toca (la última si no queda nada).
export const groupRoundInfo = (members) => {
  const list = Array.isArray(members) ? members : [];
  const rounds = Math.max(0, ...list.map((e) => setsOf(e).length));
  const pending = list.filter(isExercisePending);
  const round = pending.length ? Math.min(...pending.map(firstPendingSetIndex)) + 1 : rounds;
  return { round: Math.min(round, Math.max(rounds, 1)), rounds };
};

// Quién tocaría DESPUÉS de marcar la serie `setIdx` de `exId` (para «HECHA · SIGUE B»); null si con esa serie el grupo termina.
export const turnAfterCompleting = (members, exId, setIdx) => {
  const sim = (Array.isArray(members) ? members : []).map((e) => (e?.id === exId ? { ...e, sets: setsOf(e).map((s, i) => (i === setIdx && s ? { ...s, completed: true } : s)) } : e));
  return groupTurn(sim);
};

// Resumen de una línea para la fila plegada: la serie que sigue; si todas están hechas, la última. null si no tiene series.
export const summarySetIndex = (ex) => {
  const i = firstPendingSetIndex(ex);
  if (i >= 0) return i;
  for (let k = setsOf(ex).length - 1; k >= 0; k--) if (setsOf(ex)[k]) return k;
  return -1;
};
