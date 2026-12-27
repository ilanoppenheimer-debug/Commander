// Piezas puras del formulario de crear y editar un ejercicio. Leen la metadata; no escriben nada.
import { FAMILY_NAMES } from '../constants/exerciseFamilies';
import { resolveFamily } from '../constants/exerciseMetadata';
import { normalizeExerciseName, sameExercise } from './exerciseName';

/** Las familias que existen: las de la tabla y las que usan los ejercicios de la lista. [{ name, count }], en orden alfabético. */
export const familiasExistentes = (nombres) => {
  const cuenta = new Map();
  const sumar = (f, n) => { const k = normalizeExerciseName(f); const c = cuenta.get(k) || { name: f, count: 0 }; c.count += n; cuenta.set(k, c); };
  FAMILY_NAMES.forEach((f) => sumar(f, 0));
  for (const n of nombres) { const f = resolveFamily(n); if (f !== n || cuenta.has(normalizeExerciseName(f))) sumar(f, 1); }
  return [...cuenta.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
};

/** El ejercicio de la lista que ya se llama así (sin mirar tildes, mayúsculas ni espacios), o null. */
export const nombreExistente = (nombres, texto) => nombres.find((n) => sameExercise(n, texto)) || null;

const palabras = (texto) => ` ${normalizeExerciseName(texto).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
/**
 * La familia que se propone para un nombre: la que está entera en él, por palabras completas («Remo con cable bajo» → Remo;
 * «Remolque», no). Si hay varias, la de nombre más largo; si ninguna, null. Solo propone: elegirla es del usuario.
 */
export const familiaPropuesta = (nombre, familias) => {
  const en = palabras(nombre);
  let mejor = null;
  for (const f of familias) {
    const p = palabras(f);
    if (p.trim() && en.includes(p) && (!mejor || p.length > palabras(mejor).length)) mejor = f;
  }
  return mejor;
};
