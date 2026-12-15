// Pesos DERIVADOS (back-off que sigue al top) que la atleta ya empezó a editar. El conjunto guarda claves `ejercicio:posición` (editedKey): una vez editado,
// vaciar el campo NO trae el derivado de vuelta. Como la clave lleva la POSICIÓN de la serie, borrar o deshacer una serie que desplaza a las demás obliga a
// correr las claves; si no, la marca queda en otra serie y congela o descongela el peso equivocado. PURO: nunca muta el conjunto que recibe, devuelve uno nuevo.
// Extraído de ActiveSession.jsx sin cambios de comportamiento.

export const editedKey = (exId, idx) => `${exId}:${idx}`;

const prefixOf = (exId) => `${exId}:`;

// Las claves de UN ejercicio (para guardarlas al borrarlo y devolverlas al deshacer).
export const keysOfExercise = (keys, exId) => {
  const prefix = prefixOf(exId);
  return [...keys].filter((k) => k.startsWith(prefix));
};

// Tras BORRAR la serie `idx`: su marca desaparece y las de las series siguientes bajan una posición.
export const shiftAfterRemoval = (keys, exId, idx) => {
  const prefix = prefixOf(exId);
  const next = new Set();
  for (const k of keys) {
    if (!k.startsWith(prefix)) { next.add(k); continue; }
    const i = Number(k.slice(prefix.length));
    if (i < idx) next.add(k);
    else if (i > idx) next.add(`${prefix}${i - 1}`);
  }
  return next;
};

// Tras DESHACER el borrado (la serie vuelve a `idx`): las marcas de esa posición en adelante suben una, y la serie restaurada recupera la suya si la tenía.
export const shiftAfterInsertion = (keys, exId, idx, wasEdited) => {
  const prefix = prefixOf(exId);
  const next = new Set();
  for (const k of keys) {
    if (!k.startsWith(prefix)) { next.add(k); continue; }
    const i = Number(k.slice(prefix.length));
    next.add(i >= idx ? `${prefix}${i + 1}` : k);
  }
  if (wasEdited) next.add(`${prefix}${idx}`);
  return next;
};
