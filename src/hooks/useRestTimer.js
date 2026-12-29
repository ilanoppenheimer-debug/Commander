import { useState, useEffect, useRef } from 'react';
import { playTacticalAlarm, playPreAlert, stopAlarm } from '../services/audioService';
import { useSessionStore } from '../stores/sessionStore';
import { useDesignStore } from '../stores/designStore';
import { REST_TIMER_KEY, clearRestTimerStorage } from '../utils/restTimerStorage';
import { acquireWakeLock, releaseWakeLock as releaseWakeLockOwner } from '../utils/wakeLock';
import { startBackground, bgComplete, bgPreAlert, stopBackground, bgHandlesAlarm, bgAlarming, bgRefresh } from '../features/restBackground';
import { describeNextSet } from '../utils/sessionFlow';

const REST_LOCK_OWNER = 'rest-timer';
const TIMER_STORAGE_KEY = REST_TIMER_KEY;
// The alarm repeats every 5s, 6 plays in total: ~30s of sound at most, unless the athlete
// silences it first (overlay tap / any timer control).
const ALARM_REPEAT_MS = 5000;
const ALARM_MAX_REPEATS = 6;

export const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * useRestTimer — the rest timer (countdown / stopwatch) with no view in it. AdvancedTimer (the floating bubble and its sheet) is its consumer today; the
 * new design's rest row, sheet and bar icon will read the same instance. ONE instance per app: it owns the interval, the alarm loop, the Wake Lock, the
 * persisted key (`ironcmdr_active_timer`), the background audio / PiP and the `start-rest-timer` / `cancel-rest-timer` listeners.
 *
 * Time is never counted from ticks: a start timestamp + accumulated ms live in refs (and localStorage) and every reading is `Date.now() - startedAt`.
 * Options (all optional, read through a ref so the mount-only listeners see the latest): { onEventStart() — a rest started by the set-complete event
 * (the view opens its sheet), onEventCancel() — a hold cancelled the rest, onPresetStart() — a rest started by setTimerPreset (event or shortcut) }.
 *
 * Returns { mode, isActive, initialTimerSeconds, alertInfo, sourceName, displaySecs, alertRed, showEndNow, restInProgress, hasAccumulated, hasActiveSession,
 *   handleToggleActive, handleAdjust, setTimerPreset, resetTimer, dismissAlert, stopAlarmLoop, switchMode, totalSecs }
 */
export function useRestTimer(options = {}) {
  const cb = useRef(options); cb.current = options;
  const hasActiveSession = useSessionStore(state => state.session !== null);
  const hydrated = useSessionStore(state => state.hydrated);

  const [mode,               setMode]               = useState('stopwatch');
  const [initialTimerSeconds,setInitialTimerSeconds] = useState(60);
  const [isActive,           setIsActive]           = useState(false);
  const [tick,               setTick]               = useState(0);

  const startedAtRef      = useRef(null); // ms when the current running period began
  const accumulatedMsRef  = useRef(0);    // ms from completed running periods
  const adjustSecsRef     = useRef(0);    // cumulative +/- from user buttons
  const completedRef      = useRef(false);
  const preAlertFiredRef  = useRef(false);
  const nextRef            = useRef(null);  // "what's next" label sent with the rest-timer event
  const originRef          = useRef(null);  // { exId, setIdx } of that set; only the new design sends it (to recompute "next" after a reorder)
  const sourceRef          = useRef(null);  // exercise whose set started the running rest
  const [sourceName, setSourceName] = useState(null);
  const prevHasSessionRef  = useRef(hasActiveSession);

  // End-of-rest alert shown full screen: { at: ms when it finished, next: label | null }
  const [alertInfo, setAlertInfo] = useState(null);

  // live snapshot of the countdown for it to draw/report.
  const bgSnapshotRef = useRef(() => ({ remainingSecs: 0, totalSecs: 0, name: null, next: null }));
  // Mirrors initialTimerSeconds but is also written synchronously by setTimerPreset: the
  // auto-start runs inside the same tap, before React has re-rendered with the new state.
  const durationRef = useRef(initialTimerSeconds);
  useEffect(() => { durationRef.current = initialTimerSeconds; }, [initialTimerSeconds]);
  const bgActionsRef = useRef({ stop: () => {}, dismiss: () => {} });
  const bgParams = () => ({
    getSnapshot: () => bgSnapshotRef.current(),
    onStop: () => bgActionsRef.current.stop(),       // "stop" while counting: skip the rest
    onDismiss: () => bgActionsRef.current.dismiss(), // pause/stop/close while the alarm sounds
  });

  // Alarm repeat loop — separate mechanism from completedRef, which keeps meaning
  // "the timer has finished" for the rest of the component regardless of whether the
  // alarm is still repeating or already silenced.
  const alarmIntervalRef  = useRef(null);
  const alarmRepeatsRef   = useRef(0);

  // ── Core time calculation ──────────────────────────────────────────────────

  const getElapsedMs = () => {
    const acc = accumulatedMsRef.current;
    if (!startedAtRef.current) return acc;
    return acc + (Date.now() - startedAtRef.current);
  };

  const getDisplaySeconds = () => {
    const elapsedSecs = getElapsedMs() / 1000;
    if (mode === 'timer') {
      return Math.max(0, Math.ceil(initialTimerSeconds + adjustSecsRef.current - elapsedSecs));
    }
    return Math.floor(elapsedSecs + adjustSecsRef.current);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ── Alarm repeat loop ────────────────────────────────────────────────────────
  // Started when the timer reaches 0 (app visible or not): playTacticalAlarm() every 5s,
  // 6 plays in total (~30s cap). Silenced by the full-screen alert, any timer control,
  // or the session ending. clearAlarmInterval only stops the repetition (used at the cap,
  // so the last alarm isn't cut off); stopAlarmLoop also silences what is still sounding.

  const clearAlarmInterval = () => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    alarmRepeatsRef.current = 0;
  };

  const stopAlarmLoop = () => {
    clearAlarmInterval();
    stopAlarm();
  };

  const startAlarmLoop = () => {
    alarmRepeatsRef.current = 1;
    playTacticalAlarm();
    alarmIntervalRef.current = setInterval(() => {
      alarmRepeatsRef.current += 1;
      playTacticalAlarm();
      if (alarmRepeatsRef.current >= ALARM_MAX_REPEATS) clearAlarmInterval();
    }, ALARM_REPEAT_MS);
  };

  const dismissAlert = () => {
    stopAlarmLoop();
    stopBackground();
    setAlertInfo(null);
  };

  // ── Screen Wake Lock ─────────────────────────────────────────────────────────
  // Keeps the screen on while a REST timer is counting down, so the app stays in the
  // foreground and the alert can actually be seen/heard. Shared util: it re-requests the
  // lock when the tab becomes visible again while somebody still holds it.
  const requestWakeLock = () => acquireWakeLock(REST_LOCK_OWNER);
  const releaseWakeLock = () => releaseWakeLockOwner(REST_LOCK_OWNER);

  // ── Interval — ticks every 250ms while active ──────────────────────────────

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => setTick(t => t + 1), 250);
    return () => clearInterval(interval);
  }, [isActive]);

  // Safety net — clears a mid-loop alarm interval if the component ever unmounts.
  useEffect(() => () => { stopAlarmLoop(); stopBackground(); }, []);

  // ── Completion detection and pre-alert (runs after every tick) ────────────

  useEffect(() => {
    if (!isActive || mode !== 'timer') return;
    const remaining = getDisplaySeconds();
    if (remaining <= 10 && !preAlertFiredRef.current) {
      preAlertFiredRef.current = true;
      // "PiP": the floating window is closed first and then the clip sounds (a playing PiP video
      // makes any sound take persistent audio focus). "Completo": it sounds through the
      // background <audio>. Otherwise the short clip.
      bgPreAlert().then((handled) => { if (!handled) playPreAlert(); }).catch(() => playPreAlert());
    }
    if (remaining <= 0 && !completedRef.current) {
      completedRef.current = true;
      setIsActive(false);
      persistTimerState(null); // clear storage
      releaseWakeLock();
      // Visible or not, the alarm repeats until silenced (30s cap) and the full-screen alert
      // is raised — if the app was hidden, it's what the athlete sees on coming back.
      // (In "Completo" the background <audio> element plays the alarm.)
      bgComplete();
      if (!bgHandlesAlarm()) startAlarmLoop();
      setAlertInfo({ at: Date.now(), next: nextRef.current, name: sourceRef.current });
    }
  }); // runs on every render; fine since it checks refs before acting

  // ── Wake-up on tab/app returning to foreground ─────────────────────────────

  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === 'visible') {
        setTick(t => t + 1);
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, []);

  // ── Restore from localStorage once the saved session has been loaded ───────
  // Not on first mount: session is still null until hydrateFromDb finishes, and a timer
  // with no session (a leftover key) has nothing to time — it is dropped, never restored.

  useEffect(() => {
    if (!hydrated) return;
    if (useSessionStore.getState().session === null) { clearRestTimerStorage(); return; }
    try {
      const stored = JSON.parse(localStorage.getItem(TIMER_STORAGE_KEY) || 'null');
      if (stored && stored.startedAt && stored.duration) {
        const elapsed = (Date.now() - stored.startedAt - (stored.accumulatedMs || 0)) / 1000;
        if (elapsed < stored.duration + (stored.adjustSecs || 0)) {
          startedAtRef.current     = stored.startedAt;
          accumulatedMsRef.current = stored.accumulatedMs || 0;
          adjustSecsRef.current    = stored.adjustSecs || 0;
          nextRef.current          = stored.next || null;
          sourceRef.current        = stored.exerciseName || null;
          originRef.current        = stored.origin || null;
          setSourceName(stored.exerciseName || null);
          completedRef.current     = false;
          preAlertFiredRef.current = false;
          setMode('timer');
          setInitialTimerSeconds(stored.duration);
          setIsActive(true);
          setTick(t => t + 1);
          requestWakeLock();
        } else {
          localStorage.removeItem(TIMER_STORAGE_KEY);
        }
      }
    } catch {
      localStorage.removeItem(TIMER_STORAGE_KEY);
    }
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── localStorage helpers ───────────────────────────────────────────────────

  const persistTimerState = (state) => {
    try {
      if (state) localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
      else localStorage.removeItem(TIMER_STORAGE_KEY);
    } catch {}
  };

  // ── Controls ───────────────────────────────────────────────────────────────

  const startOrResume = () => {
    stopAlarmLoop();
    startedAtRef.current = Date.now();
    completedRef.current     = false;
    preAlertFiredRef.current = false;
    setIsActive(true);
    setTick(t => t + 1);
    if (mode === 'timer') {
      requestWakeLock();
      persistTimerState({
        startedAt:    Date.now(),
        duration:     initialTimerSeconds,
        accumulatedMs: accumulatedMsRef.current,
        adjustSecs:   adjustSecsRef.current,
        exerciseName: sourceRef.current,
        next:         nextRef.current,
        ...(originRef.current ? { origin: originRef.current } : {}),
      });
    }
  };

  const pause = () => {
    if (!startedAtRef.current) return;
    accumulatedMsRef.current += Date.now() - startedAtRef.current;
    startedAtRef.current = null;
    setIsActive(false);
    persistTimerState(null);
    releaseWakeLock();
    stopBackground();
  };

  const resetTimer = () => {
    stopAlarmLoop();
    stopBackground();
    startedAtRef.current     = null;
    accumulatedMsRef.current = 0;
    adjustSecsRef.current    = 0;
    completedRef.current     = false;
    preAlertFiredRef.current = false;
    setIsActive(false);
    setAlertInfo(null);
    sourceRef.current = null;
    originRef.current = null;
    setSourceName(null);
    setTick(t => t + 1);
    persistTimerState(null);
    releaseWakeLock();
  };

  // The session ending (finish or discard) ends the rest timer with it: interval, alarm,
  // persisted key and wake lock. Only the true -> false TRANSITION counts — the initial
  // false before hydration must not wipe a timer about to be restored.
  useEffect(() => {
    if (prevHasSessionRef.current && !hasActiveSession) {
      resetTimer();
      clearRestTimerStorage();
    }
    prevHasSessionRef.current = hasActiveSession;
  }, [hasActiveSession]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggleActive = () => {
    stopAlarmLoop();
    if (isActive) pause();
    else startOrResume();
  };

  const handleAdjust = (deltaSecs) => {
    adjustSecsRef.current += deltaSecs;
    if (mode === 'timer' && getDisplaySeconds() <= 0) {
      adjustSecsRef.current -= deltaSecs; // revert
    }
    setTick(t => t + 1);
    if (navigator.vibrate) navigator.vibrate(30);
    // Update localStorage
    if (mode === 'timer' && startedAtRef.current) {
      persistTimerState({
        startedAt:    startedAtRef.current,
        duration:     initialTimerSeconds,
        accumulatedMs: accumulatedMsRef.current,
        adjustSecs:   adjustSecsRef.current,
        exerciseName: sourceRef.current,
        next:         nextRef.current,
        ...(originRef.current ? { origin: originRef.current } : {}),
      });
    }
  };

  const setTimerPreset = (secs, next = null, name = null) => {
    if (bgAlarming()) stopBackground(); // a new rest ends the previous alarm held by the background audio / window
    durationRef.current = secs;
    stopAlarmLoop();
    setAlertInfo(null);
    nextRef.current = next;
    sourceRef.current = name;
    originRef.current = null;
    setSourceName(name);
    requestWakeLock();
    startedAtRef.current     = Date.now();
    accumulatedMsRef.current = 0;
    adjustSecsRef.current    = 0;
    completedRef.current     = false;
    preAlertFiredRef.current = false;
    setMode('timer');
    setInitialTimerSeconds(secs);
    setIsActive(true);
    cb.current.onPresetStart?.();
    setTick(t => t + 1);
    persistTimerState({
      startedAt: Date.now(),
      duration:  secs,
      accumulatedMs: 0,
      adjustSecs: 0,
      exerciseName: name,
      next,
    });
  };

  // ── Listen for auto-trigger from session sets ──────────────────────────────

  useEffect(() => {
    const handler = (e) => {
      const { seconds: restSecs, next, exerciseName } = e.detail || {};
      if (!restSecs) return;
      setTimerPreset(restSecs, next || null, exerciseName || null);
      // The background part (PiP, plus the audio + notification in "Completo")
      // starts still inside the tap on a set's check button (the event is dispatched
      // synchronously from its click handler), so audio.play() and requestPictureInPicture()
      // have their user gesture. A PiP that can't open leaves the rest running, without any
      // visible error.
      startBackground(bgParams());
      cb.current.onEventStart?.();
    };
    // One timer at a time: a timed-set hold that starts cancels the rest timer — running or
    // already finished with its alarm/alert up — silently (no alarm, no end-of-rest overlay).
    // resetTimer also releases the rest wake lock and the background audio/PiP.
    const cancelHandler = () => { cb.current.onEventCancel?.(); resetTimer(); };
    const patchStored = (changes) => {
      try {
        const stored = JSON.parse(localStorage.getItem(TIMER_STORAGE_KEY) || 'null');
        if (stored) persistTimerState({ ...stored, ...changes });
      } catch { /* non-blocking */ }
    };
    // New design only: which set the running rest came from (sent right after the start event).
    const originHandler = (e) => {
      originRef.current = e.detail || null;
      patchStored({ origin: originRef.current });
    };
    // New design: the order or the groups changed with a rest up → "Sigue" is worked out again (or dropped: better nothing than the
    // wrong exercise). The time left is not touched.
    const structureHandler = (e) => {
      const list = e.detail?.exercises;
      const origin = originRef.current;
      const ex = origin ? list?.find((x) => x?.id === origin.exId) : null;
      const next = ex ? describeNextSet(ex, origin.setIdx, list) : null;
      if (next === nextRef.current) return;
      nextRef.current = next;
      patchStored({ next });
      setAlertInfo((a) => (a ? { ...a, next } : a));
      bgRefresh();
      setTick((t) => t + 1);
    };
    window.addEventListener('iron-cmdr:rest-origin', originHandler);
    window.addEventListener('iron-cmdr:rest-structure-changed', structureHandler);
    window.addEventListener('iron-cmdr:start-rest-timer', handler);
    window.addEventListener('iron-cmdr:cancel-rest-timer', cancelHandler);
    return () => {
      window.removeEventListener('iron-cmdr:rest-origin', originHandler);
      window.removeEventListener('iron-cmdr:rest-structure-changed', structureHandler);
      window.removeEventListener('iron-cmdr:start-rest-timer', handler);
      window.removeEventListener('iron-cmdr:cancel-rest-timer', cancelHandler);
    };
  }, []);


  const displaySecs = getDisplaySeconds();
  bgSnapshotRef.current = () => {
    const total = Math.max(1, durationRef.current + adjustSecsRef.current);
    const elapsed = getElapsedMs();
    return {
      remainingSecs: Math.max(0, Math.ceil(total - elapsed / 1000)),
      totalSecs: total,
      name: sourceRef.current,
      next: nextRef.current,
      newDesign: useDesignStore.getState().newDesign, // la ventana PiP se dibuja con los tokens del «Diseño nuevo» (solo colores y fuente)
    };
  };
  bgActionsRef.current = { stop: resetTimer, dismiss: dismissAlert };
  const alertRed = isActive && mode === 'timer' && displaySecs <= 10;
  // The last 10 s (same moment as the pre-alert beep): a one-tap way to end the rest early.
  const showEndNow = alertRed && displaySecs > 0 && !alertInfo;
  // A rest in progress (running or paused part-way): "Reiniciar" in the expanded view reads "Terminar descanso".
  const restInProgress = mode === 'timer' && (isActive || accumulatedMsRef.current > 0);
  return {
    mode, isActive, initialTimerSeconds, alertInfo, sourceName, displaySecs, alertRed, showEndNow, restInProgress,
    hasAccumulated: accumulatedMsRef.current > 0, hasActiveSession,
    // Lo que dura el descanso en curso (con los ±15): la barra de la fila del descanso nuevo se vacía contra esto.
    totalSecs: Math.max(1, initialTimerSeconds + adjustSecsRef.current),
    handleToggleActive, handleAdjust, setTimerPreset, resetTimer, dismissAlert, stopAlarmLoop,
    // «Cambiar» (stopwatch ⇄ timer): same three steps, same order, as the sheet had inline.
    switchMode: () => {
      const next = mode === 'stopwatch' ? 'timer' : 'stopwatch';
      setMode(next);
      resetTimer();
      if (next === 'timer') setInitialTimerSeconds(60);
    },
  };
}
