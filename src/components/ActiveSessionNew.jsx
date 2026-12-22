import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CustomNumPad } from './keypad/CustomNumPad';
import { FinishMissionModal } from './session/FinishMissionModal';
import ExerciseSelectorModal from './modals/ExerciseSelectorModal';
import { SessionHeaderNew } from './session-new/SessionHeaderNew';
import { CoachPlanRow } from './session-new/CoachPlanRow';
import { ExerciseCompactRow } from './session-new/ExerciseCompactRow';
import { SupersetFoldedCard } from './session-new/SupersetFoldedCard';
import { ExerciseCardNew } from './session-new/ExerciseCardNew';
import { SupersetCardNew } from './session-new/SupersetCardNew';
import { OrderSheet } from './session-new/OrderSheet';
import { SessionMenuSheet } from './session-new/SessionMenuSheet';
import { useActiveSession } from '../hooks/useActiveSession';
import { RestRow } from './session-new/RestRow';
import { currentExerciseId, progressCounts, groupMembers, firstPendingSetIndex, groupTurn } from '../utils/sessionProgress';
import { timedHoldOfExercise } from '../utils/timedSetTimerStorage';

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
  const { session, exercises, exercisesWithPlaceholders, keypad, exerciseSelector, finish, activeBlocks } = s;

  // Ejercicio abierto = el que el atleta tocó; si no, el «en curso» (ver utils/sessionProgress). Cuando el en curso cambia (se avanzó de
  // serie/ejercicio, se borró algo, se agregó uno), la elección manual se suelta y la vista vuelve a seguir al en curso.
  const currentId = useMemo(() => currentExerciseId(exercises), [exercises]);
  const [manualId, setManualId] = useState(null);
  // Aviso del bloqueo (hold en curso): se escribe en la propia fila que se tocó, no en el toast de arriba (que tapa la cabecera).
  const [lockedNote, setLockedNote] = useState(null);
  const lockTimer = useRef(null);
  useEffect(() => () => clearTimeout(lockTimer.current), []);
  const [orderOpen, setOrderOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { setManualId(null); }, [currentId, session?.id]);
  // Un hold corriendo (o detenido sin confirmar) pertenece a la tarjeta que lo muestra: plegarla desmontaría su hook y soltaría el Wake Lock.
  // Mientras exista, esa tarjeta es la abierta y las demás filas no la reemplazan (en la fila plegada se ve el tiempo si, tras recargar, no era la abierta).
  const heldId = exercises.find((e) => e?.id && timedHoldOfExercise(e.id))?.id ?? null;
  const openId = heldId || (manualId && exercises.some((e) => e?.id === manualId) ? manualId : currentId);
  const openFolded = (ex) => {
    const held = exercises.find((e) => e?.id && timedHoldOfExercise(e.id));
    if (held && held.id !== ex.id) { setLockedNote(ex.id); clearTimeout(lockTimer.current); lockTimer.current = setTimeout(() => setLockedNote(null), 2200); return; }
    setManualId(ex.id);
  };

  // ¿La tarjeta abierta lleva HECHA (y con él la fila del descanso)? Una tarjeta con HECHA es la de un ejercicio con una serie pendiente, o la de un grupo al que le toca un miembro.
  // Si no la hay (todo hecho, o se abrió a mano uno ya terminado), la fila del descanso va igual en la pantalla: sobre FINALIZAR SESIÓN o al final de la lista. Nunca solo en la barra.
  const shownOpen = exercisesWithPlaceholders.find((e) => e?.id === openId);
  const shownMembers = shownOpen?.supersetId ? groupMembers(exercisesWithPlaceholders, shownOpen.supersetId) : [];
  const openHasHecha = !!shownOpen && (shownMembers.length >= 2 ? !!groupTurn(shownMembers) : firstPendingSetIndex(shownOpen) >= 0);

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
     <div className="mx-auto w-full max-w-[480px] px-5 pb-6">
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
        name={session.name} startTime={session.startTime} done={done} total={total} onFinish={finish.openModal} onMenu={() => setMenuOpen(true)}
        block={activeBlocks.length > 0 ? activeBlocks[0].name : null}
      />
      <CoachPlanRow sessionId={session.id} contextNotes={session.contextNotes} closingNotes={session.closingNotes} />

      <div className="mt-3.5 flex flex-col gap-4">
        {exercisesWithPlaceholders.map((ex, index) => {
          if (!ex) return null;
          // Superset: el grupo abierto es UNA tarjeta (en el lugar de su primer miembro); plegado, también UNA tarjeta con sus miembros como filas (SupersetFoldedCard).
          const members = ex.supersetId ? groupMembers(exercisesWithPlaceholders, ex.supersetId) : [];
          const inGroup = members.length >= 2;
          const firstOfGroup = inGroup && members[0].id === ex.id;
          const openEx = exercisesWithPlaceholders.find((e) => e?.id === openId);
          const groupOpen = inGroup && openEx?.supersetId === ex.supersetId;
          if (groupOpen) {
            if (!firstOfGroup) return null;
            // «Unir el siguiente»: el ejercicio de justo debajo del ÚLTIMO miembro, si no está ya en otro grupo (toggleSuperset sobre ese miembro: comportamiento actual).
            const lastIdx = Math.max(...members.map((m) => exercises.findIndex((e) => e?.id === m.id)));
            const below = exercises[lastIdx + 1];
            const joinNext = below && !below.supersetId ? () => actions.toggleSuperset(lastIdx) : null;
            return <SupersetCardNew key={`g-${ex.supersetId}`} members={members} firstIndex={index} history={history} actions={actions} barUnit={barUnit} inventory={inventory} barWeight={barWeight} onJoinNext={joinNext} />;
          }
          // Grupo plegado: UNA tarjeta (en el lugar de su primer miembro) con sus miembros como filas; los demás miembros no se dibujan aparte.
          if (inGroup) {
            if (!firstOfGroup) return null;
            return <SupersetFoldedCard key={`f-${ex.supersetId}`} members={members} onOpen={openFolded} lockedNote={lockedNote} />;
          }
          const row = ex.id === openId
            ? <ExerciseCardNew key={ex.id || index} exercise={ex} index={index} count={count} history={history} actions={actions} barUnit={barUnit} inventory={inventory} barWeight={barWeight} />
            : <ExerciseCompactRow key={ex.id || index} exercise={ex} onOpen={() => openFolded(ex)} hold={timedHoldOfExercise(ex.id)} note={lockedNote === ex.id ? 'Tiempo en curso' : null} />;
          return row;
        })}
      </div>

      {!openHasHecha && !(total > 0 && done === total) && <RestRow standalone />}
      <div className="mt-3 grid grid-cols-1">
        <button type="button" onClick={exerciseSelector.openToAdd} className="h-12 rounded-[14px] border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Ejercicio</button>
      </div>
      {total > 0 && done === total && <RestRow standalone />}
      {total > 0 && done === total && (
        <button type="button" onClick={finish.openModal} className="mt-4 h-14 w-full rounded-[28px] bg-volt text-on-volt font-cond font-extrabold text-2xl tracking-[0.08em]">FINALIZAR SESIÓN</button>
      )}
      {menuOpen && <SessionMenuSheet onClose={() => setMenuOpen(false)} onOrder={() => setOrderOpen(true)} onSettings={onOpenSettings ? onOpenSettings : null} />}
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
