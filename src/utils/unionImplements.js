// Qué implemento hay que anotar al UNIR dos ejercicios para que las series se sigan leyendo igual. Solo lee; solo se agrega
// `equipment` donde falta (lo escribe exerciseRename, en su transacción).
import { getExerciseMeta } from '../constants/exerciseMetadata';
import { isTimeMeasured, EQUIPMENT_LABEL_ES } from './exerciseVariant';
import { LEVANTAMIENTOS } from './marcas';
import { sameExercise } from './exerciseName';

const list = (v) => (Array.isArray(v) ? v : []);
const entries = (history, name) => history.flatMap((s) => list(s?.exercises)).filter((ex) => sameExercise(ex?.name, name));
const annotated = (history, name) => new Set(entries(history, name).map((ex) => ex.equipment).filter(Boolean));
const only = (set) => (set.size === 1 ? [...set][0] : null);

/** Lo que dicen las fichas ANTES de unir: se toma antes de escribir los ajustes. */
export const unionContext = (from, to) => ({
  from, to, fromMeta: getExerciseMeta(from).equipment || null, toMeta: getExerciseMeta(to).equipment || null, time: isTimeMeasured(to),
});

/**
 * Con el historial de antes de unir: { origin, destination }, el implemento a anotar en las series sin él (null: ninguno).
 *  - origin: con el que se leían en el origen (su ficha; si no, el único anotado).
 *  - destination: solo si es uno y sin duda (el único anotado; barra en los tres levantamientos) y el origen trae otro. Con
 *    implemento en su ficha no hace falta: la ficha manda y no cambia.
 */
export const unionImplements = (history, { from, to, fromMeta, toMeta, time }) => {
  if (time) return { origin: null, destination: null };
  const origin = fromMeta ?? only(annotated(history, from));
  if (toMeta) return { origin, destination: null };
  const own = annotated(history, to);
  if (LEVANTAMIENTOS.some((l) => sameExercise(l, to))) own.add('barbell');
  const x = only(own);
  const brought = entries(history, from).map((ex) => ex.equipment || origin);
  return { origin, destination: x && brought.some((eq) => eq && eq !== x) ? x : null };
};

export const implementName = (id) => { const label = EQUIPMENT_LABEL_ES[id] || id; return label.charAt(0).toUpperCase() + label.slice(1); };

/** La frase de la vista previa: { sessions, name, implement } → texto. */
export const annotationText = ({ sessions, name, implement }) => (sessions === 1
  ? `En 1 sesión de «${name}» se anota ${implement}, como ya se leía.`
  : `En ${sessions} sesiones de «${name}» se anota ${implement}, como ya se leían.`);
