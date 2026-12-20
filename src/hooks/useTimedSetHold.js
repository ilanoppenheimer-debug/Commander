import { useState, useRef, useEffect } from 'react';
import { timerKey } from '../utils/timedSetTimerStorage';
import { isMaxPlan, plannedRangeLabel } from '../utils/timedPlan';
import { acquireWakeLock, releaseWakeLock } from '../utils/wakeLock';
import { playHoldTargetBeep } from '../services/audioService';
import { useConfirm } from '../components/ui/ConfirmDialog';

export const COUNTDOWN_SECONDS = 5;
const DEFAULT_TARGET_SECONDS = 30; // no Coach target and no history
const MIN_TARGET_SECONDS = 5;      // floor of the (adjusted) hold target
const ADJUST_STEP = 15;
const ADJUST_STEP_LONG = 60;       // from LONG_STEP_FROM on, the ± buttons move a minute
const LONG_STEP_FROM = 180;

export const hasRealValue = (v) => {
  const n = parseFloat(v);
  return !isNaN(n) && n > 0;
};

/**
 * useTimedSetHold — the hold of one time-based set (countdown 5 s → running → pending →
 * confirmed seconds), with no view in it. TimedSetRow (current design) is its consumer;
 * the new card will be the second one.
 *
 * Phase machine: idle | countdown | running | pending | editing. The time is NEVER counted
 * from ticks: a start timestamp lives in localStorage (`timerKey(exerciseId, setIndex)`,
 * see timedSetTimerStorage) and every reading is `Date.now() - startedAt`, so a suspended
 * tab can't desync it. The 250 ms tick only drives re-renders.
 *
 * Args: { exerciseId, setIndex, set, getHistorySeconds, timedMode, onUpdateField,
 *         onToggleCompleted, onHoldStart, onHoldEnd, onHoldRestored }
 *  - onUpdateField('seconds', '45') writes the confirmed result (same call the row always made).
 *  - onToggleCompleted() runs at the end of completeTap (after stopping/confirming the hold).
 *  - Presentation hooks for a view that has an overlay (all optional):
 *      onHoldStart()            a hold just started (countdown begins)
 *      onHoldEnd(startedAt)     a running/countdown hold ended (cancel, stop, complete) — called BEFORE
 *                               the start timestamp is cleared
 *      onHoldRestored(startedAt) a hold was restored from localStorage on mount
 *
 * Returns: { phase, pendingSeconds, adjust, targetSecs, source, targetLabel, isMax, holdMode,
 *   adjustStep, countdownLeft(), runningSeconds(), startedAt(), controlTap(), displayTap(),
 *   completeTap(), adjustTarget(delta) (at rest it calls onGoalChange; with a hold active it moves that hold's targetAdjust), commitSeconds(value), padOpen, closePad() }
 */
export function useTimedSetHold({
  exerciseId, setIndex, set, getHistorySeconds, timedMode = 'stopwatch',
  onUpdateField, onToggleCompleted, onHoldStart, onHoldEnd, onHoldRestored,
  // New card only (the current design never passes these): `newTarget` = the target comes from the set's own `goalSeconds` first
  // (the athlete's), then the Coach's targetSeconds, then the last logged time — and with none of them there is NO target (counts up, no
  // beep; the 30 s default is for the current design only). `onGoalChange(seconds)` = how a target edited at rest (±15) is written.
  newTarget = false, onGoalChange,
}) {
  const confirm = useConfirm();
  const [showSecondsPad, setShowSecondsPad] = useState(false);

  // idle | countdown | running | pending | editing
  const [phase, setPhase] = useState('idle');
  const [pendingSeconds, setPendingSeconds] = useState(null);
  const [, setTick] = useState(0);

  const startedAtRef = useRef(null); // ms; fijo desde el tap de play hasta stop/cancel
  const storageKey = timerKey(exerciseId, setIndex);

  // Screen stays on while the hold runs: acquired when the countdown starts, released on
  // stop / cancel / complete / unmount (and by the store when the session ends).
  const lockOwner = `timedset:${storageKey}`;
  useEffect(() => () => releaseWakeLock(lockOwner), [lockOwner]);
  // The target beep fires once, only when the page is visible, and only for a crossing
  // seen live: switching to "temporizador" after the target, or coming back from the
  // background past it, shows +N without a late beep.
  const armedRef = useRef(false);
  // Target of THIS hold: the Coach's targetSeconds, else the longest hold of the exercise's
  // last logged appearance (history), else 30 s; plus the athlete's -15/+15 adjustment.
  // Computed when the hold starts (or is restored) and then frozen; the adjustment lives
  // in the hold's own storage key and dies with it — it never touches set.planned,
  // targetSeconds or the history.
  const baseRef = useRef({ secs: DEFAULT_TARGET_SECONDS, source: 'default' });
  const adjustRef = useRef(0);
  const [adjust, setAdjustState] = useState(0);
  const computeBase = () => {
    if (newTarget) {
      const goal = Number(set?.goalSeconds);
      if (goal > 0) return { secs: goal, source: 'goal' };
    }
    const coach = Number(set?.targetSeconds);
    if (coach > 0) return { secs: coach, source: 'coach' };
    const hist = Number(getHistorySeconds?.());
    if (hist > 0) return { secs: hist, source: 'history' };
    return newTarget ? { secs: 0, source: 'none' } : { secs: DEFAULT_TARGET_SECONDS, source: 'default' };
  };

  // stoppedAt is only written when the timer moves into 'pending' — its presence is
  // what tells the restore effect below which phase to reconstruct.
  const persistTimer = (startedAt, stoppedAt) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        startedAt,
        ...(stoppedAt ? { stoppedAt } : {}),
        ...(adjustRef.current ? { targetAdjust: adjustRef.current } : {}),
      }));
    } catch {}
  };
  const clearPersisted = () => {
    try { localStorage.removeItem(storageKey); } catch {}
  };

  // ── Restore from localStorage on mount: read persisted real timestamps, derive
  // phase/value purely from them, never from a stored count. 'pending' is reconstructed
  // from two real clock readings, not from a persisted number. ──
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (stored?.startedAt && stored?.stoppedAt) {
        const secs = Math.max(0, Math.floor((stored.stoppedAt - stored.startedAt) / 1000 - COUNTDOWN_SECONDS));
        setPendingSeconds(secs);
        setPhase('pending');
      } else if (stored?.startedAt) {
        startedAtRef.current = stored.startedAt;
        baseRef.current = computeBase();
        adjustRef.current = Number(stored.targetAdjust) || 0;
        setAdjustState(adjustRef.current);
        const elapsed = (Date.now() - stored.startedAt) / 1000;
        setPhase(elapsed < COUNTDOWN_SECONDS ? 'countdown' : 'running');
        setTick(t => t + 1);
        acquireWakeLock(lockOwner);
        onHoldRestored?.(stored.startedAt);
      }
    } catch {
      clearPersisted();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Wake-up on tab/app returning to foreground ──
  useEffect(() => {
    const handler = () => { if (document.visibilityState === 'visible') setTick(t => t + 1); };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, []);

  // ── Timer ticking (250ms) — only drives re-renders; the actual elapsed value is
  // always recomputed from Date.now() - startedAtRef. ──
  useEffect(() => {
    if (phase !== 'countdown' && phase !== 'running') return;
    const interval = setInterval(() => setTick(t => t + 1), 250);
    return () => clearInterval(interval);
  }, [phase]);

  const getElapsedTotal = () => {
    if (!startedAtRef.current) return 0;
    return (Date.now() - startedAtRef.current) / 1000;
  };
  const countdownLeft = () => Math.max(0, Math.ceil(COUNTDOWN_SECONDS - getElapsedTotal()));
  const runningSeconds = () => Math.max(0, Math.floor(getElapsedTotal() - COUNTDOWN_SECONDS));

  useEffect(() => {
    if (phase !== 'countdown') return;
    if (getElapsedTotal() >= COUNTDOWN_SECONDS) setPhase('running');
  }); // runs every render while ticking; only acts once real elapsed time crosses COUNTDOWN_SECONDS

  const startTimer = () => {
    const startedAt = Date.now();
    startedAtRef.current = startedAt;
    armedRef.current = false;
    baseRef.current = computeBase();
    adjustRef.current = 0;
    setAdjustState(0);
    setPhase('countdown');
    persistTimer(startedAt);
    // One timer at a time: starting a hold silently cancels a running (or finished and
    // still alarming) rest timer.
    window.dispatchEvent(new CustomEvent('iron-cmdr:cancel-rest-timer'));
    acquireWakeLock(lockOwner);
    onHoldStart?.();
  };

  // With a hold active the base is the frozen one; otherwise (idle/pending/editing) it is computed live.
  const active = phase === 'countdown' || phase === 'running';
  const base = active ? baseRef.current : computeBase();
  const rawTarget = base.secs + (active ? adjust : 0);
  const targetSecs = base.secs <= 0 && rawTarget <= 0 ? 0 : Math.max(MIN_TARGET_SECONDS, rawTarget); // 0 = no target (new card)
  // "máx" has no target to count down to: always a stopwatch, whatever mode the exercise remembers.
  const isMax = isMaxPlan(set?.planned?.reps);
  const holdMode = !isMax && !(newTarget && targetSecs <= 0) && timedMode === 'timer' ? 'timer' : 'stopwatch';
  // A Coach range ("30-40 s", "1-2 min") is shown as written; the hold counts to its lower end.
  const targetLabel = base.source === 'coach' ? plannedRangeLabel(set?.planned?.reps) : null;
  const adjustStep = targetSecs >= LONG_STEP_FROM ? ADJUST_STEP_LONG : ADJUST_STEP;

  // -15 / +15 on the target of this hold, never below MIN_TARGET_SECONDS (the stored
  // adjustment is clamped, so +15 from the floor really adds 15).
  const adjustTarget = (delta) => {
    if (!active) {
      // At rest the target is the set's own: written by the caller (goalSeconds). From "no target", −15 does nothing and +15 sets 0:15.
      if (!onGoalChange || (targetSecs <= 0 && delta < 0)) return;
      onGoalChange(Math.max(MIN_TARGET_SECONDS, targetSecs + delta));
      return;
    }
    const next = Math.max(adjustRef.current + delta, MIN_TARGET_SECONDS - baseRef.current.secs);
    adjustRef.current = next;
    setAdjustState(next);
    if (startedAtRef.current) persistTimer(startedAtRef.current);
  };

  // Beep on crossing the target in timer mode (see armedRef above).
  useEffect(() => {
    if (phase !== 'running' || holdMode !== 'timer') { armedRef.current = false; return; }
    const secs = runningSeconds();
    if (secs < targetSecs) { armedRef.current = true; return; }
    if (armedRef.current) {
      armedRef.current = false;
      if (secs - targetSecs <= 1 && document.visibilityState === 'visible') playHoldTargetBeep();
    }
  });

  const controlTap = async () => {
    if (phase === 'idle') {
      // Gate sí/no con el diálogo propio (se usa en plena sesión: botones grandes). Solo la rama que ya tenía un
      // tiempo confirmado espera la respuesta; sin tiempo previo arranca en el mismo toque, como siempre.
      if (hasRealValue(set?.seconds) && !(await confirm({
        title: '¿Reiniciar el timer?',
        message: 'Ya hay un tiempo guardado en esta serie. Si reinicias, se reemplaza.',
        confirmLabel: 'Reiniciar timer',
      }))) {
        return; // cancelar no toca nada — seconds, phase y storage quedan exactamente como estaban
      }
      startTimer();
      return;
    }
    if (phase === 'countdown') { onHoldEnd?.(startedAtRef.current); startedAtRef.current = null; setPhase('idle'); clearPersisted(); releaseWakeLock(lockOwner); return; } // cancel
    if (phase === 'running') {
      const secs = runningSeconds(); // reads startedAtRef.current — must run before it's nulled below
      persistTimer(startedAtRef.current, Date.now()); // keeps pending alive across a remount, see restore effect
      setPendingSeconds(secs);
      onHoldEnd?.(startedAtRef.current);
      startedAtRef.current = null;
      setPhase('pending');
      releaseWakeLock(lockOwner);
      return;
    }
    if (phase === 'pending') {
      // Descarta — el control chico ya no confirma, ver displayTap.
      setPendingSeconds(null);
      setPhase('idle');
      clearPersisted();
    }
  };

  // Writes `value` (seconds, string) as the set's result. A stopped time waiting for its confirm is replaced by it.
  const commitSeconds = (value) => {
    onUpdateField('seconds', value);
    if (phase === 'pending') { setPendingSeconds(null); setPhase('idle'); clearPersisted(); }
  };

  // The big seconds cell. With a hold running it does nothing here (the view reopens its
  // full-screen view); the other phases are the hook's.
  const displayTap = () => {
    if (phase === 'countdown' || phase === 'running') return;
    if (phase === 'pending') {
      // Confirma — la celda grande es el target obvio para "aceptar lo que veo".
      onUpdateField('seconds', String(pendingSeconds));
      setPendingSeconds(null);
      setPhase('idle');
      clearPersisted();
      return;
    }
    // Manual entry — the timer stays reachable via the control (idle branch of controlTap).
    // Both branches open the same SecondsNumPad — 'editing' just keeps the phase visible
    // while the sheet is open.
    if (phase === 'idle' && !hasRealValue(set?.seconds)) { setShowSecondsPad(true); return; }
    if (phase === 'idle' && hasRealValue(set?.seconds)) { setPhase('editing'); }
  };

  // Closes the seconds pad regardless of which path opened it.
  const closePad = () => {
    setShowSecondsPad(false);
    if (phase === 'editing') setPhase('idle');
  };

  // Completing is the athlete's explicit "I'm done" signal — it implicitly stops
  // whatever the timer is doing and confirms the real elapsed value in the same
  // gesture. 'pending' already has a stopped, stable value; 'running' gets stopped here.
  const completeTap = () => {
    if (!set?.completed && phase === 'pending') {
      onUpdateField('seconds', String(pendingSeconds));
      setPendingSeconds(null);
      setPhase('idle');
      clearPersisted();
    } else if (!set?.completed && phase === 'running') {
      onUpdateField('seconds', String(runningSeconds()));
      onHoldEnd?.(startedAtRef.current);
      startedAtRef.current = null;
      setPhase('idle');
      clearPersisted();
      releaseWakeLock(lockOwner);
    }
    onToggleCompleted();
  };

  return {
    phase, pendingSeconds, adjust, targetSecs, source: base.source, targetLabel,
    isMax, holdMode, adjustStep,
    countdownLeft, runningSeconds, startedAt: () => startedAtRef.current,
    controlTap, displayTap, completeTap, adjustTarget, commitSeconds,
    padOpen: showSecondsPad || phase === 'editing', closePad,
  };
}
