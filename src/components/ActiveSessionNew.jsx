import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CustomNumPadNew } from './session-new/CustomNumPadNew';
import { getIncrementsFor } from './keypad/keypadConfig';
import { computeExercise1RM } from '../utils/strengthMath';
import { isComparable1RMEquipment } from '../constants/gymConstants';
import { useDiscsOffStore, offOf } from '../stores/discsOffStore';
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
import { currentExerciseId, progressCounts, groupMembers, firstPendingSetIndex, groupTurn, isExercisePending } from '../utils/sessionProgress';
import { timedHoldOfExercise } from '../utils/timedSetTimerStorage';
import { useRestTimerContext } from '../context/RestTimerContext';
import { GO_CURRENT_EVENT, consumeGoToCurrent } from '../utils/goToCurrent';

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
  setGlobalIncrementOverrides,
  onOpenSettings,
}) {
  const s = useActiveSession({ onFinishMission, onDiscardSession, history, showNotify, autoClose: true });
  const { session, exercises, exercisesWithPlaceholders, keypad, exerciseSelector, finish, activeBlocks } = s;

  // Ejercicio abierto = el que el atleta tocó; si no, el «en curso» (ver utils/sessionProgress). Cuando el en curso cambia (se avanzó de
  // serie/ejercicio, se borró algo, se agregó uno), la elección manual se suelta y la vista vuelve a seguir al en curso.
  const currentId = useMemo(() => currentExerciseId(exercises), [exercises]);
  // 1RM de referencia del ejercicio que se está editando: solo del historial (nunca de la sesión en curso) y solo con implemento comparable.
  const editedName = keypad.open ? keypad.target?.exercise.name : null;
  const editedEquipment = keypad.open ? keypad.target?.exercise.equipment ?? null : null;
  const referenceOneRM = useMemo(
    () => (editedName && isComparable1RMEquipment(editedEquipment) ? computeExercise1RM(editedName, history, { equipment: editedEquipment }).current1RM : null),
    [editedName, editedEquipment, history],
  );
  const [manualId, setManualId] = useState(null);
  const discsOff = useDiscsOffStore((st) => offOf(st, session?.id, barUnit));
  const toggleDisc = useDiscsOffStore((st) => st.toggle);
  // Aviso del bloqueo (hold en curso): se escribe en la propia fila que se tocó, no en el toast de arriba (que tapa la cabecera).
  const [lockedNote, setLockedNote] = useState(null);
  const lockTimer = useRef(null);
  useEffect(() => () => clearTimeout(lockTimer.current), []);
  const [orderOpen, setOrderOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Tarjeta que se queda abierta mientras corre el descanso de su ÚLTIMA serie (para corregirla): cuando el en curso pasa del ejercicio X al siguiente y X
  // quedó terminado con su descanso corriendo, X sigue abierta; al terminar el descanso (o saltarlo) pasa al siguiente. Sin descanso, de inmediato. Solo ejercicios
  // sueltos (el superset ya se comporta bien y no cambia). Tocar otro ejercicio antes la suelta.
  const rest = useRestTimerContext();
  const restRunning = !!rest?.running;
  const [stickyId, setStickyId] = useState(null);
  // Borrar una serie nunca cambia el ejercicio abierto: aunque el borrado cambie el en curso, se mantiene el que estaba abierto (una sola vez, hasta el siguiente cambio).
  const keepOpenRef = useRef(false);
  const prevCurrentRef = useRef(currentId);
  const exercisesRef = useRef(exercises); exercisesRef.current = exercises;
  useEffect(() => {
    const prev = prevCurrentRef.current; prevCurrentRef.current = currentId;
    if (keepOpenRef.current) return; // un borrado: se conserva lo abierto
    setManualId(null);
    const x = prev && prev !== currentId ? exercisesRef.current.find((e) => e?.id === prev) : null;
    const finished = !!x && !x.supersetId && Array.isArray(x.sets) && x.sets.length > 0 && x.sets.every((st) => !st || st.completed);
    setStickyId(finished && restRunning && rest?.sourceName === x.name ? x.id : null);
  }, [currentId, session?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { keepOpenRef.current = false; }); // la marca del borrado vale para un solo render
  useEffect(() => { if (stickyId && !restRunning) setStickyId(null); }, [restRunning, stickyId]);
  // Un hold corriendo (o detenido sin confirmar) pertenece a la tarjeta que lo muestra: plegarla desmontaría su hook y soltaría el Wake Lock.
  // Mientras exista, esa tarjeta es la abierta y las demás filas no la reemplazan (en la fila plegada se ve el tiempo si, tras recargar, no era la abierta).
  const heldId = exercises.find((e) => e?.id && timedHoldOfExercise(e.id))?.id ?? null;
  // «Ir a la serie en curso» (botón central de la barra sin descanso): abre el ejercicio en curso (la misma regla de sessionProgress: se suelta la elección manual y la tarjeta
  // que se quedaba abierta) y baja hasta su tarjeta, sin animación. Desde otra pestaña la vista se monta después: la marca se consume al montar.
  const [goTick, setGoTick] = useState(0);
  const goCurrent = () => { setManualId(null); setStickyId(null); setGoTick((t) => t + 1); };
  const goCurrentRef = useRef(goCurrent); goCurrentRef.current = goCurrent;
  useEffect(() => {
    const on = () => { if (consumeGoToCurrent()) goCurrentRef.current(); };
    window.addEventListener(GO_CURRENT_EVENT, on);
    if (consumeGoToCurrent()) goCurrentRef.current();
    return () => window.removeEventListener(GO_CURRENT_EVENT, on);
  }, []);
  useEffect(() => { if (goTick > 0) document.querySelector('[data-open-card]')?.scrollIntoView?.({ block: 'start', behavior: 'auto' }); }, [goTick]);
  const stickyOpen = stickyId && exercises.some((e) => e?.id === stickyId) ? stickyId : null;
  const openId = heldId || stickyOpen || (manualId && exercises.some((e) => e?.id === manualId) ? manualId : currentId);
  const openFolded = (ex) => {
    const held = exercises.find((e) => e?.id && timedHoldOfExercise(e.id));
    if (held && held.id !== ex.id) { setLockedNote(ex.id); clearTimeout(lockTimer.current); lockTimer.current = setTimeout(() => setLockedNote(null), 2200); return; }
    setStickyId(null); setManualId(ex.id);
  };

  // ¿La tarjeta abierta lleva la fila del descanso? La de un ejercicio suelto, siempre (bajo HECHA, o arriba de su lista si ya no tiene serie pendiente); la de un grupo, cuando le toca un miembro.
  // Si no la hay (todo hecho sin tarjeta abierta, o un grupo terminado abierto a mano), la fila va igual en la pantalla: sobre FINALIZAR SESIÓN o al final de la lista. Nunca solo en la barra.
  const shownOpen = exercisesWithPlaceholders.find((e) => e?.id === openId);
  const shownMembers = shownOpen?.supersetId ? groupMembers(exercisesWithPlaceholders, shownOpen.supersetId) : [];
  const openHasHecha = !!shownOpen && (shownMembers.length >= 2 ? !!groupTurn(shownMembers) || shownMembers.some((m) => m.finishedAt && timedHoldOfExercise(m.id)) : true); // una tarjeta suelta lleva la fila del descanso aunque ya no tenga HECHA (queda abierta para corregir)

  if (!session) return null;
  const { done, total } = progressCounts(exercises);
  const count = exercises.length;
  // FINALIZAR SESIÓN: algo hecho y ningún ejercicio pendiente (todo hecho, o lo que falta se cortó a mano). La barra sigue contando series.
  const allClosed = done > 0 && !exercises.some(isExercisePending);

  // Lo elegido al mantener un ± queda donde lo deja Ajustes → Teclado: el peso, por implemento; reps y RPE, en su propia clave.
  const saveIncrement = (field, size, value) => {
    const equipment = keypad.target?.exercise.equipment ?? null;
    setGlobalIncrementOverrides?.((prev) => {
      const next = { ...getIncrementsFor(field, equipment, null, prev), [size]: value };
      return field === 'weight' ? { ...prev, weight: { ...(prev?.weight || {}), [equipment]: next } } : { ...prev, [field]: next };
    });
  };

  // «Deshacer» de un corte deja abierta esa tarjeta, esté donde esté el atleta.
  const keepOpen = (id) => { keepOpenRef.current = true; setStickyId(null); setManualId(id); };
  // Finalizar / Reabrir. Cortar con series pendientes avisa y se puede deshacer; el cierre automático no pasa por aquí.
  const finishUnit = (members, run, supersetId, title) => {
    const [first] = members;
    const id = members.some((m) => m.id === openId) ? openId : first.id;
    if (members.every((m) => m.finishedAt)) { run(); return; } // Reabrir: la tarjeta abierta sigue siendo la misma
    if (members.some((m) => firstPendingSetIndex(m) >= 0)) s.cutByHand(first.id, supersetId, title, () => keepOpen(id));
    else run();
  };

  const actions = {
    ...s,
    editSet: (ex, i, set, field = 'weight') => keypad.openFor(ex.id, i, field, set),
    finishExercise: (id) => finishUnit(exercises.filter((e) => e?.id === id), () => s.finishExercise(id), null, 'Ejercicio finalizado'),
    finishGroup: (supersetId) => finishUnit(groupMembers(exercises, supersetId), () => s.finishGroup(supersetId), supersetId, 'Superset finalizado'),
    replaceExercise: (id) => exerciseSelector.openToReplace(id),
    deleteSet: (ex, i) => { keepOpenRef.current = true; setStickyId(null); setManualId(openId); s.deleteSet(ex, i); },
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

      {!openHasHecha && !allClosed && <RestRow standalone />}
      <div className="mt-3 grid grid-cols-1">
        <button type="button" onClick={exerciseSelector.openToAdd} className="h-12 rounded-[14px] border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Ejercicio</button>
      </div>
      {allClosed && !openHasHecha && <RestRow standalone />}
      {allClosed && (
        <button type="button" onClick={finish.openModal} className="mt-4 h-14 w-full rounded-[28px] bg-volt text-on-volt font-cond font-extrabold text-2xl tracking-[0.08em]">FINALIZAR SESIÓN</button>
      )}
      {menuOpen && <SessionMenuSheet onClose={() => setMenuOpen(false)} onOrder={() => setOrderOpen(true)} onSettings={onOpenSettings ? onOpenSettings : null} />}
      {orderOpen && <OrderSheet exercises={exercises} onMove={s.moveExercise} onClose={() => setOrderOpen(false)} />}

      {keypad.open && keypad.target && (
        <CustomNumPadNew
          open={keypad.open}
          onClose={keypad.close}
          set={keypad.target.set}
          exerciseName={keypad.target.exercise.name}
          equipment={keypad.target.exercise.equipment ?? null}
          globalOverrides={globalIncrementOverrides}
          activeField={keypad.activeField}
          setIndex={keypad.setIndex + 1}
          prevSet={keypad.target.prevSet}
          replaceOnType={keypad.replaceOnType}
          onChange={keypad.change}
          onSave={keypad.close}
          onNext={keypad.advanceWithSuggestions}
          onSwitchField={keypad.switchField}
          onDelete={() => { actions.deleteSet(keypad.target.exercise, keypad.setIndex); keypad.close(); }}
          onSaveIncrement={saveIncrement}
          oneRM={referenceOneRM}
          barUnit={barUnit}
          inventory={inventory}
          barWeight={barWeight}
          discsOff={discsOff}
          onToggleDisc={(plate) => toggleDisc(session.id, barUnit, plate)}
        />
      )}
     </div>
    </div>
  );
}
