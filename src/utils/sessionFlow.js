// Lógica PURA del flujo de la sesión activa (sin React ni store): qué sigue tras un descanso, quién es el último de un superset, cómo se arma un grupo de
// superset a partir de la lista de ejercicios y qué objetivo de tiempo es común a las series. Extraído de ActiveSession.jsx sin cambios de comportamiento.

// "Sigue: ..." label for the end-of-rest alert: the next set of this exercise, else the
// first set of the next exercise in the list, else nothing.
export const describeNextSet = (ex, setIdx, allExercises) => {
  const list = Array.isArray(allExercises) ? allExercises : [];
  const setsOf = (e) => (Array.isArray(e?.sets) ? e.sets : []);

  // Superset: rest comes after the round, so what follows is the FIRST exercise of the
  // group that still has an unfinished set in the next round (a shorter exercise just
  // skips rounds it has no set for). Out-of-order completion is not modeled.
  const group = ex?.supersetId ? list.filter(e => e?.supersetId === ex.supersetId) : [];
  if (group.length > 1) {
    const rounds = Math.max(...group.map(e => setsOf(e).length));
    for (let r = setIdx + 1; r < rounds; r++) {
      const nextEx = group.find(e => setsOf(e)[r] && !setsOf(e)[r].completed);
      if (nextEx) return `${nextEx.name} · serie ${r + 1}`;
    }
    const after = list[list.indexOf(group[group.length - 1]) + 1];
    return after?.name ? `${after.name} · serie 1` : null;
  }

  if (setIdx + 1 < setsOf(ex).length) return `${ex.name} · serie ${setIdx + 2}`;
  const next = list[list.findIndex(e => e?.id === ex?.id) + 1];
  return next?.name ? `${next.name} · serie 1` : null;
};

// ¿Este ejercicio cierra su grupo de superset? (suelto, o grupo de uno, también cuenta como último: el descanso corre al terminar la ronda.)
export const isLastInSupersetGroup = (exercise, allExercises) => {
  if (!exercise?.supersetId) return true;
  const group = (Array.isArray(allExercises) ? allExercises : []).filter(e => e?.supersetId === exercise.supersetId);
  if (group.length <= 1) return true;
  return group[group.length - 1]?.id === exercise.id;
};

// Disposición de superset del ejercicio en `index` de `exercises` (la lista CRUDA del store: vecinos por posición, grupo por supersetId).
// `groupPos` es 1-based y 0 si el ejercicio es suelto; `groupSize` 0 si es suelto. null si no hay ejercicio en esa posición.
export const supersetGroupInfo = (exercises, index) => {
  const list = Array.isArray(exercises) ? exercises : [];
  const ex = list[index];
  if (!ex) return null;
  const isSupersetTop    = ex.supersetId != null && list[index + 1]?.supersetId === ex.supersetId;
  const isSupersetBottom = ex.supersetId != null && list[index - 1]?.supersetId === ex.supersetId;
  const groupExercises   = ex.supersetId ? list.filter(e => e?.supersetId === ex.supersetId) : [];
  const groupSize        = groupExercises.length;
  const groupAllFinished = ex.supersetId ? groupExercises.every(e => e.finishedAt) : false;
  return {
    isSupersetTop,
    isSupersetBottom,
    isInSuperset: isSupersetTop || isSupersetBottom,
    groupSize,
    groupPos: ex.supersetId ? groupExercises.findIndex(e => e?.id === ex.id) + 1 : 0,
    isGroupFirst: isSupersetTop && !isSupersetBottom,
    isGroupLast: isSupersetBottom && !isSupersetTop,
    groupAllFinished,
    groupLatestFinishedAt: ex.supersetId
      ? groupExercises.reduce((max, e) => (e.finishedAt && (!max || e.finishedAt > max)) ? e.finishedAt : max, null)
      : null,
  };
};

// The exercise-level "objetivo" chip only makes sense when every set that carries a
// targetSeconds (Coach-prescribed duration, written once at import) agrees on the same
// number — a set added by hand has no targetSeconds and doesn't count against the
// match, but two imported sets with different objectives means there's no single
// number to show honestly, so the chip is omitted rather than picking one arbitrarily
// (same principle as History omitting a block label when a session spans more than one).
export function getConsistentTargetSeconds(sets) {
  if (!Array.isArray(sets)) return null;
  const values = sets.map(s => s?.targetSeconds).filter(v => v != null && v > 0);
  if (values.length === 0) return null;
  return values.every(v => v === values[0]) ? values[0] : null;
}
