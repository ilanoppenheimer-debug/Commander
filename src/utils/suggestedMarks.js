// Marcas «este valor lo puso la app, no el atleta» (teclado nuevo: la primera tecla lo reemplaza). Viven solo en memoria: nunca van al store ni a Dexie.
// Clave = ejercicio + id de la serie; las series sin id (las agregadas a mano) van por posición (`ejercicio:#n`) y hay que correrlas al borrar y deshacer.
// Cada marca guarda el valor sugerido: si la casilla ya no lo tiene, la marca no cuenta. Las funciones modifican el Map que reciben.

export const markKey = (exId, set, idx) => `${exId}:${set?.id ?? `#${idx}`}`;

export const mark = (marks, key, field, value) => { marks.set(key, { ...marks.get(key), [field]: String(value) }); };

export const unmark = (marks, key, field) => {
  const entry = marks.get(key);
  if (entry) delete entry[field];
};

export const markedFields = (marks, key, set) => Object.entries(marks.get(key) ?? {}).filter(([f, v]) => String(set?.[f] ?? '') === v).map(([f]) => f);

export const clearExerciseMarks = (marks, exId) => {
  for (const k of [...marks.keys()]) if (k.startsWith(`${exId}:`)) marks.delete(k);
};

// Las claves por posición de un ejercicio, desde `from`, en el orden en que hay que moverlas para no pisarse.
const positions = (marks, exId, from, descending) => {
  const prefix = `${exId}:#`;
  return [...marks.keys()].filter((k) => k.startsWith(prefix)).map((k) => Number(k.slice(prefix.length))).filter((i) => i >= from)
    .sort((a, b) => (descending ? b - a : a - b));
};
const move = (marks, from, to) => { marks.set(to, marks.get(from)); marks.delete(from); };

// Tras BORRAR la serie `idx`: devuelve su marca (para «Deshacer») y corre las de las series siguientes.
export const removeSetMarks = (marks, exId, set, idx) => {
  const key = markKey(exId, set, idx);
  const removed = marks.get(key);
  marks.delete(key);
  for (const i of positions(marks, exId, idx + 1, false)) move(marks, `${exId}:#${i}`, `${exId}:#${i - 1}`);
  return removed;
};

// Tras DESHACER: la serie vuelve a `idx` con la marca que tenía.
export const restoreSetMarks = (marks, exId, set, idx, removed) => {
  for (const i of positions(marks, exId, idx, true)) move(marks, `${exId}:#${i}`, `${exId}:#${i + 1}`);
  if (removed) marks.set(markKey(exId, set, idx), removed);
};
