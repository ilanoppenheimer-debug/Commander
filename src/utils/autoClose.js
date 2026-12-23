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

// `before` / `after`: la lista antes y después de marcar o desmarcar una serie de `exId`.
export const afterToggle = (before, after, exId, { completed, memory, now }) => {
  const unit = unitOf(after, exId);
  if (!completed) {
    const old = unitOf(before, exId);
    if (!old.some((e) => e.finishedAt)) return { exercises: after, memory };
    const pending = pendingIn(old);
    const kept = Object.fromEntries(old.map((e) => [e.id, { finishedAt: e.finishedAt ?? null, pending }]));
    return { exercises: reopen(after, exId), memory: { ...memory, ...kept } };
  }
  // Corrección: se volvió a marcar lo desmarcado y el atleta ya iba en un ejercicio posterior → la hora de antes.
  const saved = memory[exId];
  const last = Math.max(...unit.map((e) => after.indexOf(e)));
  if (saved && pendingIn(unit) <= saved.pending && after.slice(last + 1).some(hasDone)) {
    const restored = mapUnit(after, unit, (e) => (!e.finishedAt && memory[e.id]?.finishedAt ? { ...e, finishedAt: memory[e.id].finishedAt } : e));
    return { exercises: closeIfDone(restored, exId, now), memory: forget(memory, after, exId) };
  }
  return { exercises: closeIfDone(after, exId, now), memory };
};

// Deshacer el borrado de una serie pendiente: cada miembro vuelve a la hora (o a la falta de hora) que tenía al borrarla.
export const closesOf = (exercises, exId) => Object.fromEntries(unitOf(exercises, exId).map((e) => [e.id, e.finishedAt ?? null]));
export const restoreCloses = (exercises, closes) => exercises.map((e) => (e && e.id in closes && (e.finishedAt ?? null) !== closes[e.id] ? { ...e, finishedAt: closes[e.id] } : e));
