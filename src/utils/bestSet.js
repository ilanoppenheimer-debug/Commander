// La «mejor serie» de un ejercicio de una sesión: la de «Última sesión» del CONTEXTO y la de la hoja «Antes de guardar». Pura.
//   · entran las completadas y con datos; warmup y drop solo si no hay otras,
//   · ejercicio de tiempo: la de más segundos, aunque lleve peso (nunca se comparan segundos con kilos),
//   · el resto: más peso; empate, más reps; empate, la última. Sin peso todas empatan en 0: decide las reps.
import { isTimeMeasured } from './exerciseVariant';

const num = (v) => parseFloat(v) || 0;
const hasData = (s) => !!s && !!s.completed && (num(s.reps) > 0 || num(s.weight) > 0 || num(s.seconds) > 0);
// Una serie con solo peso (sin reps ni tiempo) no dice qué se hizo: se usa únicamente si no hay otra.
const hasWork = (s) => num(s.reps) > 0 || num(s.seconds) > 0;
const prefer = (list, ok) => { const some = list.filter(ok); return some.length ? some : list; };
const isWork = (s) => s?.type !== 'warmup' && s?.type !== 'drop';

// Ejercicio de tiempo: declarado, o sus series con datos solo traen segundos.
export const isTimedExercise = (name, sets) => sets.some((s) => num(s.seconds) > 0) && (isTimeMeasured(name) || sets.every((s) => num(s.reps) <= 0));

// Con qué se compara una serie: segundos (tiempo) o peso y reps. Nunca segundos con kilos.
const keysFor = (timed) => (timed ? [(s) => num(s.seconds)] : [(s) => num(s.weight), (s) => num(s.reps)]);
const compare = (a, b, keys) => {
  for (const key of keys) { const d = key(a) - key(b); if (d !== 0) return d; }
  return 0;
};
// Para comparar mejores series de distintas sesiones: una de trabajo le gana a warmup/drop, y después las mismas claves.
export const compareSets = (a, b, timed) => compare(a, b, [(s) => (isWork(s) ? 1 : 0), ...keysFor(timed)]);

export const bestSet = (exercise) => {
  const withData = (Array.isArray(exercise?.sets) ? exercise.sets : []).filter(hasData);
  if (!withData.length) return null;
  const sets = prefer(prefer(withData, isWork), hasWork);
  const keys = keysFor(isTimedExercise(exercise.name, sets));
  return sets.reduce((best, s) => (compare(s, best, keys) >= 0 ? s : best)); // empate: la última
};
