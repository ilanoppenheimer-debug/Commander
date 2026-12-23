// Cierre automático del ejercicio (solo «Diseño nuevo»): PURO, sin React ni store. Trabaja por UNIDAD: un ejercicio suelto, o todos los miembros de un superset.
// Cerrar = poner `finishedAt`; nunca pisa uno que ya existe. Reabrir = dejarlo en null.
// Memoria de correcciones: { [exId]: { finishedAt, pending } }, lo que había antes de desmarcar una serie. Vive solo mientras la app está abierta.
const setsOf = (ex) => (Array.isArray(ex?.sets) ? ex.sets : []);
const pendingIn = (members) => members.reduce((n, e) => n + setsOf(e).filter((s) => s && !s.completed).length, 0);
const hasDone = (ex) => setsOf(ex).some((s) => s?.completed);

export const unitOf = (exercises, exId) => {
  const ex = exercises.find((e) => e?.id === exId);
  if (!ex) return [];
  return ex.supersetId ? exercises.filter((e) => e?.supersetId === ex.supersetId) : [ex];
};
const mapUnit = (exercises, unit, fn) => exercises.map((e) => (unit.includes(e) ? fn(e) : e));

export const closeIfDone = (exercises, exId, now) => {
  const unit = unitOf(exercises, exId);
  if (!unit.some(hasDone) || pendingIn(unit) > 0) return exercises;
  return mapUnit(exercises, unit, (e) => (e.finishedAt ? e : { ...e, finishedAt: now }));
};

export const reopen = (exercises, exId) => mapUnit(exercises, unitOf(exercises, exId), (e) => (e.finishedAt ? { ...e, finishedAt: null } : e));

export const forget = (memory, exercises, exId) => {
  const next = { ...memory };
  for (const e of unitOf(exercises, exId)) delete next[e.id];
  return next;
};

// Antes de reabrir una unidad cerrada (desmarcar o «+ Serie») se anota la hora y cuántas series le quedaban pendientes. Si no estaba cerrada, lo anotado sigue valiendo.
export const remember = (memory, exercises, exId) => {
  const unit = unitOf(exercises, exId);
  if (!unit.some((e) => e.finishedAt)) return memory;
  const pending = pendingIn(unit);
  return { ...memory, ...Object.fromEntries(unit.map((e) => [e.id, { finishedAt: e.finishedAt ?? null, pending }])) };
};

// La única que decide la hora. Corrección (la unidad vuelve a lo que tenía hecho y el atleta ya iba en un ejercicio posterior) → la hora de antes;
// si no, `now` cuando no queda nada pendiente.
export const settle = (exercises, exId, memory, now) => {
  const unit = unitOf(exercises, exId);
  const known = unit.find((e) => memory[e.id]);
  const last = Math.max(...unit.map((e) => exercises.indexOf(e)));
  if (known && pendingIn(unit) <= memory[known.id].pending && exercises.slice(last + 1).some(hasDone)) {
    const restored = mapUnit(exercises, unit, (e) => (!e.finishedAt && memory[e.id]?.finishedAt ? { ...e, finishedAt: memory[e.id].finishedAt } : e));
    return { exercises: closeIfDone(restored, exId, now), memory: forget(memory, exercises, exId) };
  }
  return { exercises: closeIfDone(exercises, exId, now), memory };
};

// `before` / `after`: la lista antes y después de marcar o desmarcar una serie de `exId`.
export const afterToggle = (before, after, exId, { completed, memory, now }) => {
  if (completed) return settle(after, exId, memory, now);
  if (!unitOf(before, exId).some((e) => e.finishedAt)) return { exercises: after, memory };
  return { exercises: reopen(after, exId), memory: remember(memory, before, exId) };
};

// Borrar, separar o sustituir un miembro: se vuelve a mirar cada unidad que perdió a alguien (los que quedan juntos y el que salió) y las de `alsoIds`.
export const afterRegroup = (before, after, { memory, now, alsoIds = [] }) => {
  const lost = after.filter((e) => e && unitOf(before, e.id).some((m) => !unitOf(after, e.id).some((x) => x.id === m.id)));
  let state = { exercises: after, memory };
  for (const id of [...lost.map((e) => e.id), ...alsoIds]) state = settle(state.exercises, id, state.memory, now);
  return state;
};

// Deshacer el borrado de una serie pendiente: cada miembro vuelve a la hora (o a la falta de hora) que tenía al borrarla.
export const closesOf = (exercises, exId) => Object.fromEntries(unitOf(exercises, exId).map((e) => [e.id, e.finishedAt ?? null]));
export const restoreCloses = (exercises, closes) => exercises.map((e) => (e && e.id in closes && (e.finishedAt ?? null) !== closes[e.id] ? { ...e, finishedAt: closes[e.id] } : e));
