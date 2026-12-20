import { TimedCurrentSet } from './TimedCurrentSet';
import { getCompanion } from '../../constants/exerciseMetadata';
import { lastLoggedSeconds } from '../../utils/exerciseHistoryLines';
import { currentEquipment } from '../../utils/exerciseVariant';

// El bloque del reloj de la serie de tiempo que toca de `exercise` (serie `cur`, 0-based), con todo lo que necesita de la sesión. Lo comparten la tarjeta de un
// ejercicio suelto y la del superset (cuando el que toca es de tiempo). `doneLabel`: «HECHA · SIGUE B» en el superset. Se remonta al cambiar de serie o de ejercicio.
export function TimedBlock({ exercise, cur, history, actions, doneLabel }) {
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  return (
    <TimedCurrentSet
      key={`${exercise.id}-${cur}-${sets.length}`}
      exercise={exercise} set={sets[cur]} index={cur + 1} actions={actions} doneLabel={doneLabel}
      companion={getCompanion(exercise.name) || 'difficulty'} companionConfigured={!!getCompanion(exercise.name)}
      getHistorySeconds={() => lastLoggedSeconds(history, exercise.name, currentEquipment(exercise))}
      onDone={() => actions.completeTimedSet(exercise, cur)}
      // Objetivo escrito en reposo: la serie actual y las siguientes SIN hacer de este ejercicio (las hechas no se tocan).
      onSetGoal={(n) => sets.forEach((s, i) => { if (i >= cur && s && !s.completed) actions.updateSet(exercise.id, i, 'goalSeconds', n); })}
    />
  );
}
