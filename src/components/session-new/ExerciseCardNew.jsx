import { useState } from 'react';
import { Link as LinkIcon } from 'lucide-react';
import { TimedSetRow } from '../session/TimedSetRow';
import { SetListNew } from './SetListNew';
import { LoadDrawing } from './LoadDrawing';
import { ExerciseInfo, ExerciseSheets } from './ExerciseInfo';
import { CurrentSet } from './CurrentSet';
import { shownValue, shownWeight } from './format';
import { firstPendingSetIndex } from '../../utils/sessionProgress';
import { getMeasurement, getCompanion, getTimedMode } from '../../constants/exerciseMetadata';
import { lastLoggedSeconds } from '../../utils/exerciseHistoryLines';
import { currentEquipment } from '../../utils/exerciseVariant';
import { isMaxPlan } from '../../utils/timedPlan';

// Tarjeta del ejercicio abierto (ejercicio suelto o miembro de superset de a uno; el grupo como tarjeta única llega en Z1-C).
export function ExerciseCardNew({ exercise, index, count, history, actions, barUnit, inventory, barWeight }) {
  const [menu, setMenu] = useState(false);
  const [settings, setSettings] = useState(false);

  const isTimed = getMeasurement(exercise.name) === 'time';
  const cur = firstPendingSetIndex(exercise);
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  const curSet = cur >= 0 ? sets[cur] : null;
  // HECHA solo con algo que registrar: peso, reps o un sugerido (placeholder). Solo de la vista: no cambia qué se guarda.
  const canComplete = !!curSet && !!(shownValue(curSet, 'weight') ?? shownValue(curSet, 'reps'));

  return (
    <section className="mt-3.5 rounded-2xl bg-ic-surface px-3.5 pt-3.5 pb-2">
      <div className="flex items-center justify-between">
        <h2 className="font-cond font-extrabold text-4xl leading-none uppercase break-words min-w-0">{exercise.name || 'Ejercicio'}</h2>
        <div className="flex shrink-0 -mr-2">
          {index < count - 1 && (
            <button type="button" onClick={() => actions.toggleSuperset(index)} aria-label="Encadenar con el de abajo (superset)" className={`h-11 w-11 flex items-center justify-center ${exercise.supersetId ? 'text-volt' : 'text-ic-muted'}`}>
              <LinkIcon size={20} />
            </button>
          )}
          <button type="button" onClick={() => setMenu(true)} aria-label="Más opciones" className="h-11 w-11 flex items-center justify-center text-ic-muted text-[22px] leading-none">⋯</button>
        </div>
      </div>

      <ExerciseInfo exercise={exercise} onOpenSettings={() => setSettings(true)} />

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
              <CurrentSet set={sets[cur]} index={cur + 1} onEdit={(field) => actions.editSet(exercise, cur, sets[cur], field)} drawing={<LoadDrawing equipment={currentEquipment(exercise)} weight={shownWeight(sets[cur])} barUnit={barUnit} inventory={inventory} barWeight={barWeight} />} />
              <button
                type="button" disabled={!canComplete}
                onClick={() => { if (canComplete) actions.completeSet(exercise, cur); }}
                className={`mt-2.5 h-[54px] w-full rounded-[27px] font-cond font-extrabold text-[22px] tracking-[0.08em] ${canComplete ? 'bg-volt text-on-volt' : 'bg-ic-line text-ic-faint cursor-not-allowed'}`}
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

      <ExerciseSheets exercise={exercise} history={history} actions={actions} menu={menu} setMenu={setMenu} settings={settings} setSettings={setSettings} />
    </section>
  );
}
