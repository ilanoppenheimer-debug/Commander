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
// El último de los máximos según las claves, en orden.
const lastMax = (list, keys) => list.reduce((best, s) => {
  for (const key of keys) { const d = key(s) - key(best); if (d !== 0) return d > 0 ? s : best; }
  return s;
});

export const bestSet = (exercise) => {
  const withData = (Array.isArray(exercise?.sets) ? exercise.sets : []).filter(hasData);
  if (!withData.length) return null;
  const sets = prefer(prefer(withData, (s) => s.type !== 'warmup' && s.type !== 'drop'), hasWork);
  const timed = sets.some((s) => num(s.seconds) > 0) && (isTimeMeasured(exercise.name) || sets.every((s) => num(s.reps) <= 0));
  return lastMax(sets, timed ? [(s) => num(s.seconds)] : [(s) => num(s.weight), (s) => num(s.reps)]);
};
