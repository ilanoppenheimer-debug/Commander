import React, { useState, useMemo, useEffect } from 'react';
import { CustomNumPad } from './keypad/CustomNumPad';
import { FinishMissionModal } from './session/FinishMissionModal';
import ExerciseSelectorModal from './modals/ExerciseSelectorModal';
import { SessionHeaderNew } from './session-new/SessionHeaderNew';
import { CoachPlanRow } from './session-new/CoachPlanRow';
import { ExerciseCompactRow } from './session-new/ExerciseCompactRow';
import { ExerciseCardNew } from './session-new/ExerciseCardNew';
import { SupersetCardNew, groupName } from './session-new/SupersetCardNew';
import { OrderSheet } from './session-new/OrderSheet';
import { BlockCreateModal } from './blocks/BlockCreateModal';
import { useActiveSession } from '../hooks/useActiveSession';
import { currentExerciseId, progressCounts, groupMembers } from '../utils/sessionProgress';
import { getMeasurement } from '../constants/exerciseMetadata';

// «Diseño nuevo» · zona 1 · sesión activa. Misma lógica que ActiveSession.jsx (useActiveSession, UNA instancia: aquí), otra vista.
// Se monta desde App en lugar de ActiveSession cuando el interruptor está encendido; la vista vieja no se toca.
// Z1-A: cabecera + avance, plan del Coach, ejercicio en curso abierto (serie actual, HECHA, lista de series), el resto plegado, + Ejercicio.
export default function ActiveSessionNew({
  onFinishMission,
  onDiscardSession,
  history,
  customExercises,
  addCustomExercise,
  removeCustomExercise,
  barUnit,
  inventory,
  barWeight,
  showNotify,
  globalIncrementOverrides = {},
  onOpenSettings,
}) {
  const s = useActiveSession({ onFinishMission, onDiscardSession, history, showNotify });
  const { session, exercises, exercisesWithPlaceholders, keypad, exerciseSelector, finish, activeBlocks, blockSessionCounts, refreshBlocks } = s;

  // Ejercicio abierto = el que el atleta tocó; si no, el «en curso» (ver utils/sessionProgress). Cuando el en curso cambia (se avanzó de
  // serie/ejercicio, se borró algo, se agregó uno), la elección manual se suelta y la vista vuelve a seguir al en curso.
  const currentId = useMemo(() => currentExerciseId(exercises), [exercises]);
  const [manualId, setManualId] = useState(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [createBlock, setCreateBlock] = useState(false);
  const [soloId, setSoloId] = useState(null); // un miembro de superset abierto como tarjeta suelta (borrar serie, + Serie…)
  useEffect(() => { setManualId(null); }, [currentId, session?.id]);
  const openId = manualId && exercises.some((e) => e?.id === manualId) ? manualId : currentId;
  useEffect(() => { if (soloId && soloId !== openId) setSoloId(null); }, [openId, soloId]);

  if (!session) return null;
  const { done, total } = progressCounts(exercises);
  const count = exercises.length;

  const actions = {
    ...s,
    editSet: (ex, i, set, field = 'weight') => keypad.openFor(ex.id, i, field, set),
    replaceExercise: (id) => exerciseSelector.openToReplace(id),
  };

  return (
    // De borde a borde con fondo ic-bg (App esconde su cabecera y quita los márgenes del <main> con la vista nueva); la columna va centrada.
    <div className="animate-fade-in w-full min-h-full bg-ic-bg text-ic-text">
     <div className="mx-auto w-full max-w-[480px] px-5 pt-3 pb-6">
      {exerciseSelector.open && (
        <ExerciseSelectorModal
          onClose={exerciseSelector.close}
          onSelect={exerciseSelector.select}
          customExercises={customExercises}
          addCustomExercise={addCustomExercise}
          removeCustomExercise={removeCustomExercise}
          history={history}
        />
      )}
      {finish.open && (
        <FinishMissionModal
          sessionName={session.name}
          onConfirm={finish.confirm}
          onDiscard={finish.discard}
          onCancel={finish.closeModal}
          barUnit={barUnit}
          origin={finish.origin}
          hadOrigin={finish.hadOrigin}
          routines={finish.routines}
          exercises={exercises}
        />
      )}

      <SessionHeaderNew
        name={session.name} startTime={session.startTime} done={done} total={total} onFinish={finish.openModal} onOpenSettings={onOpenSettings}
        block={activeBlocks.length > 0 ? { name: activeBlocks[0].name, count: blockSessionCounts.get(activeBlocks[0].id) || 0, target: activeBlocks[0].sessionsTarget, extra: activeBlocks.length - 1 } : null}
      />
      {activeBlocks.length === 0 && (
        <button type="button" onClick={() => setCreateBlock(true)} className="mt-1.5 w-full min-h-[32px] text-[11px] text-ic-faint">
          Modo libre · <span className="underline">crear bloque</span>
        </button>
      )}
      {createBlock && <BlockCreateModal open onClose={() => setCreateBlock(false)} onCreated={() => { setCreateBlock(false); refreshBlocks(); }} />}
      <CoachPlanRow sessionId={session.id} contextNotes={session.contextNotes} closingNotes={session.closingNotes} />

      <div className="mt-3.5 flex flex-col gap-2">
        {exercisesWithPlaceholders.map((ex, index) => {
          if (!ex) return null;
          // Superset: el grupo abierto es UNA tarjeta (en el lugar de su primer miembro); cerrado, sus miembros van como filas bajo un rótulo.
          // Con un ejercicio por tiempo en el grupo, o abierto «suelto» desde la tarjeta, se muestran los miembros de a uno.
          const members = ex.supersetId ? groupMembers(exercisesWithPlaceholders, ex.supersetId) : [];
          const inGroup = members.length >= 2;
          const firstOfGroup = inGroup && members[0].id === ex.id;
          const openEx = exercisesWithPlaceholders.find((e) => e?.id === openId);
          const groupOpen = inGroup && openEx?.supersetId === ex.supersetId && soloId !== openId && !members.some((m) => getMeasurement(m.name) === 'time');
          if (groupOpen) {
            if (!firstOfGroup) return null;
            // «Unir el siguiente»: el ejercicio de justo debajo del ÚLTIMO miembro, si no está ya en otro grupo (toggleSuperset sobre ese miembro: comportamiento actual).
            const lastIdx = Math.max(...members.map((m) => exercises.findIndex((e) => e?.id === m.id)));
            const below = exercises[lastIdx + 1];
            const joinNext = below && !below.supersetId ? () => actions.toggleSuperset(lastIdx) : null;
            return <SupersetCardNew key={`g-${ex.supersetId}`} members={members} firstIndex={index} history={history} actions={actions} barUnit={barUnit} inventory={inventory} barWeight={barWeight} onSolo={(id) => { setManualId(id); setSoloId(id); }} onJoinNext={joinNext} />;
          }
          const header = firstOfGroup ? (
            <div key={`h-${ex.supersetId}`} className="mt-1 flex items-center justify-between text-xs font-bold tracking-[0.14em] text-ic-muted">
              <span>{groupName(members.length)} <span className="font-medium tracking-normal text-ic-faint">· superset</span></span>
            </div>
          ) : null;
          const row = ex.id === openId
            ? <ExerciseCardNew key={ex.id || index} exercise={ex} index={index} count={count} history={history} actions={actions} barUnit={barUnit} inventory={inventory} barWeight={barWeight} />
            : <ExerciseCompactRow key={ex.id || index} exercise={ex} onOpen={() => { setSoloId(null); setManualId(ex.id); }} />;
          return header ? [header, row] : row;
        })}
      </div>

      <div className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
        <button type="button" onClick={exerciseSelector.openToAdd} className="h-12 rounded-[14px] border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Ejercicio</button>
        <button type="button" onClick={() => setOrderOpen(true)} className="h-12 rounded-[14px] border-[1.5px] border-ic-line text-ic-muted text-sm font-semibold">Ordenar</button>
      </div>
      {orderOpen && <OrderSheet exercises={exercises} onMove={s.moveExercise} onClose={() => setOrderOpen(false)} />}

      {keypad.open && keypad.target && (
        <CustomNumPad
          open={keypad.open}
          onClose={keypad.close}
          set={keypad.target.set}
          exerciseName={keypad.target.exercise.name}
          equipment={keypad.target.exercise.equipment ?? null}
          exerciseMeta={null}
          globalOverrides={globalIncrementOverrides}
          activeField={keypad.activeField}
          setIndex={keypad.setIndex + 1}
          prevSet={keypad.target.prevSet}
          onChange={keypad.change}
          onSave={keypad.close}
          onNext={keypad.advance}
          onSwitchField={keypad.switchField}
        />
      )}
     </div>
    </div>
  );
}
