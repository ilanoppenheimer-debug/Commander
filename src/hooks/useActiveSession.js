// ─────────────────────────────────────────────────────────────────────────────
// useActiveSession — la LÓGICA de la sesión activa (store, placeholders, teclado,
// series, finalizar, selector de ejercicios, metadata). La vista (ActiveSession.jsx)
// solo pinta y guarda estado de presentación.
//
// ⚠ UNA SOLA INSTANCIA. Este hook se llama UNA vez, en ActiveSession.jsx; los
// subcomponentes reciben props. Dos instancias tendrían dos `editedDerivedWeightRef`
// y dos contadores de refresco: el borrador de un peso derivado editado en una no se
// vería en la otra. `tests/useActiveSessionSingleInstance.test.js` falla si otro
// archivo de src/components lo importa.
//
// ⚠ METADATA SOLO POR AQUÍ. tag / medición / compañero / modo del timer se escriben
// únicamente con setExerciseTag / setExerciseMeasurement / setExerciseCompanion /
// setExerciseTimedMode (que además refrescan la vista). Hoy van a localStorage
// (constants/exerciseMetadata); este es el único punto a cambiar cuando pasen a Dexie.
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useRef, useCallback, useMemo } from "react";
import { useSessionStore } from "../stores/sessionStore";
import { useRoutines } from "../db/hooks";
import { useActiveBlocks } from "./useActiveBlocks";
import { getExerciseMeta, saveExerciseMeta, getMeasurement, setMeasurement, setCompanion, setTimedMode } from "../constants/exerciseMetadata";
import { sameExercise } from "../utils/exerciseName";
import { originRow } from "../utils/originRoutine";
import { isTimedHoldRunning } from "../utils/timedSetTimerStorage";
import { recalculatePlaceholdersForExercise } from "../utils/sessionPlaceholders";
import { describeNextSet, isLastInSupersetGroup } from "../utils/sessionFlow";
import { editedKey, keysOfExercise, shiftAfterRemoval, shiftAfterInsertion } from "../utils/editedDerivedWeight";
import { markKey, mark, unmark, markedFields, clearExerciseMarks, removeSetMarks, restoreSetMarks } from "../utils/suggestedMarks";

// Solo vista nueva: de qué serie salió el descanso, para rehacer su «Sigue» si se reordena. Aparte del evento de inicio (ese es igual en las dos).
const noteRestOrigin = (autoClose, exId, setIdx) => {
  if (autoClose) window.dispatchEvent(new CustomEvent('iron-cmdr:rest-origin', { detail: { exId, setIdx } }));
};

// `autoClose`: HECHA (y borrar la última serie pendiente) cierra el ejercicio solo, ver utils/autoClose. Lo pide la vista nueva.
export function useActiveSession({ onFinishMission, onDiscardSession, history, showNotify, autoClose = false }) {
  // ── Zustand store ──────────────────────────────────────────────────────────
  const session          = useSessionStore(s => s.session);
  const storeAddEx       = useSessionStore(s => s.addExercise);
  const storeUpdateEx    = useSessionStore(s => s.updateExercise);
  const storeSwapEx      = useSessionStore(s => s.swapExercise);
  const storeRemoveEx    = useSessionStore(s => s.removeExercise);
  const storeMoveEx      = useSessionStore(s => s.moveExercise);
  const storeAddSet      = useSessionStore(s => s.addSet);
  const storeUpdateSet   = useSessionStore(s => s.updateSet);
  const storeRemoveSet         = useSessionStore(s => s.removeSet);
  const storeUndoDelete        = useSessionStore(s => s.undoLastDelete);
  const storeCutByHand         = useSessionStore(s => s.cutByHand);
  const storeToggleCompleted   = useSessionStore(s => s.toggleSetCompleted);
  const storeCycleType         = useSessionStore(s => s.cycleSetType);
  const storeFinishEx          = useSessionStore(s => s.finishExercise);
  const storeFinishGroup       = useSessionStore(s => s.finishSupersetGroup);
  const storeToggleSS    = useSessionStore(s => s.toggleSuperset);

  const storeInsertEx    = useSessionStore(s => s.insertExercise);
  const storeMoveUnit    = useSessionStore(s => s.moveUnit);
  const storeMoveInGroup = useSessionStore(s => s.moveInGroup);
  const storeJoinBelow   = useSessionStore(s => s.joinBelow);
  const storeSplitGroup  = useSessionStore(s => s.splitGroup);

  const exercises        = session?.exercises ?? [];

  // ── Finalizar (flujo; el contenido del modal vive en la vista) ─────────────
  const [showFinishModal, setShowFinishModal] = useState(false);
  // Plantilla de origen de la sesión (la fila de mayor _id si hubiera repetidas): sale de la lista en vivo.
  const allRoutines = useRoutines();
  const originRoutine = useMemo(() => originRow(allRoutines, session?.routineId), [allRoutines, session?.routineId]);

  // ── Selector de ejercicios ─────────────────────────────────────────────────
  const [showExSelector, setShowExSelector] = useState(false);
  const [editingExId,    setEditingExId]    = useState(null);

  // ── Active blocks + refresco de metadata ───────────────────────────────────
  const [blocksRefresh, setBlocksRefresh] = useState(0);
  const { blocks: activeBlocks, sessionCounts: blockSessionCounts } = useActiveBlocks(blocksRefresh);
  // Bumped when the timed-set mode (exerciseMetadata, localStorage) changes, to re-render.
  const [, setMetaNonce] = useState(0);

  // Placeholder-enriched exercises — derived state, never written back to the store.
  const exercisesWithPlaceholders = useMemo(
    () => (Array.isArray(exercises) ? exercises : []).map(
      ex => recalculatePlaceholdersForExercise(ex, history, activeBlocks)
    ),
    [exercises, history, activeBlocks]
  );

  // ── Custom keypad state ────────────────────────────────────────────────────
  const [keypadState, setKeypadState] = useState({
    open: false, exerciseId: null, setIndex: -1, activeField: 'weight',
  });

  // Derived (back/backoff) weights the athlete has started editing, as `exerciseId:setIndex`.
  // Once edited, clearing the field must NOT bring the derived value back under the cursor.
  const editedDerivedWeightRef = useRef(new Set());
  const isDerivedWeight = (exId, setIdx, ph) => !!ph?.weightDerived && !editedDerivedWeightRef.current.has(editedKey(exId, setIdx));

  // Valores que puso la app y el atleta todavía no escribe (ver utils/suggestedMarks). Solo en memoria, una tanda por sesión.
  const suggestedRef = useRef({ sessionId: null, marks: new Map() });
  if (suggestedRef.current.sessionId !== (session?.id ?? null)) suggestedRef.current = { sessionId: session?.id ?? null, marks: new Map() };
  const suggestedMarks = () => suggestedRef.current.marks;

  // Auto-populate from placeholder when the field is empty
  const fillSuggested = useCallback((exerciseId, setIdx, enrichedSet) => {
    if (!enrichedSet?.placeholder) return;
    const ph = enrichedSet.placeholder;
    for (const f of ['weight', 'reps', 'rpe']) {
      const isEmpty = enrichedSet[f] === null || enrichedSet[f] === undefined || enrichedSet[f] === '' || enrichedSet[f] === 0;
      const suggested = ph[f];
      // A derived weight is never frozen by merely opening the keypad (on any field,
      // weight included): the keypad shows it as an overlay, and it becomes real data
      // only when edited or when the set is confirmed (handleCompleteSet).
      if (f === 'weight' && isDerivedWeight(exerciseId, setIdx, ph)) continue;
      if (isEmpty && suggested != null && suggested !== '' && parseFloat(suggested) > 0) {
        mark(suggestedRef.current.marks, markKey(exerciseId, enrichedSet, setIdx), f, suggested);
        storeUpdateSet(exerciseId, setIdx, f, suggested);
      }
    }
  }, [storeUpdateSet]); // eslint-disable-line react-hooks/exhaustive-deps

  const openKeypad = useCallback((exerciseId, setIdx, field, enrichedSet) => {
    fillSuggested(exerciseId, setIdx, enrichedSet);
    setKeypadState({ open: true, exerciseId, setIndex: setIdx, activeField: field });
  }, [fillSuggested]);

  const closeKeypad = useCallback(() => {
    setKeypadState(prev => ({ ...prev, open: false }));
  }, []);

  const switchKeypadField = useCallback((field) => {
    setKeypadState(prev => ({ ...prev, activeField: field }));
  }, []);

  const advanceKeypad = useCallback(() => {
    setKeypadState(prev => {
      const order = ['weight', 'reps', 'rpe'];
      const curIdx = order.indexOf(prev.activeField);
      if (curIdx < order.length - 1) {
        return { ...prev, activeField: order[curIdx + 1] };
      }
      // Last field: try next set
      const ex = exercises.find(e => e.id === prev.exerciseId);
      const sets = Array.isArray(ex?.sets) ? ex.sets : [];
      if (prev.setIndex < sets.length - 1) {
        return { ...prev, setIndex: prev.setIndex + 1, activeField: 'weight' };
      }
      return { ...prev, open: false };
    });
  }, [exercises]);

  // «Siguiente» del teclado nuevo: igual que advanceKeypad, pero la serie a la que se llega recibe sus sugeridos, como si se abriera.
  const advanceWithSuggestions = () => {
    const { exerciseId, setIndex, activeField } = keypadState;
    const next = activeField === 'rpe' ? exercisesWithPlaceholders.find(e => e.id === exerciseId)?.sets?.[setIndex + 1] : null;
    if (next) fillSuggested(exerciseId, setIndex + 1, next);
    advanceKeypad();
  };

  const updateSetField = useCallback((exId, setIdx, field, value) => {
    if (field === 'weight') editedDerivedWeightRef.current.add(editedKey(exId, setIdx));
    storeUpdateSet(exId, setIdx, field, value);
  }, [storeUpdateSet]);

  // Lo que el teclado edita: el set CRUDO, con el peso derivado superpuesto para que se vea
  // y las ediciones partan de él, sin haberlo escrito al store.
  let keypadTarget = null;
  let replaceOnType = []; // campos cuyo valor no escribió el atleta: en el teclado nuevo, la primera tecla los reemplaza
  if (keypadState.open) {
    const kpEx = exercises.find(e => e.id === keypadState.exerciseId);
    const kpRawSet = kpEx?.sets?.[keypadState.setIndex];
    const kpPh = exercisesWithPlaceholders.find(e => e.id === keypadState.exerciseId)?.sets?.[keypadState.setIndex]?.placeholder;
    const kpWeightEmpty = !(parseFloat(kpRawSet?.weight) > 0);
    const kpSet = kpRawSet && isDerivedWeight(keypadState.exerciseId, keypadState.setIndex, kpPh) && kpWeightEmpty ? { ...kpRawSet, weight: kpPh.weight } : kpRawSet;
    const kpPrev = keypadState.setIndex > 0 ? kpEx?.sets?.[keypadState.setIndex - 1] : null;
    if (kpEx && kpSet) {
      keypadTarget = { exercise: kpEx, set: kpSet, prevSet: kpPrev };
      replaceOnType = markedFields(suggestedMarks(), markKey(kpEx.id, kpRawSet, keypadState.setIndex), kpSet);
      if (kpSet !== kpRawSet) replaceOnType.push('weight'); // peso derivado a la vista, sin escribir
    }
  }

  // editedDerivedWeightRef is keyed by position, so a delete/undo that shifts sets must
  // shift its keys too — otherwise the flag ends up on a different set and either freezes a
  // restored back-off weight or un-freezes another one.
  const dropEditedDerived = (exId, idx) => {
    editedDerivedWeightRef.current = shiftAfterRemoval(editedDerivedWeightRef.current, exId, idx);
  };
  const insertEditedDerived = (exId, idx, wasEdited) => {
    editedDerivedWeightRef.current = shiftAfterInsertion(editedDerivedWeightRef.current, exId, idx, wasEdited);
  };

  const handleDeleteSet = (ex, i) => {
    const wasEdited = editedDerivedWeightRef.current.has(editedKey(ex.id, i));
    const rec = storeRemoveSet(ex.id, i, { autoClose });
    if (!rec) return;
    dropEditedDerived(ex.id, i);
    const removedMarks = removeSetMarks(suggestedMarks(), ex.id, rec.set, i);
    showNotify?.('Serie borrada', 'info', {
      duration: 8000,
      action: {
        label: 'Deshacer',
        onClick: () => {
          if (!storeUndoDelete(rec.token)) return;
          insertEditedDerived(ex.id, i, wasEdited);
          restoreSetMarks(suggestedMarks(), ex.id, rec.set, i, removedMarks);
        },
      },
    });
  };

  const moveExercise = (index, direction) => storeMoveEx(index, direction, { autoClose });
  const toggleSuperset = (index) => storeToggleSS(index, { autoClose });

  // «Finalizar» con series pendientes («Diseño nuevo»): aviso con «Deshacer», como al borrar.
  const cutByHand = (exId, supersetId, title, onUndone) => {
    const rec = storeCutByHand(exId, supersetId);
    if (!rec) return;
    showNotify?.(title, 'info', {
      duration: 8000,
      action: { label: 'Deshacer', onClick: () => { if (storeUndoDelete(rec.token)) onUndone?.(); } },
    });
  };

  const handleDeleteExercise = (ex) => {
    const stashed = keysOfExercise(editedDerivedWeightRef.current, ex.id);
    const rec = storeRemoveEx(ex.id, { autoClose });
    if (!rec) return;
    stashed.forEach(k => editedDerivedWeightRef.current.delete(k));
    showNotify?.(`Ejercicio borrado · ${ex.name}`, 'info', {
      duration: 8000,
      action: {
        label: 'Deshacer',
        onClick: () => { if (storeUndoDelete(rec.token)) stashed.forEach(k => editedDerivedWeightRef.current.add(k)); },
      },
    });
  };

  // `equipment` = the implement the variant should start with (last used -> first offered -> none),
  // chosen by the selector (defaultImplement).
  const handleSelectExercise = (exName, equipment) => {
    if (editingExId !== null) {
      clearExerciseMarks(suggestedMarks(), editingExId);
      storeSwapEx(editingExId, exName, equipment, { autoClose }); // el plan del ejercicio original no pasa al nuevo
    } else {
      const alreadyPresent = exercises.some(e => sameExercise(e.name, exName));
      if (alreadyPresent) {
        showNotify?.(`"${exName}" ya está en la sesión — agregando igualmente`, 'info');
      }
      storeAddEx(exName, equipment);
    }
    setShowExSelector(false);
    setEditingExId(null);
  };

  // Solo vista nueva: agrega (desde el selector) en una posición y devuelve el id.
  const insertExercise = (exName, equipment, afterId = null) => {
    if (exercises.some(e => sameExercise(e.name, exName))) showNotify?.(`"${exName}" ya está en la sesión — agregando igualmente`, 'info');
    const id = storeInsertEx(exName, equipment, afterId);
    setShowExSelector(false);
    return id;
  };

  const handleAddSet = (exId) => {
    const ex = exercises.find(e => e.id === exId);
    const safeSets = Array.isArray(ex?.sets) ? ex.sets : [];
    const lastSet = safeSets.length > 0 ? safeSets[safeSets.length - 1] : null;
    const isTimed = getMeasurement(ex?.name) === 'time';
    storeAddSet(exId, isTimed
      ? { seconds: '', companionValue: '', type: lastSet?.type || 'normal', completed: false, ...(Number(lastSet?.targetSeconds) > 0 ? { targetSeconds: lastSet.targetSeconds } : {}), ...(Number(lastSet?.goalSeconds) > 0 ? { goalSeconds: lastSet.goalSeconds } : {}) }
      : { weight: '', reps: '', rpe: '', type: lastSet?.type || 'normal', completed: false },
    { autoClose });
  };

  const handleCompleteSet = useCallback((ex, setIdx) => {
    const safeSets = Array.isArray(ex.sets) ? ex.sets : [];
    const set = safeSets[setIdx];
    const wasCompleted = set?.completed;

    // When marking complete: commit placeholder values to fields the user left empty.
    // Placeholder lives only in the display layer (exercisesWithPlaceholders) — this
    // is the single point where it becomes real store data.
    // Rule: empty field (null/undefined/''/0) + placeholder has a value → write it.
    // Already-typed values (e.g. '107.5') are never overwritten.
    // Bodyweight case: weight placeholder is '' or 0 → skipped; reps/rpe still commit.
    const values = {};
    if (!wasCompleted && set?.placeholder) {
      const ph = set.placeholder;
      for (const f of ['weight', 'reps', 'rpe']) {
        const fieldEmpty = set[f] === null || set[f] === undefined || set[f] === '' || set[f] === 0;
        const phHasValue = ph[f] !== null && ph[f] !== undefined && ph[f] !== '' && ph[f] !== 0;
        if (fieldEmpty && phHasValue) {
          if (autoClose) values[f] = String(ph[f]);
          else storeUpdateSet(ex.id, setIdx, f, String(ph[f]));
        }
      }
    }

    if (!wasCompleted) suggestedMarks().delete(markKey(ex.id, set, setIdx)); // HECHA = aceptar lo que se ve
    storeToggleCompleted(ex.id, setIdx, { autoClose, values });

    if (!wasCompleted) {
      if (navigator.vibrate) navigator.vibrate(50);
      // One timer at a time: with a hold running (open or minimized) no rest timer starts.
      if (isLastInSupersetGroup(ex, exercises) && !isTimedHoldRunning()) {
        const restSecs = ex.restSeconds ?? 90;
        window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', {
          detail: { seconds: restSecs, exerciseName: ex.name, next: describeNextSet(ex, setIdx, exercises) }
        }));
        noteRestOrigin(autoClose, ex.id, setIdx);
      }
    }
  }, [storeToggleCompleted, storeUpdateSet, exercises, autoClose]);

  // Timed-set counterpart of handleCompleteSet — same completion + rest-timer trigger,
  // but skips the placeholder-commit block above: that block is hardcoded to
  // ['weight', 'reps', 'rpe'] (the historical-top-set placeholder system), which doesn't
  // apply to a timed set's own seconds/companionValue fields. TimedSetRow confirms its
  // own timer placeholder internally before ever calling onUpdateField, so by the time
  // this fires there's nothing left to commit.
  const handleCompleteTimedSet = useCallback((ex, setIdx) => {
    const safeSets = Array.isArray(ex.sets) ? ex.sets : [];
    const wasCompleted = safeSets[setIdx]?.completed;

    storeToggleCompleted(ex.id, setIdx, { autoClose });

    if (!wasCompleted) {
      if (navigator.vibrate) navigator.vibrate(50);
      // One timer at a time: with a hold running (open or minimized) no rest timer starts.
      if (isLastInSupersetGroup(ex, exercises) && !isTimedHoldRunning()) {
        const restSecs = ex.restSeconds ?? 90;
        window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', {
          detail: { seconds: restSecs, exerciseName: ex.name, next: describeNextSet(ex, setIdx, exercises) }
        }));
        noteRestOrigin(autoClose, ex.id, setIdx);
      }
    }
  }, [storeToggleCompleted, exercises, autoClose]);

  // ── Metadata (único punto de escritura) ────────────────────────────────────
  const setExerciseTag = (exName, newTag) => {
    const meta = getExerciseMeta(exName);
    saveExerciseMeta(exName, {
      ...meta,
      defaultTag: newTag,
      tagAssignedAt: new Date().toISOString(),
      tagOverride: true,
      tagAssignedBy: 'user-manual',
    });
    setBlocksRefresh(r => r + 1);
  };
  const setExerciseMeasurement = (exName, measurement) => {
    setMeasurement(exName, measurement);
    setBlocksRefresh(r => r + 1);
  };
  const setExerciseCompanion = (exName, companion) => {
    setCompanion(exName, companion);
    setBlocksRefresh(r => r + 1);
  };
  const setExerciseTimedMode = (exName, mode) => {
    setTimedMode(exName, mode);
    setMetaNonce(n => n + 1);
  };
  const refreshBlocks = () => setBlocksRefresh(r => r + 1);

  return {
    session,
    exercises,
    exercisesWithPlaceholders,
    activeBlocks,
    blockSessionCounts,
    refreshBlocks,

    // Series y ejercicios
    addSet: handleAddSet,
    completeSet: handleCompleteSet,
    completeTimedSet: handleCompleteTimedSet,
    deleteSet: handleDeleteSet,
    deleteExercise: handleDeleteExercise,
    updateSet: storeUpdateSet,
    cycleSetType: storeCycleType,
    updateExercise: storeUpdateEx,
    moveExercise,
    toggleSuperset,
    // Solo la vista nueva: por unidades
    insertExercise,
    moveUnit: storeMoveUnit,
    moveInGroup: storeMoveInGroup,
    joinBelow: storeJoinBelow,
    splitGroup: storeSplitGroup,
    finishExercise: storeFinishEx,
    cutByHand,
    finishGroup: storeFinishGroup,

    // Metadata
    setExerciseTag,
    setExerciseMeasurement,
    setExerciseCompanion,
    setExerciseTimedMode,

    // Teclado
    keypad: {
      open: keypadState.open,
      setIndex: keypadState.setIndex,
      activeField: keypadState.activeField,
      target: keypadTarget,
      openFor: openKeypad,
      close: closeKeypad,
      switchField: switchKeypadField,
      advance: advanceKeypad,
      advanceWithSuggestions,
      replaceOnType,
      change: (field, value) => {
        unmark(suggestedMarks(), markKey(keypadTarget.exercise.id, keypadTarget.set, keypadState.setIndex), field);
        updateSetField(keypadTarget.exercise.id, keypadState.setIndex, field, value);
      },
    },

    // Selector de ejercicios
    exerciseSelector: {
      open: showExSelector,
      replacingExId: editingExId,
      openToAdd: () => { setEditingExId(null); setShowExSelector(true); },
      openToReplace: (exId) => { setEditingExId(exId); setShowExSelector(true); },
      close: () => setShowExSelector(false),
      select: handleSelectExercise,
    },

    // Finalizar
    finish: {
      open: showFinishModal,
      openModal: () => setShowFinishModal(true),
      closeModal: () => setShowFinishModal(false),
      confirm: (name, saveAsTemplate) => onFinishMission(name, exercises, saveAsTemplate),
      discard: onDiscardSession,
      origin: originRoutine && !originRoutine.archived ? originRoutine : null,
      hadOrigin: !!session?.routineId,
      routines: Array.isArray(allRoutines) ? allRoutines : [],
    },
  };
}
