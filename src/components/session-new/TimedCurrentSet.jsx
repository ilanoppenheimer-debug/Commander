import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useTimedSetHold, hasRealValue } from '../../hooks/useTimedSetHold';
import { SecondsNumPad } from '../keypad/SecondsNumPad';
import { StopwatchClock } from './StopwatchClock';
import { clock } from './format';

const LEVELS = [
  { value: '1', label: 'Baja', dot: 'bg-int-green' },
  { value: '2', label: 'Media', dot: 'bg-int-yellow' },
  { value: '3', label: 'Alta', dot: 'bg-int-red' },
];
const stepText = (step) => (step >= 60 ? clock(step) : String(step));
const stepWords = (step) => (step >= 60 ? `${step / 60} minuto${step >= 120 ? 's' : ''}` : `${step} segundos`);

// «FC media ___ lpm»: input nativo con teclado numérico; escribe al salir del campo o con Enter, y solo si es > 0 (como la FC de la vista actual).
function HrField({ value, onCommit }) {
  const [draft, setDraft] = useState(value ?? '');
  const commit = () => { const n = parseFloat(draft); if (!Number.isNaN(n) && n > 0) onCommit(String(draft)); };
  return (
    <label className="mt-3 h-14 rounded-2xl border-[1.5px] border-ic-line flex items-center gap-3 px-4">
      <Heart size={22} className="text-int-red fill-current shrink-0" aria-hidden="true" />
      <span className="flex-1 text-[17px] text-ic-muted">FC media</span>
      <input
        type="number" inputMode="numeric" aria-label="FC media" value={draft}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        className="w-20 bg-transparent text-right font-cond font-extrabold text-[34px] leading-none text-ic-text outline-none border-b-2 border-dashed border-ic-faint"
      />
      <span className="text-[17px] text-ic-muted">lpm</span>
    </label>
  );
}

// Serie de tiempo actual DENTRO de la tarjeta (diseño nuevo, series-tiempo README v1.1): cronómetro a la izquierda, tiempo grande a la derecha con −15/+15,
// compañero siempre visible y HECHA. Toda la lógica del hold es de useTimedSetHold (el mismo hook de la vista actual).
export function TimedCurrentSet({ exercise, set, index, history, actions, companion, timedMode, getHistorySeconds, onDone }) {
  const hold = useTimedSetHold({
    exerciseId: exercise.id, setIndex: index, set, getHistorySeconds, timedMode,
    onUpdateField: (field, value) => actions.updateSet(exercise.id, index - 1, field, value),
    onToggleCompleted: onDone,
  });
  const { phase } = hold;
  const [pendingPad, setPendingPad] = useState(false);
  const saved = hasRealValue(set?.seconds);
  const running = phase === 'running';
  const counting = phase === 'countdown';
  const pending = phase === 'pending';
  const target = hold.targetSecs;
  const timer = hold.holdMode === 'timer' && !hold.isMax;
  const secs = running ? hold.runningSeconds() : 0;
  const over = running && timer && secs >= target;

  let big; let bigTone = 'text-ic-text';
  if (running) {
    if (over) { big = `+${clock(secs - target)}`; bigTone = 'text-volt'; } else big = clock(timer ? target - secs : secs);
  } else if (pending) big = clock(hold.pendingSeconds);
  else if (saved) big = clock(parseInt(set.seconds, 10));
  else big = clock(hold.isMax ? 0 : target);

  const clockState = running ? 'running' : counting ? 'countdown' : (pending || saved) ? 'repeat' : 'idle';
  const progress = running ? (timer ? Math.min(1, secs / target) : (secs % 60) / 60) : 0;
  const clockLabel = { idle: 'Iniciar timer', countdown: 'Cancelar timer', running: 'Cronómetro corriendo', repeat: 'Repetir tiempo' }[clockState];
  const canComplete = running || pending || saved;

  const tapNumber = () => {
    if (running || counting) return; // el tiempo en vivo no se edita; el objetivo solo se mueve con −15/+15
    if (pending) setPendingPad(true); else hold.displayTap();
  };

  return (
    <div className="mt-2">
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center">
          <button type="button" onClick={hold.controlTap} disabled={running} aria-label={clockLabel} className="active:scale-95 transition-transform">
            <StopwatchClock state={clockState} countdown={hold.countdownLeft()} progress={progress} />
          </button>
          {running && (
            <button type="button" onClick={hold.cancelHold} aria-label="Cancelar" className="mt-1 h-8 px-3 rounded-2xl border-[1.5px] border-ic-line text-ic-muted text-[13px] font-semibold">✕ Cancelar</button>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col items-center">
          <button type="button" onClick={tapNumber} aria-label="Tiempo de la serie" className="border-b-2 border-dashed border-ic-faint pb-0.5">
            <span className={`block font-cond font-extrabold ${big.length > 4 ? 'text-[60px]' : 'text-[84px]'} leading-[0.9] tabular-nums ${bigTone}`}>{big}</span>
          </button>
          {!hold.isMax && (
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={pending} onClick={() => hold.adjustTarget(-hold.adjustStep)} aria-label={`Restar ${stepWords(hold.adjustStep)} al objetivo`} className="h-12 min-w-[64px] px-3 rounded-full border-[1.5px] border-ic-line text-ic-text font-cond font-extrabold text-xl disabled:opacity-30">−{stepText(hold.adjustStep)}</button>
              <button type="button" disabled={pending} onClick={() => hold.adjustTarget(hold.adjustStep)} aria-label={`Sumar ${stepWords(hold.adjustStep)} al objetivo`} className="h-12 min-w-[64px] px-3 rounded-full border-[1.5px] border-ic-line text-ic-text font-cond font-extrabold text-xl disabled:opacity-30">+{stepText(hold.adjustStep)}</button>
            </div>
          )}
        </div>
      </div>

      {companion === 'difficulty' && (
        <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Dificultad">
          {LEVELS.map((l) => (
            <button key={l.value} type="button" aria-pressed={set?.companionValue === l.value} onClick={() => actions.updateSet(exercise.id, index - 1, 'companionValue', l.value)} className={`h-[54px] rounded-2xl flex items-center justify-center gap-2 text-[17px] text-ic-text border-[1.5px] ${set?.companionValue === l.value ? 'border-ic-text' : 'border-ic-line'}`}>
              <span className={`w-3 h-3 rounded-full ${l.dot}`} />{l.label}
            </button>
          ))}
        </div>
      )}
      {companion === 'hr' && <HrField key={`${index}-${set?.companionValue ?? ''}`} value={set?.companionValue} onCommit={(v) => actions.updateSet(exercise.id, index - 1, 'companionValue', v)} />}

      <button
        type="button" disabled={!canComplete} onClick={hold.completeTap}
        className={`mt-3 h-[54px] w-full rounded-[27px] font-cond font-extrabold text-[22px] tracking-[0.08em] ${canComplete ? 'bg-volt text-on-volt' : 'bg-ic-line text-ic-faint cursor-not-allowed'}`}
      >
        HECHA
      </button>

      {hold.padOpen && (
        <SecondsNumPad open onClose={hold.closePad} initialValue={set?.seconds} setIndex={index} onSave={(val) => actions.updateSet(exercise.id, index - 1, 'seconds', val)} />
      )}
      {pendingPad && (
        <SecondsNumPad open onClose={() => setPendingPad(false)} initialValue={hold.pendingSeconds} setIndex={index} onSave={(val) => hold.commitSeconds(val)} />
      )}
    </div>
  );
}
