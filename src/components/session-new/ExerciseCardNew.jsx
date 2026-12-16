import { Link as LinkIcon } from 'lucide-react';
import { TimedSetRow } from '../session/TimedSetRow';
import { SetListNew } from './SetListNew';
import { shownValue, typeBadge } from './format';
import { firstPendingSetIndex } from '../../utils/sessionProgress';
import { getMeasurement, getCompanion, getTimedMode } from '../../constants/exerciseMetadata';
import { lastLoggedSeconds } from '../../utils/exerciseHistoryLines';
import { currentEquipment } from '../../utils/exerciseVariant';
import { isMaxPlan } from '../../utils/timedPlan';

// Serie actual en grande: peso enorme + × reps @rpe + insignia del tipo. Tocar las cifras abre el teclado actual.
// Sin peso numérico (peso corporal, «PC+12,5»…) la cifra grande son las reps. Sin dibujo de la carga todavía (Z1-C).
function CurrentSet({ set, index, onEdit }) {
  const w = shownValue(set, 'weight'); const r = shownValue(set, 'reps'); const rpe = shownValue(set, 'rpe');
  const badge = typeBadge(set.type);
  const big = w ?? r;
  return (
    <div className="mt-2.5 flex flex-col items-start">
      {badge && <span className={`w-6 h-6 rounded-[5px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${badge.cls}`}>{badge.label}</span>}
      <button type="button" onClick={() => onEdit('weight')} aria-label={`Editar serie ${index}`} className="text-left">
        <span className={`block font-cond font-extrabold text-[80px] leading-[0.9] ${big?.suggested ? 'text-ic-muted' : 'text-ic-text'}`}>{big ? big.text : '—'}</span>
      </button>
      <button type="button" onClick={() => onEdit(w ? 'reps' : 'rpe')} aria-label={`Editar reps de la serie ${index}`} className="text-left font-cond font-extrabold text-[30px] leading-none">
        {w && <span>× {r ? r.text : '—'}</span>}
        {!w && <span className="text-ic-muted text-[22px]">reps</span>}
        {rpe && <span className="ml-2 text-ic-muted font-semibold text-[22px]">@{rpe.text}</span>}
      </button>
    </div>
  );
}

// Tarjeta del ejercicio abierto (Z1-A: ejercicio suelto o miembro de superset de a uno; el grupo como tarjeta única llega en Z1-C).
export function ExerciseCardNew({ exercise, index, count, history, actions }) {
  const isTimed = getMeasurement(exercise.name) === 'time';
  const cur = firstPendingSetIndex(exercise);
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  return (
    <section className="mt-3.5 rounded-2xl bg-ic-surface px-3.5 pt-3.5 pb-2">
      <div className="flex items-center justify-between">
        <h2 className="font-cond font-extrabold text-4xl leading-none uppercase break-words min-w-0">{exercise.name || 'Ejercicio'}</h2>
        {index < count - 1 && (
          <button type="button" onClick={() => actions.toggleSuperset(index)} aria-label="Encadenar con el de abajo (superset)" className={`h-11 w-11 -mr-2 shrink-0 flex items-center justify-center ${exercise.supersetId ? 'text-volt' : 'text-ic-muted'}`}>
            <LinkIcon size={20} />
          </button>
        )}
      </div>

      {isTimed ? (
        <div className="mt-2">
          {sets.map((s, i) => (s ? (
            <TimedSetRow
              key={`${i}-${sets.length}`}
              set={s} setIndex={i + 1} exerciseId={exercise.id} exerciseName={exercise.name}
              companion={getCompanion(exercise.name)}
              timedMode={isMaxPlan(s.planned?.reps) ? 'stopwatch' : (getTimedMode(exercise.name) || (Number(s.targetSeconds) > 0 ? 'timer' : 'stopwatch'))}
              getHistorySeconds={() => lastLoggedSeconds(history, exercise.name, currentEquipment(exercise))}
              onTimedModeChange={(m) => actions.setExerciseTimedMode(exercise.name, m)}
              onToggleCompleted={() => actions.completeTimedSet(exercise, i)}
              onUpdateField={(field, value) => actions.updateSet(exercise.id, i, field, value)}
              onCycleType={() => actions.cycleSetType(exercise.id, i)}
              onDelete={() => actions.deleteSet(exercise, i)}
              onSaveNote={(text) => actions.updateSet(exercise.id, i, 'notes', text)}
            />
          ) : null))}
        </div>
      ) : (
        <>
          {cur >= 0 && (
            <>
              <CurrentSet set={sets[cur]} index={cur + 1} onEdit={(field) => actions.editSet(exercise, cur, sets[cur], field)} />
              <button
                type="button" onClick={() => actions.completeSet(exercise, cur)}
                className="mt-2.5 h-[54px] w-full rounded-[27px] bg-volt text-on-volt font-cond font-extrabold text-[22px] tracking-[0.08em]"
              >
                HECHA
              </button>
            </>
          )}
          <SetListNew exercise={exercise} currentIndex={cur} actions={actions} />
        </>
      )}

      <div className="grid grid-cols-2 gap-2 mt-2">
        <button type="button" onClick={() => actions.addSet(exercise.id)} className="h-11 rounded-xl border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Serie</button>
        <button type="button" onClick={() => actions.finishExercise(exercise.id)} className="h-11 rounded-xl border-[1.5px] border-ic-line text-ic-muted text-sm font-semibold">
          {exercise.finishedAt ? 'Finalizado' : 'Finalizar ejercicio'}
        </button>
      </div>
      <div className="h-2" />
    </section>
  );
}
