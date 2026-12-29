import { stripRuntimeFields } from '../utils/runtimeFields';
import { create } from 'zustand';
import { setSetting, deleteSetting } from '../db/repository';
import { db } from '../db/database';
import { escriturasBloqueadas } from '../utils/escrituras';
import { SET_TYPES } from '../constants/gymConstants';
import { getExerciseMeta } from '../constants/exerciseMetadata';
import { fitImplement } from '../utils/exerciseVariant';
import { swapExercise as swapExerciseData } from '../utils/exerciseSwap';
import { clearRestTimerStorage } from '../utils/restTimerStorage';
import { stopBackground } from '../features/restBackground';
import { releaseAllWakeLocks } from '../utils/wakeLock';
import { clearAllTimedSetTimers, clearTimedSetTimersForExercise, shiftTimedSetTimersAfterInsertion, shiftTimedSetTimersAfterRemoval } from '../utils/timedSetTimerStorage';
import { withCoachPlan } from '../utils/coachPlan';
import { insertAfterUnit, joinBelow, moveInGroup, moveUnit, restoreRemoved, splitGroup } from '../utils/exerciseUnits';
import { afterRegroup, afterToggle, closesOf, remember, reopen, restoreCloses, settle } from '../utils/autoClose';

let _debounceTimer = null;
let _deleteToken = 0;
let _lastExId = 0; // «Diseño nuevo»: dos ejercicios agregados en el mismo milisegundo no repiten id
let _groupToken = 0; // dos uniones en el mismo milisegundo no pueden repetir id (mezclaría los grupos)

const writeToDb = async (session) => {
  try {
    if (session) {
      await setSetting('activeSession', session);
    } else {
      await deleteSetting('activeSession');
    }
  } catch { /* non-critical */ }
};
// La escritura que está esperando los 500 ms: { session } (con `null`, el borrado al cerrar o descartar) o nada. Siempre es la
// última: cada cambio la reemplaza, así que adelantarla nunca puede revivir una sesión ya cerrada.
let _pending = null;
const clearPending = () => { clearTimeout(_debounceTimer); _debounceTimer = null; _pending = null; };

// Al salir, Dexie no alcanza: abre la transacción después de varios turnos y la página ya no existe. Aquí se pide y se
// confirma dentro del mismo evento, sobre el mismo almacén y con la misma forma { key, value }. false si no se pudo.
const writeAtOnce = (session) => {
  if (escriturasBloqueadas()) return true; // hay una restauración en curso: lo de memoria no se escribe
  try {
    const tx = db.backendDB().transaction('settings', 'readwrite');
    if (session) tx.objectStore('settings').put({ key: 'activeSession', value: session });
    else tx.objectStore('settings').delete('activeSession');
    tx.commit?.();
    return true;
  } catch { return false; }
};
const takePending = () => { const pending = _pending; clearPending(); return pending; };

export const flushPendingSessionPersist = () => {
  const pending = takePending();
  if (pending && !writeAtOnce(pending.session)) writeToDb(pending.session);
};
const persistToDb = (session) => {
  clearTimeout(_debounceTimer);
  _pending = { session };
  _debounceTimer = setTimeout(() => { const pending = takePending(); if (pending) writeToDb(pending.session); }, 500);
};
// Antes de restaurar: lo que esperaba los 500 ms queda escrito (y entra en la copia previa).
export const guardarSesionPendiente = async () => { const pending = takePending(); if (pending) await writeToDb(pending.session); };
// Sin esperar los 500 ms: HECHA con cierre automático (la app puede cerrarse justo después).
const persistNow = (session) => { clearPending(); writeToDb(session); };

// Al pasar a segundo plano o al salir, el sistema puede cerrar la app antes de los 500 ms: se escribe en el momento.
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushPendingSessionPersist(); });
  window.addEventListener('pagehide', () => { flushPendingSessionPersist(); });
}

// Solo para tests: descarta la escritura diferida (500 ms) pendiente. Sin esto, la que dejó el test anterior (p. ej. el
// borrado de finishSession) cae sobre la sesión activa que el test siguiente acaba de guardar. En la app no se usa.
export const cancelPendingSessionPersist = clearPending;

// El ejercicio que se agrega en la sesión: implemento, descanso por implemento y una serie vacía.
const buildExercise = (newId, name, equipment) => {
  // Explicit equipment (e.g. from a Coach import) wins. Otherwise fall back to
  // whatever the user last configured for this exercise — metadata is a default,
  // not an imposition. No metadata either: null ("sin definir"), never a guessed barbell.
  // The selector passes the implement already resolved (defaultImplement: last used -> first offered ->
  // none), and an explicit null means "sin definir" on purpose (e.g. Tibial Anterior offers none), so
  // the metadata is only consulted when nothing was passed at all (undefined).
  const resolvedEquipment = equipment !== undefined ? (equipment || null) : (getExerciseMeta(name)?.equipment || null);
  const restDefaults = { barbell: 180, smith: 180, dumbbell: 120, kettlebell: 120, landmine: 120, machine: 90, cable: 90, bodyweight: 60, band: 60 };
  const newEx = { id: newId, name, equipment: resolvedEquipment, restSeconds: restDefaults[resolvedEquipment] ?? 90, sets: [{ weight: 0, reps: 0, rpe: 0, type: 'normal', completed: false }] };
  return newEx;
};

export const useSessionStore = create((set, get) => ({
  session: null,
  // True once the saved session (if any) has been loaded — consumers that must not act on
  // the initial null (the rest timer's restore) wait for it.
  hydrated: false,
  // Bumped by startSession only (never persisted, not part of `session`): App watches it to
  // show the "raise the media volume" hint once per started session, not on a reload.
  volumeHintNonce: 0,
  // Cuenta cada intento de iniciar, se acepte o no (no se guarda): App entra a la sesión que quede abierta.
  startNonce: 0,
  // The single undoable delete (a set or a whole exercise); a new delete replaces it. Not
  // persisted and not part of `session` — it only lives while the toast is on screen.
  lastDeleted: null,
  // Cierre automático: la hora que tenía un ejercicio antes de desmarcarle una serie (ver utils/autoClose). Solo en memoria.
  closeMemory: {},

  hydrateFromDb: async () => {
    try {
      const { getSetting } = await import('../db/repository');
      const saved = await getSetting('activeSession');
      if (saved) set({ session: saved });
    } finally {
      set({ hydrated: true });
    }
  },

  // Nunca reemplaza una sesión en curso: hay que guardarla o descartarla antes. Devuelve false y no toca nada.
  startSession: (routine) => {
    if (get().session) { set({ startNonce: get().startNonce + 1 }); return false; }
    // Timers left behind by a session that never cleaned up (closed app, pre-fix leftovers)
    // must not attach to this session's reused exercise ids.
    clearAllTimedSetTimers();
    clearRestTimerStorage();
    stopBackground(); // audio, PiP and Media Session of the rest timer die with the session
    releaseAllWakeLocks(); // and so does every screen wake lock (rest timer, timed-set holds)
    const session = {
      id: `session-${Date.now()}`,
      name: routine?.name || 'Entrenamiento Libre',
      routineId: routine?.id ?? null,
      sessionNum: routine?.sessionNum ?? null,
      // Coach text shown (folded) during the session. Copied from the routine at start, so
      // routines imported before this existed need no re-import. Warm-up text stays out.
      contextNotes: routine?.contextNotes || '',
      closingNotes: routine?.closingNotes || '',
      // Sin campos de runtime (finishedAt, rpe registrado, seconds…): una plantilla guardada desde una sesión
      // anterior los trae, y sin limpiarlos el ejercicio arranca "cerrado" con minutos negativos.
      // En una rutina importada el rpe es el del Coach y se conserva ("Actualizar plantilla" ya no copia el RPE
      // registrado, así que una importada actualizada sigue teniendo el del Coach).
      exercises: routine?.exercises
        ? stripRuntimeFields(JSON.parse(JSON.stringify(routine.exercises)), { keepRpe: !!routine.isImported }).map(withCoachPlan) // foto del plan si la plantilla es anterior a coachPlan
        : [],
      startTime: new Date().toISOString(),
      phaseEnabledExIds: routine?.exercises?.map(e => e.id) ?? [],
    };
    // Lo que las series traen escrito al iniciar (peso/reps/RPE del import o de la última actualización de la plantilla): permite saber,
    // al cambiar un ejercicio, qué casillas el atleta no tocó. Por EJERCICIO y luego por serie: los ids de serie del import
    // (`imp-set-<ms>-<n°>`) se repiten entre ejercicios, así que una tabla plana por id de serie se pisaba.
    session.baselines = Object.fromEntries(session.exercises.filter((e) => e?.id != null).map((e) => [e.id, Object.fromEntries(
      (Array.isArray(e.sets) ? e.sets : []).filter((st) => st?.id != null).map((st) => [st.id, { weight: st.weight ?? '', reps: st.reps ?? '', rpe: st.rpe ?? '' }]))]));
    set({ session, volumeHintNonce: get().volumeHintNonce + 1, startNonce: get().startNonce + 1, lastDeleted: null, closeMemory: {} });
    persistToDb(session);
  },

  updateSession: (updater) => {
    const next = typeof updater === 'function' ? updater(get().session) : updater;
    set({ session: next });
    persistToDb(next);
  },

  addExercise: (name, equipment) => {
    const s = get().session;
    if (!s) return;
    const newId = Date.now();
    const newEx = buildExercise(newId, name, equipment);
    const next = {
      ...s,
      exercises: [...s.exercises, newEx],
      phaseEnabledExIds: [...s.phaseEnabledExIds, newId],
    };
    set({ session: next });
    persistToDb(next);
  },

  // «Diseño nuevo»: agregar en una posición (después de la unidad de `afterId`; sin él, al final). Devuelve el id.
  insertExercise: (name, equipment, afterId = null) => {
    const s = get().session;
    if (!s) return null;
    let newId = Math.max(Date.now(), _lastExId + 1);
    while (s.exercises.some(e => e.id === newId)) newId += 1;
    _lastExId = newId;
    const next = {
      ...s,
      exercises: insertAfterUnit(s.exercises, afterId, buildExercise(newId, name, equipment)),
      phaseEnabledExIds: [...s.phaseEnabledExIds, newId],
    };
    set({ session: next });
    persistToDb(next);
    return newId;
  },

  updateExercise: (exId, changes) => {
    const s = get().session;
    if (!s) return;
    const next = { ...s, exercises: s.exercises.map(e => e.id === exId ? { ...e, ...changes } : e) };
    set({ session: next });
    persistToDb(next);
  },

  // "Cambiar ejercicio": el plan del original no viaja al nuevo (ver utils/exerciseSwap.js). `equipment`: el implemento que eligió el selector
  // (undefined → el de la ficha del ejercicio nuevo).
  swapExercise: (exId, newName, equipment, { autoClose = false } = {}) => {
    const s = get().session;
    if (!s) return;
    const meta = getExerciseMeta(newName) || {};
    let eq = equipment !== undefined ? (equipment || null) : (meta.equipment || null);
    // El implemento sale de la ficha de la variante. Si el elegido (p. ej. el "último usado" del historial) no es uno de los que la variante
    // ofrece —quedó así por el cambio de ejercicio de antes de arreglarlo: Remo Mancuerna guardado como peso corporal—, se usa el primero que ofrece.
    eq = fitImplement(newName, eq); // la misma regla que usa el selector al agregar (defaultImplement)
    const next = { ...s, exercises: s.exercises.map(e => e.id === exId ? swapExerciseData(e, newName, { equipment: eq, tag: meta.defaultTag || null, baselines: s.baselines?.[exId] }) : e) };
    if (autoClose) {
      const r = afterRegroup(s.exercises, next.exercises, { memory: get().closeMemory, now: new Date().toISOString(), alsoIds: [exId] });
      next.exercises = r.exercises;
      set({ session: next, closeMemory: r.memory });
    } else set({ session: next });
    persistToDb(next);
  },

  removeExercise: (exId, { autoClose = false } = {}) => {
    const s = get().session;
    if (!s) return;
    const index = s.exercises.findIndex(e => e.id === exId);
    if (index < 0) return;
    const record = {
      token: ++_deleteToken,
      kind: 'exercise',
      index,
      exercise: s.exercises[index],
      phaseEnabled: s.phaseEnabledExIds.includes(exId),
    };
    // «Diseño nuevo» (autoClose): se anota con quiénes hacía grupo, para que «Deshacer» lo devuelva con ellos aunque se haya reordenado.
    if (autoClose) {
      const ss = s.exercises[index].supersetId;
      const group = ss ? s.exercises.filter(e => e.supersetId === ss) : [];
      record.place = { index, mates: group.filter(e => e.id !== exId).map(e => e.id), before: Math.max(0, group.findIndex(e => e.id === exId)) };
    }
    clearTimedSetTimersForExercise(exId);
    const next = {
      ...s,
      exercises: s.exercises.filter(e => e.id !== exId),
      phaseEnabledExIds: s.phaseEnabledExIds.filter(id => id !== exId),
    };
    if (autoClose) {
      const memory = get().closeMemory;
      const r = afterRegroup(s.exercises, next.exercises, { memory, now: new Date().toISOString() });
      // Si el borrado cerró a alguien, «Deshacer» le devuelve lo que tenía.
      if (r.exercises !== next.exercises) { record.closes = closesOf(s.exercises, exId); record.memory = memory; }
      next.exercises = r.exercises;
      set({ closeMemory: r.memory });
    }
    set({ session: next, lastDeleted: record });
    persistToDb(next);
    return record;
  },

  moveExercise: (index, direction, { autoClose = false } = {}) => {
    const s = get().session;
    if (!s) return;
    const target = index + direction;
    if (target < 0 || target >= s.exercises.length) return;
    const newExs = [...s.exercises];
    [newExs[index], newExs[target]] = [newExs[target], newExs[index]];

    const cleanedExs = newExs.map((ex, i) => {
      if (ex.supersetId == null) return ex;
      const sharesWithPrev = i > 0 && newExs[i - 1]?.supersetId === ex.supersetId;
      const sharesWithNext = i < newExs.length - 1 && newExs[i + 1]?.supersetId === ex.supersetId;
      if (!sharesWithPrev && !sharesWithNext) return { ...ex, supersetId: null };
      return ex;
    });

    const next = { ...s, exercises: cleanedExs };
    if (autoClose) { // reordenar puede separar un superset
      const r = afterRegroup(s.exercises, next.exercises, { memory: get().closeMemory, now: new Date().toISOString() });
      next.exercises = r.exercises;
      set({ closeMemory: r.memory });
    }
    set({ session: next });
    persistToDb(next);
  },

  // ── Orden y grupos por UNIDAD (solo «Diseño nuevo», ver utils/exerciseUnits) ──
  // Mover no cambia nada más que el orden y nunca cierra ni reabre. Unir y separar siguen las reglas de cierre de siempre (afterRegroup).
  arrangeExercises: (change, { regroup = false } = {}) => {
    const s = get().session;
    if (!s) return;
    const exercises = change(s.exercises);
    if (exercises === s.exercises) return;
    const next = { ...s, exercises };
    if (regroup) {
      const r = afterRegroup(s.exercises, exercises, { memory: get().closeMemory, now: new Date().toISOString() });
      next.exercises = r.exercises;
      set({ closeMemory: r.memory });
    }
    set({ session: next });
    persistToDb(next);
  },
  moveUnit: (exId, to) => get().arrangeExercises((l) => moveUnit(l, exId, to)),
  moveInGroup: (exId, direction) => get().arrangeExercises((l) => moveInGroup(l, exId, direction)),
  joinBelow: (exId) => get().arrangeExercises((l) => joinBelow(l, exId, `ss-${Date.now()}-${++_groupToken}`), { regroup: true }),
  splitGroup: (exId) => get().arrangeExercises((l) => splitGroup(l, exId), { regroup: true }),

  // `autoClose` (addSet, removeSet, toggleSetCompleted): cierre automático del ejercicio; solo lo pide la vista nueva. Sin él, todo queda como siempre.
  addSet: (exId, setData, { autoClose = false } = {}) => {
    const s = get().session;
    if (!s) return;
    const next = {
      ...s,
      exercises: s.exercises.map(e => {
        if (e.id !== exId) return e;
        return { ...e, sets: [...(Array.isArray(e.sets) ? e.sets : []), setData || { weight: 0, reps: 0, rpe: 0, type: 'normal', completed: false }] };
      }),
    };
    const closeMemory = autoClose ? remember(get().closeMemory, s.exercises, exId) : null;
    if (autoClose) next.exercises = reopen(next.exercises, exId);
    set(autoClose ? { session: next, closeMemory } : { session: next });
    persistToDb(next);
  },

  updateSet: (exId, idx, field, val) => {
    const s = get().session;
    if (!s) return;
    const next = {
      ...s,
      exercises: s.exercises.map(e => {
        if (e.id !== exId) return e;
        const newSets = [...(Array.isArray(e.sets) ? e.sets : [])];
        newSets[idx] = { ...newSets[idx], [field]: val };
        return { ...e, sets: newSets };
      }),
    };
    set({ session: next });
    persistToDb(next);
  },

  removeSet: (exId, idx, { autoClose = false } = {}) => {
    const s = get().session;
    if (!s) return;
    const ex = s.exercises.find(e => e.id === exId);
    if (!ex || !Array.isArray(ex.sets) || idx < 0 || idx >= ex.sets.length) return;
    const record = { token: ++_deleteToken, kind: 'set', exId, idx, set: ex.sets[idx] };
    const closes = autoClose && ex.sets[idx] && !ex.sets[idx].completed; // borrar una serie pendiente puede cerrar el ejercicio
    if (closes) { record.closes = closesOf(s.exercises, exId); record.memory = get().closeMemory; }
    shiftTimedSetTimersAfterRemoval(exId, idx, ex.sets.length);
    const next = {
      ...s,
      exercises: s.exercises.map(e => {
        if (e.id !== exId) return e;
        const newSets = [...(Array.isArray(e.sets) ? e.sets : [])];
        newSets.splice(idx, 1);
        return { ...e, sets: newSets };
      }),
    };
    if (closes) {
      const r = settle(next.exercises, exId, get().closeMemory, new Date().toISOString());
      next.exercises = r.exercises;
      set({ closeMemory: r.memory });
    }
    set({ session: next, lastDeleted: record });
    persistToDb(next);
    return record;
  },

  // Puts back what the last delete took out, byte-for-byte (the stored set / exercise
  // object itself), at its old position. State only: it never goes through
  // handleCompleteSet, so a restored completed set does not start a rest timer or emit any
  // completion event. A running hold is not restored — its timer key was removed on delete.
  // Returns the record that was restored (or null if the token is stale / target is gone).
  undoLastDelete: (token) => {
    const { session: s, lastDeleted: rec } = get();
    if (!s || !rec || rec.token !== token) return null;
    let next;
    if (rec.kind === 'cut') {
      // Si desde el corte cambió alguna hora (se reabrió y se terminó), ya no hay nada que deshacer.
      if (s.exercises.some(e => e.id in rec.stamps && (e.finishedAt ?? null) !== rec.stamps[e.id])) return null;
      next = { ...s };
    } else if (rec.kind === 'exercise') {
      if (s.exercises.some(e => e.id === rec.exercise.id)) return null;
      let exercises = [...s.exercises];
      if (rec.place) exercises = restoreRemoved(exercises, rec.exercise, rec.place);
      else exercises.splice(Math.min(rec.index, exercises.length), 0, rec.exercise);
      next = {
        ...s,
        exercises,
        phaseEnabledExIds: rec.phaseEnabled ? [...s.phaseEnabledExIds, rec.exercise.id] : s.phaseEnabledExIds,
      };
    } else {
      const ex = s.exercises.find(e => e.id === rec.exId);
      if (!ex) return null;
      const sets = [...(Array.isArray(ex.sets) ? ex.sets : [])];
      const at = Math.min(rec.idx, sets.length);
      sets.splice(at, 0, rec.set);
      shiftTimedSetTimersAfterInsertion(rec.exId, at, sets.length);
      next = { ...s, exercises: s.exercises.map(e => (e.id === rec.exId ? { ...e, sets } : e)) };
    }
    if (rec.closes) {
      next.exercises = restoreCloses(next.exercises, rec.closes);
      set({ closeMemory: rec.memory });
    }
    set({ session: next, lastDeleted: null });
    persistToDb(next);
    return rec;
  },

  // `values`: campos que se escriben junto con la marca (los sugeridos aceptados al tocar HECHA): valor, completed y finishedAt van en UN solo cambio.
  toggleSetCompleted: (exId, idx, { autoClose = false, values = null } = {}) => {
    const s = get().session;
    if (!s) return;
    const next = {
      ...s,
      exercises: s.exercises.map(e => {
        if (e.id !== exId) return e;
        const newSets = [...(Array.isArray(e.sets) ? e.sets : [])];
        newSets[idx] = { ...newSets[idx], ...values, completed: !newSets[idx]?.completed };
        return { ...e, sets: newSets };
      }),
    };
    if (autoClose) {
      const completed = !!next.exercises.find(e => e.id === exId)?.sets?.[idx]?.completed;
      const r = afterToggle(s.exercises, next.exercises, exId, { completed, memory: get().closeMemory, now: new Date().toISOString() });
      next.exercises = r.exercises;
      set({ session: next, closeMemory: r.memory });
      persistNow(next);
      return;
    }
    set({ session: next });
    persistToDb(next);
  },

  cycleSetType: (exId, idx) => {
    const s = get().session;
    if (!s) return;
    const typeKeys = Object.keys(SET_TYPES);
    const next = {
      ...s,
      exercises: s.exercises.map(e => {
        if (e.id !== exId) return e;
        const newSets = [...(Array.isArray(e.sets) ? e.sets : [])];
        const cur = Object.keys(SET_TYPES).find(k => SET_TYPES[k].id === (newSets[idx]?.type || 'normal')) || 'NORMAL';
        const nextTypeKey = typeKeys[(typeKeys.indexOf(cur) + 1) % typeKeys.length];
        newSets[idx] = { ...newSets[idx], type: SET_TYPES[nextTypeKey].id };
        return { ...e, sets: newSets };
      }),
    };
    set({ session: next });
    persistToDb(next);
  },

  toggleSuperset: (index, { autoClose = false } = {}) => {
    const s = get().session;
    if (!s || index >= s.exercises.length - 1) return;
    const newExs = [...s.exercises];
    const current = { ...newExs[index] };
    const next2 = { ...newExs[index + 1] };

    if (current.supersetId && next2.supersetId === current.supersetId) {
      next2.supersetId = null;
      const prev = index > 0 ? newExs[index - 1] : null;
      if (!prev || prev.supersetId !== current.supersetId) current.supersetId = null;
    } else {
      const newId = current.supersetId || `ss-${Date.now()}`;
      current.supersetId = newId;
      next2.supersetId = newId;
    }
    newExs[index] = current;
    newExs[index + 1] = next2;

    const nextState = { ...s, exercises: newExs };
    if (autoClose) {
      const r = afterRegroup(s.exercises, newExs, { memory: get().closeMemory, now: new Date().toISOString() });
      nextState.exercises = r.exercises;
      set({ closeMemory: r.memory });
    }
    set({ session: nextState });
    persistToDb(nextState);
  },

  togglePhaseForEx: (exId) => {
    const s = get().session;
    if (!s) return;
    const ids = s.phaseEnabledExIds || [];
    const next = {
      ...s,
      phaseEnabledExIds: ids.includes(exId) ? ids.filter(id => id !== exId) : [...ids, exId],
    };
    set({ session: next });
    persistToDb(next);
  },

  finishExercise: (exId) => {
    const s = get().session;
    if (!s) return;
    const next = {
      ...s,
      exercises: s.exercises.map(e =>
        e.id !== exId ? e : { ...e, finishedAt: e.finishedAt ? null : new Date().toISOString() }
      ),
    };
    set({ session: next });
    persistToDb(next);
  },

  // Toggles finishedAt on every exercise sharing supersetId, in one atomic update —
  // avoids a flicker where members briefly disagree if this looped finishExercise
  // per member instead. Same field as finishExercise, no new persisted concept: if
  // the group is later unlinked, each exercise already has its own real finishedAt.
  finishSupersetGroup: (supersetId) => {
    const s = get().session;
    if (!s || !supersetId) return;
    const allFinished = s.exercises
      .filter(e => e.supersetId === supersetId)
      .every(e => e.finishedAt);
    const stamp = allFinished ? null : new Date().toISOString();
    const next = {
      ...s,
      exercises: s.exercises.map(e =>
        e.supersetId === supersetId ? { ...e, finishedAt: stamp } : e
      ),
    };
    set({ session: next });
    persistToDb(next);
  },

  // Corte a mano («Diseño nuevo»): finaliza y anota lo que tenía cada miembro, para «Deshacer». Comparte el hueco de los borrados: vale el último.
  cutByHand: (exId, supersetId = null) => {
    const s = get().session;
    if (!s) return null;
    const closes = closesOf(s.exercises, exId);
    if (supersetId) get().finishSupersetGroup(supersetId); else get().finishExercise(exId);
    const record = { token: ++_deleteToken, kind: 'cut', exId, closes, stamps: closesOf(get().session.exercises, exId), memory: get().closeMemory };
    set({ lastDeleted: record });
    return record;
  },

  finishSession: () => {
    clearAllTimedSetTimers();
    clearRestTimerStorage();
    stopBackground(); // audio, PiP and Media Session of the rest timer die with the session
    releaseAllWakeLocks(); // and so does every screen wake lock (rest timer, timed-set holds)
    set({ session: null, lastDeleted: null, closeMemory: {} });
    persistToDb(null);
  },

  discardSession: () => {
    clearAllTimedSetTimers();
    clearRestTimerStorage();
    stopBackground(); // audio, PiP and Media Session of the rest timer die with the session
    releaseAllWakeLocks(); // and so does every screen wake lock (rest timer, timed-set holds)
    set({ session: null, lastDeleted: null, closeMemory: {} });
    persistToDb(null);
  },
}));
