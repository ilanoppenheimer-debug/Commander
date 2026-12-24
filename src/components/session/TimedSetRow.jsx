import { useState } from 'react';
import { CheckCircle2, Circle, X as XIcon, StickyNote, Play, Square, XCircle, Pencil, Maximize2 } from 'lucide-react';
import { formatSeconds } from '../../utils/formatters';
import { companionKind, isValidHr, HR_MIN, HR_MAX } from '../../utils/companion';
import { NoteModal } from './NoteModal';
import { SecondsNumPad } from '../keypad/SecondsNumPad';
import { markHoldMinimized, unmarkHoldMinimized, isHoldMinimized } from '../../utils/timedSetTimerStorage';
import { useTimedSetHold, hasRealValue } from '../../hooks/useTimedSetHold';
import { TimedHoldOverlay } from './TimedHoldOverlay';

// Duplicated from SetRow.jsx rather than imported — SetRow.jsx is not touched in this
// phase (explicit constraint), so its unexported local constants aren't reachable here.
const TYPE_STYLES = {
  top:     'bg-amber-500/20 border-amber-500/50 text-amber-300',
  backoff: 'bg-slate-700/40 border-slate-600 text-slate-400',
  back:    'bg-slate-700/40 border-slate-600 text-slate-400',
  warmup:  'bg-slate-700/50 border-slate-500 text-slate-300',
  drop:    'bg-purple-500/25 border-purple-500 text-purple-300',
  amrap:   'bg-rose-500/25 border-rose-500 text-rose-300',
};

const TYPE_LABELS = {
  top: 'TOP', backoff: 'BACK', warmup: 'W', drop: 'DROP', amrap: 'AMRAP',
};

const DIFFICULTY_LEVELS = [
  { value: '1', className: 'bg-emerald-500 border-emerald-400' },
  { value: '2', className: 'bg-amber-500 border-amber-400' },
  { value: '3', className: 'bg-red-500 border-red-400' },
];

/**
 * TimedSetRow — hermano de SetRow, mismo grid (56px, 7 columnas) para ejercicios con
 * measurement === 'time'. En vez de weight/reps/rpe: segundos (con timer propio,
 * countdown 5s + conteo ascendente) y un campo "compañero" condicional (difficulty
 * semáforo o FC), según lo que devuelva getCompanion(ex.name) en el padre.
 *
 * El timer sobrevive que el navegador suspenda la pestaña (el atleta suelta el
 * teléfono durante el hold): copia el patrón de persistencia de AdvancedTimer.jsx
 * (no el componente) — se persiste un timestamp de inicio en localStorage, y todo
 * cálculo de tiempo transcurrido se hace por diferencia contra Date.now() al leer,
 * nunca contando ticks de setInterval (que se pausan solos en background). Al
 * detener, el valor no se escribe solo: queda como placeholder gris (mismo
 * renderField real→placeholder→— que SetRow) hasta que el atleta lo confirma —
 * igual que AdvancedTimer, ese estado "detenido sin confirmar" no persiste (se
 * limpia de localStorage al tocar stop), solo countdown/running.
 *
 * Confirmar vs. descartar: tocar la celda grande de segundos (donde se ve el
 * placeholder) CONFIRMA — es el target más grande y obvio de la fila, así que es
 * el que tiene que coincidir con la intención de "aceptar lo que estoy viendo".
 * El botón de control chico, en este mismo estado, hace lo opuesto: descarta y
 * vuelve a idle para reintentar. Antes era al revés (control confirmaba, la celda
 * descartaba) — eso causaba que se guardara companionValue sin seconds cuando el
 * atleta tocaba la celda grande creyendo que confirmaba.
 *
 * Clave de persistencia = exerciseId + setIndex (no hay id estable por set en el
 * modelo de datos actual). Si el set se borra o se reordena mientras el timer está
 * corriendo, la key puede quedar huérfana o apuntar a otro set al recargar — caso
 * borde aceptado, no hay id de set más estable para anclar esto hoy.
 */
export const TimedSetRow = ({
  set, setIndex, exerciseId, exerciseName, companion,
  timedMode = 'stopwatch', getHistorySeconds, onTimedModeChange,
  onToggleCompleted, onUpdateField, onCycleType, onDelete, onSaveNote,
}) => {
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [hrEditing, setHrEditing] = useState(false);
  const [hrDraft, setHrDraft] = useState('');
  const [hrFuera, setHrFuera] = useState(false);

  // Full-screen view of the hold (countdown + running). Presentation only: the state
  // machine, the persisted timestamps and the ■ logic live in useTimedSetHold.
  const [overlayOpen, setOverlayOpen] = useState(false);
  const hold = useTimedSetHold({
    exerciseId, setIndex, set, getHistorySeconds, timedMode, onUpdateField, onToggleCompleted,
    onHoldStart: () => setOverlayOpen(true),
    onHoldEnd: (startedAt) => { unmarkHoldMinimized(exerciseId, startedAt); setOverlayOpen(false); },
    // A reload mid-hold reopens the full-screen view with the real time. A remount while the page lives (a set
    // added or deleted: the rows are re-keyed) must NOT reopen a hold the athlete minimized.
    onHoldRestored: (startedAt) => setOverlayOpen(!isHoldMinimized(exerciseId, startedAt)),
  });
  const { phase, pendingSeconds, adjust } = hold;
  const getCountdownLeft = hold.countdownLeft;
  const getRunningSeconds = hold.runningSeconds;

  const isDone   = !!set?.completed;
  const type     = set?.type && set.type !== 'normal' ? set.type : null;
  const tagStyle = type ? (TYPE_STYLES[type] || TYPE_STYLES.warmup) : null;
  const tagLabel = type ? (TYPE_LABELS[type] || type.toUpperCase().slice(0, 4)) : null;
  const hasNote  = !!(set?.notes && set.notes.trim().length > 0);

  const fieldBtnClass = isDone
    ? 'bg-emerald-950/30 border border-emerald-800/30 cursor-pointer'
    : 'bg-slate-900/60 hover:bg-slate-900 active:bg-slate-800 border border-slate-800';

  const handleDisplayTap = () => {
    if (phase === 'countdown' || phase === 'running') { unmarkHoldMinimized(exerciseId, hold.startedAt()); setOverlayOpen(true); return; } // reopen the full-screen view
    hold.displayTap();
  };

  const commitHr = () => {
    setHrEditing(false);
    const n = parseFloat(hrDraft);
    if (isNaN(n) || n <= 0) return;
    if (isValidHr(n)) onUpdateField('companionValue', hrDraft);
    else { setHrFuera(true); setTimeout(() => setHrFuera(false), 3000); } // un 2 se leería como dificultad
  };

  // ── Seconds cell content ─────────────────────────────────────────────────────
  // 'editing' has no cell content of its own anymore — it falls through to the
  // hasRealValue branch below (true by construction: editing is only entered when a
  // real value already exists), showing the confirmed value while SecondsNumPad
  // handles the actual correction as an overlay.
  let secondsContent;
  if (phase === 'countdown') {
    secondsContent = <span className="text-accent-400 font-black text-lg tabular-nums">{getCountdownLeft()}</span>;
  } else if (phase === 'running') {
    secondsContent = (
      <span className="flex items-center gap-1 text-accent-400 font-bold tabular-nums">
        {formatSeconds(getRunningSeconds())}<Maximize2 size={10} className="text-slate-500" aria-hidden="true" />
      </span>
    );
  } else if (phase === 'pending') {
    secondsContent = (
      <span className="text-slate-500 italic font-normal text-xs">{formatSeconds(pendingSeconds)}</span>
    );
  } else if (hasRealValue(set?.seconds)) {
    secondsContent = (
      <span className={isDone ? 'text-slate-500' : 'text-slate-100'}>{formatSeconds(parseInt(set.seconds, 10))}</span>
    );
  } else {
    secondsContent = <span className="text-slate-700 font-normal">—</span>;
  }

  // ── Control icon (advances the timer state machine) ─────────────────────────
  // 'pending' shows a discard icon now, not a confirm check — confirming moved to
  // the seconds display cell (handleDisplayTap). Reuses the same X icon/style as
  // "Eliminar serie" below, per the fix design — distinguished by position (this
  // one only appears transiently in 'pending') rather than a different icon.
  let controlIcon = null;
  let controlAriaLabel = 'Iniciar timer';
  if (phase === 'idle') {
    controlIcon = <Play size={14} className="text-slate-500" />;
  } else if (phase === 'countdown') {
    controlIcon = <XCircle size={14} className="text-slate-500" />;
    controlAriaLabel = 'Cancelar timer';
  } else if (phase === 'running') {
    controlIcon = <Square size={13} className="text-red-400" fill="currentColor" />;
    controlAriaLabel = 'Detener timer';
  } else if (phase === 'pending') {
    controlIcon = <XIcon size={15} className="text-slate-500" />;
    controlAriaLabel = 'Descartar tiempo y reintentar';
  } else if (phase === 'editing') {
    // Tocar el control acá sigue sin hacer nada (controlTap no tiene rama para
    // 'editing') — este ícono es puramente informativo: "estás corrigiendo un valor ya
    // confirmado", para que no quede en blanco con el label viejo de "Iniciar timer".
    controlIcon = <Pencil size={13} className="text-slate-500" />;
    controlAriaLabel = 'Editando tiempo';
  }

  // ── Companion cell content ───────────────────────────────────────────────────
  let companionContent = <span className="text-slate-700 font-normal">—</span>;
  // Una serie hecha muestra lo que tiene guardado; una por hacer ofrece lo que diga la configuración.
  const shownKind = (isDone && companionKind(set?.companionValue, companion)) || companion;
  if (hrFuera) {
    companionContent = <span role="alert" className="text-red-400">{HR_MIN}–{HR_MAX}</span>;
  } else if (shownKind === 'difficulty') {
    companionContent = (
      <div className="flex items-center justify-center gap-1.5">
        {DIFFICULTY_LEVELS.map(lvl => (
          <button
            key={lvl.value}
            onClick={() => onUpdateField('companionValue', lvl.value)}
            aria-label={`Dificultad ${lvl.value}`}
            className={`w-3.5 h-3.5 rounded-full border transition ${
              set?.companionValue === lvl.value ? lvl.className : 'bg-transparent border-slate-600'
            }`}
          />
        ))}
      </div>
    );
  } else if (shownKind === 'hr') {
    if (hrEditing) {
      companionContent = (
        <input
          type="number"
          inputMode="numeric"
          autoFocus
          value={hrDraft}
          onChange={(e) => setHrDraft(e.target.value)}
          onBlur={commitHr}
          onKeyDown={(e) => { if (e.key === 'Enter') commitHr(); }}
          className="w-full h-full bg-transparent text-center text-xs font-bold text-slate-100 outline-none"
        />
      );
    } else {
      companionContent = hasRealValue(set?.companionValue)
        ? <span className={isDone ? 'text-slate-500' : 'text-slate-100'}>{parseInt(set.companionValue, 10)} bpm</span>
        : <span className="text-slate-700 font-normal">—</span>;
    }
  }

  return (
    <div
      className={`relative grid items-center gap-1 px-2 border-b border-slate-900/80 last:border-0 ${isDone ? 'bg-emerald-950/20' : ''}`}
      style={{ gridTemplateColumns: '36px 52px 1fr 1fr 52px 28px 32px', height: '56px' }}
    >
      {/* Check */}
      <button
        onClick={hold.completeTap}
        className="flex items-center justify-center w-9 h-full rounded-lg active:scale-90 transition-transform"
        aria-label={isDone ? 'Desmarcar' : 'Completar'}
      >
        {isDone
          ? <CheckCircle2 size={24} className="text-emerald-400 stroke-2" />
          : (hasRealValue(set?.seconds))
            ? <Circle size={24} className="text-slate-400 stroke-2 fill-slate-800" />
            : <Circle size={24} className="text-slate-600 stroke-2" />
        }
      </button>

      {/* Tag / set number */}
      <button
        onClick={onCycleType}
        className="flex items-center justify-center h-full rounded-lg active:scale-95 transition-colors"
        aria-label="Cambiar tipo de serie"
      >
        {tagLabel
          ? <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${tagStyle}`}>{tagLabel}</span>
          : <span className="text-[11px] text-slate-600 font-bold">{setIndex}</span>
        }
      </button>

      {/* Seconds display */}
      <button
        onClick={handleDisplayTap}
        className={`h-10 rounded-lg text-sm font-bold tabular-nums flex items-center justify-center transition-colors ${fieldBtnClass}`}
        aria-label={phase === 'pending' ? 'Confirmar tiempo' : 'Tiempo de la serie'}
      >
        {secondsContent}
      </button>

      {/* Companion — plain div, not <button>: the 'difficulty' branch renders its own
          nested <button> dots, and a <button> can't legally contain another <button>. */}
      <div
        onClick={shownKind === 'hr' && !hrEditing ? () => { setHrDraft(set?.companionValue || ''); setHrEditing(true); } : undefined}
        role={shownKind === 'hr' ? 'button' : undefined}
        tabIndex={shownKind === 'hr' ? 0 : undefined}
        className={`h-10 rounded-lg text-xs font-bold tabular-nums flex items-center justify-center transition-colors ${fieldBtnClass}`}
        aria-label="Compañero (dificultad / FC)"
      >
        {companionContent}
      </div>

      {/* Timer control */}
      <button
        onClick={hold.controlTap}
        className="flex items-center justify-center h-10 rounded-lg bg-slate-900/60 border border-slate-800 hover:bg-slate-900 active:bg-slate-800 transition-colors"
        aria-label={controlAriaLabel}
      >
        {controlIcon}
      </button>

      {/* Note */}
      <button
        onClick={() => setShowNoteModal(true)}
        className={`flex items-center justify-center w-7 h-full rounded-lg active:scale-90 transition-colors ${hasNote ? 'text-amber-400' : 'text-slate-600 hover:text-slate-400'}`}
        aria-label="Nota de la serie"
      >
        <StickyNote size={13} />
      </button>

      {/* Delete */}
      <button
        onClick={onDelete}
        className="flex items-center justify-center w-8 h-full text-slate-600 hover:text-red-400 active:scale-90 transition-colors"
        aria-label="Borrar serie"
      >
        <XIcon size={15} />
      </button>

      {overlayOpen && (phase === 'countdown' || phase === 'running') && (
        <TimedHoldOverlay
          exerciseName={exerciseName}
          setIndex={setIndex}
          phase={phase}
          countdownLeft={getCountdownLeft()}
          elapsedSeconds={getRunningSeconds()}
          targetSeconds={hold.targetSecs}
          targetSource={hold.source}
          adjust={adjust}
          adjustStep={hold.adjustStep}
          targetLabel={hold.targetLabel}
          onAdjust={hold.adjustTarget}
          mode={hold.holdMode}
          showToggle={!hold.isMax}
          onModeChange={(m) => onTimedModeChange?.(m)}
          onStop={hold.controlTap}
          onMinimize={() => { markHoldMinimized(exerciseId, hold.startedAt()); setOverlayOpen(false); }}
        />
      )}

      {showNoteModal && (
        <NoteModal
          open={showNoteModal}
          onClose={() => setShowNoteModal(false)}
          initialText={set?.notes || ''}
          title={`Nota — Serie ${setIndex}`}
          onSave={(text) => onSaveNote?.(text)}
        />
      )}

      {hold.padOpen && (
        <SecondsNumPad
          open={hold.padOpen}
          onClose={hold.closePad}
          initialValue={set?.seconds}
          setIndex={setIndex}
          onSave={(val) => onUpdateField('seconds', val)}
        />
      )}
    </div>
  );
};
