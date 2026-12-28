import { useState } from 'react';
import { Link as LinkIcon } from 'lucide-react';
import { TimedBlock } from './TimedBlock';
import { RestRow } from './RestRow';
import { TimedSetListNew } from './TimedSetListNew';
import { SetListNew } from './SetListNew';
import { LoadDrawing } from './LoadDrawing';
import { ExerciseInfo, ExerciseSheets } from './ExerciseInfo';
import { CurrentSet } from './CurrentSet';
import { shownValue, shownWeight } from './format';
import { firstPendingSetIndex } from '../../utils/sessionProgress';
import { getMeasurement, getCompanion } from '../../constants/exerciseMetadata';
import { currentEquipment } from '../../utils/exerciseVariant';
import { FinishedState } from './DoneMarks';
import { timedHoldOfExercise } from '../../utils/timedSetTimerStorage';

// Tarjeta del ejercicio abierto (ejercicio suelto o miembro de superset de a uno; el grupo como tarjeta única llega en Z1-C).
export function ExerciseCardNew({ exercise, history, actions, barUnit, inventory, barWeight }) {
  const [menu, setMenu] = useState(false);
  const [settings, setSettings] = useState(false);

  const isTimed = getMeasurement(exercise.name) === 'time';
  const pending = firstPendingSetIndex(exercise);
  // Cortado a mano (finalizado con series pendientes): solo la lista, sin serie actual. Con un reloj corriendo se sigue mostrando, para poder detenerlo.
  const cut = !!exercise.finishedAt && pending >= 0 && !timedHoldOfExercise(exercise.id);
  const cur = cut ? -1 : pending;
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  const curSet = cur >= 0 ? sets[cur] : null;
  // HECHA solo con algo que registrar: peso, reps o un sugerido (placeholder). Solo de la vista: no cambia qué se guarda.
  const canComplete = !!curSet && !!(shownValue(curSet, 'weight') ?? shownValue(curSet, 'reps'));

  return (
    <section data-open-card className="scroll-mt-24 rounded-2xl bg-ic-surface px-3.5 pt-3.5 pb-2">
      <div className="flex items-center justify-between">
        <h2 className="font-cond font-extrabold text-4xl leading-none uppercase break-words min-w-0">{exercise.name || 'Ejercicio'}</h2>
        <div className="flex shrink-0 -mr-2">
          {actions.canJoinBelow(exercise.id) && (
            <button type="button" onClick={() => actions.joinBelow(exercise.id)} aria-label="Encadenar con el de abajo (superset)" className={`h-11 w-11 flex items-center justify-center ${exercise.supersetId ? 'text-volt' : 'text-ic-muted'}`}>
              <LinkIcon size={20} />
            </button>
          )}
          <button type="button" onClick={() => setMenu(true)} aria-label="Más opciones" className="h-11 w-11 flex items-center justify-center text-ic-muted text-[22px] leading-none">⋯</button>
        </div>
      </div>

      <ExerciseInfo exercise={exercise} onOpenSettings={() => setSettings(true)} />

      {cur < 0 && <RestRow />}
      {isTimed ? (
        <>
          {cur >= 0 && <><TimedBlock exercise={exercise} cur={cur} history={history} actions={actions} /><RestRow /></>}
          <TimedSetListNew exercise={exercise} currentIndex={cur} companion={getCompanion(exercise.name) || 'difficulty'} actions={actions} />
        </>
      ) : (
        <>
          {cur >= 0 && (
            <>
              <CurrentSet set={sets[cur]} index={cur + 1} onEdit={(field) => actions.editSet(exercise, cur, sets[cur], field)} added={currentEquipment(exercise) === 'bodyweight'} drawing={<LoadDrawing name={exercise.name} equipment={currentEquipment(exercise)} weight={shownWeight(sets[cur])} barUnit={barUnit} inventory={inventory} barWeight={barWeight} />} />
              <button
                type="button" disabled={!canComplete}
                onClick={() => { if (canComplete) actions.completeSet(exercise, cur); }}
                className={`mt-2.5 h-[54px] w-full rounded-[27px] font-cond font-extrabold text-[22px] tracking-[0.08em] ${canComplete ? 'bg-volt text-on-volt' : 'bg-ic-line text-ic-faint cursor-not-allowed'}`}
              >
                HECHA
              </button>
              <RestRow />
            </>
          )}
          <SetListNew exercise={exercise} currentIndex={cur} actions={actions} />
        </>
      )}

      <div className="grid grid-cols-2 gap-2 mt-2">
        {/* Cortado a mano con series pendientes, «+ Serie» no agrega: borra la hora y retoma la primera pendiente. Sin pendientes agrega, como siempre. */}
        <button type="button" onClick={() => (exercise.finishedAt && pending >= 0 ? actions.finishExercise(exercise.id) : actions.addSet(exercise.id))} aria-label={exercise.finishedAt && pending >= 0 ? `Retomar la serie ${pending + 1}` : undefined} className="h-11 rounded-xl border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Serie</button>
        {exercise.finishedAt ? <FinishedState /> : (
          <button type="button" onClick={() => actions.finishExercise(exercise.id)} className="h-11 rounded-xl border-[1.5px] border-ic-line text-ic-muted text-sm font-semibold">Finalizar ejercicio</button>
        )}
      </div>
      <div className="h-2" />

      <ExerciseSheets exercise={exercise} history={history} actions={actions} menu={menu} setMenu={setMenu} settings={settings} setSettings={setSettings} />
    </section>
  );
}
