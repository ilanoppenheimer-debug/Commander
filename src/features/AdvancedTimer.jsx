import React, { useState, useEffect, useRef } from 'react';
import { Timer, Pause, Play, RotateCcw, X, BellRing, Square } from 'lucide-react';
import { useNewDesign } from '../hooks/useNewDesign';
import { formatTime } from '../hooks/useRestTimer';
import { RestTimerProvider, useRestTimerContext } from '../context/RestTimerContext';
import { RestOverlayNew } from '../components/session-new/RestOverlayNew';
import { useAtras } from '../utils/atras';

const CORNER_KEY = 'timerCorner';
const MARGIN = 16;
const TIMER_SIZE = 56;
const BOTTOM_NAV_HEIGHT = 80;
const formatLate = (ms) => {
  const s = Math.floor(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};

function getCornerPos(corner, navHeight = BOTTOM_NAV_HEIGHT) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  switch (corner) {
    case 'tl': return { x: MARGIN, y: MARGIN + 60 };
    case 'tr': return { x: w - TIMER_SIZE - MARGIN, y: MARGIN + 60 };
    case 'bl': return { x: MARGIN, y: h - TIMER_SIZE - navHeight - MARGIN };
    case 'br': default:
      return { x: w - TIMER_SIZE - MARGIN, y: h - TIMER_SIZE - navHeight - MARGIN };
  }
}


function snapToCorner(x, y) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isRight = x + TIMER_SIZE / 2 > w / 2;
  const isBottom = y + TIMER_SIZE / 2 > h / 2;
  if (!isRight && !isBottom) return 'tl';
  if (isRight && !isBottom) return 'tr';
  if (!isRight && isBottom) return 'bl';
  return 'br';
}

// La burbuja del descanso y su hoja: la VISTA de useRestTimer (el temporizador vive en el hook; aquí solo la burbuja arrastrable, su hoja y la alerta de fin).
const RestBubble = () => {
  const t = useRestTimerContext();
  const navHeight = BOTTOM_NAV_HEIGHT;

  const [isExpanded,         setIsExpanded]         = useState(false);
  const [keypadOpen,         setKeypadOpen]         = useState(false);
  const [corner, setCorner] = useState('br');
  // La hoja se abre sola al empezar un descanso por el evento de una serie y se cierra a los 3 s.
  const autoCloseTimer = useRef(null);
  useEffect(() => () => clearTimeout(autoCloseTimer.current), []);
  // La burbuja se registra en el contexto: el hook (que vive en el proveedor) le avisa para abrir / cerrar su hoja.
  t.view.current = {
    onPresetStart: () => setIsExpanded(false),
    onEventStart: () => { setIsExpanded(true); clearTimeout(autoCloseTimer.current); autoCloseTimer.current = setTimeout(() => setIsExpanded(false), 3000); },
    onEventCancel: () => { clearTimeout(autoCloseTimer.current); setIsExpanded(false); },
  };
  useEffect(() => () => { t.view.current = {}; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { mode, isActive, alertInfo, sourceName, displaySecs, alertRed, showEndNow, restInProgress, hasActiveSession } = t;
  const { handleToggleActive, handleAdjust, setTimerPreset, resetTimer, dismissAlert, stopAlarmLoop } = t;

  // Draggable button ref
  const timerRef     = useRef(null);
  const draggingRef  = useRef(false);
  const startPosRef  = useRef({ x: null, y: null });
  const posRef       = useRef({ x: 0, y: 0 });

  // ── Corner positioning / drag ──────────────────────────────────────────────

  const applyPos = (x, y, animated = false) => {
    if (!timerRef.current) return;
    timerRef.current.style.transition = animated ? 'transform 0.2s ease-out' : 'none';
    timerRef.current.style.transform = `translate(${x}px, ${y}px)`;
    posRef.current = { x, y };
  };

  useEffect(() => {
    const place = () => {
      const savedCorner = localStorage.getItem(CORNER_KEY) || 'br';
      setCorner(savedCorner);
      const pos = getCornerPos(savedCorner, navHeight);
      applyPos(pos.x, pos.y, false);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);

  useEffect(() => {
    const show = () => setKeypadOpen(true);
    const hide = () => setKeypadOpen(false);
    window.addEventListener('iron-cmdr:keypad-opened', show);
    window.addEventListener('iron-cmdr:keypad-closed', hide);
    return () => {
      window.removeEventListener('iron-cmdr:keypad-opened', show);
      window.removeEventListener('iron-cmdr:keypad-closed', hide);
    };
  }, []);

  const handlePointerDown = (e) => {
    draggingRef.current = false;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    startPosRef.current = { x: cx - posRef.current.x, y: cy - posRef.current.y };
    if (timerRef.current) timerRef.current.style.transition = 'none';
  };

  const handlePointerMove = (e) => {
    if (startPosRef.current.x === null) return;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    let nx = cx - startPosRef.current.x;
    let ny = cy - startPosRef.current.y;
    if (Math.abs(nx - posRef.current.x) > 5 || Math.abs(ny - posRef.current.y) > 5) {
      draggingRef.current = true;
    }
    nx = Math.max(MARGIN, Math.min(nx, window.innerWidth - TIMER_SIZE - MARGIN));
    ny = Math.max(MARGIN, Math.min(ny, window.innerHeight - TIMER_SIZE - MARGIN));
    applyPos(nx, ny, false);
  };

  const handlePointerUp = () => {
    if (draggingRef.current) {
      const corner = snapToCorner(posRef.current.x, posRef.current.y);
      const pos = getCornerPos(corner, navHeight);
      applyPos(pos.x, pos.y, true);
      localStorage.setItem(CORNER_KEY, corner);
      setCorner(corner);
    }
    startPosRef.current = { x: null, y: null };
  };

  const handleClick = () => {
    stopAlarmLoop();
    if (!draggingRef.current) setIsExpanded(v => !v);
    draggingRef.current = false;
  };


  // «Atrás»: apaga la alerta de fin de descanso; si no, cierra la hoja del temporizador.
  useAtras(() => dismissAlert(), { capa: 120, activo: !!(hasActiveSession && alertInfo) });
  useAtras(() => setIsExpanded(false), { capa: 99, activo: !!(hasActiveSession && isExpanded) });

  // No active session -> the rest timer has nothing to time. Hooks above still ran
  // (Rules of Hooks), only the render is skipped.
  if (!hasActiveSession) return null;

  const lateMs = alertInfo ? Date.now() - alertInfo.at : 0;

  return (
    <>
      {alertInfo && (
        <div
          role="alertdialog"
          aria-label="Descanso terminado"
          onClick={dismissAlert}
          className="fixed inset-0 z-[120] flex flex-col bg-amber-500 text-black"
        >
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-3">
            <BellRing size={64} strokeWidth={2.2} className="animate-pulse" />
            <div className="text-4xl font-black leading-tight tracking-tight">DESCANSO<br />TERMINADO</div>
            {alertInfo.name && <div className="text-xl font-bold">de {alertInfo.name}</div>}
            {lateMs > 5000 && <div className="text-sm font-bold opacity-80">terminó hace {formatLate(lateMs)}</div>}
            {alertInfo.next && (
              <>
                <div className="mt-2 text-lg font-bold">Sigue</div>
                <div className="text-2xl font-black">{alertInfo.next}</div>
              </>
            )}
          </div>
          <div className="px-4 pb-8">
            <div className="text-center text-xs font-bold opacity-70 mb-3">Toca para apagar</div>
            <button
              onClick={(e) => { e.stopPropagation(); dismissAlert(); }}
              className="h-20 w-full rounded-2xl bg-black text-amber-400 text-2xl font-black shadow-xl active:scale-[0.98] transition"
            >
              APAGAR
            </button>
          </div>
        </div>
      )}
      {isExpanded && (
        <div
          className="fixed inset-0 z-[99] bg-black/60 backdrop-blur-sm flex items-end justify-center p-4 animate-fade-in"
          onClick={() => setIsExpanded(false)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-4 shadow-2xl mb-20 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-700">
              <span className="text-sm font-bold text-white uppercase tracking-wider">
                {mode === 'stopwatch' ? 'Cronómetro' : 'Temporizador'}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={t.switchMode}
                  className="text-xs bg-slate-800 px-3 py-1.5 rounded text-slate-300 hover:text-white border border-slate-700 transition"
                >
                  Cambiar
                </button>
                <button onClick={() => setIsExpanded(false)} className="p-1.5 text-slate-400 hover:text-white transition">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 my-4">
              <button
                onClick={() => handleAdjust(-15)}
                className="w-12 h-12 rounded-full bg-slate-800 border border-accent-500/30 text-accent-400 font-bold text-sm flex items-center justify-center hover:bg-slate-700 active:scale-95 transition"
                aria-label="Restar 15 segundos"
              >
                −15s
              </button>
              <div className={`text-6xl font-black font-mono tabular-nums ${alertRed ? 'text-red-500' : 'text-white'}`}>
                {formatTime(displaySecs)}
              </div>
              <button
                onClick={() => handleAdjust(15)}
                className="w-12 h-12 rounded-full bg-slate-800 border border-accent-500/30 text-accent-400 font-bold text-sm flex items-center justify-center hover:bg-slate-700 active:scale-95 transition"
                aria-label="Sumar 15 segundos"
              >
                +15s
              </button>
            </div>
            {sourceName && mode === 'timer' && (
              <div className="text-center text-base font-bold text-white -mt-2 mb-3 truncate">{sourceName}</div>
            )}

            <div className="flex justify-center gap-3 mb-4">
              <button
                onClick={handleToggleActive}
                className={`p-4 rounded-full transition ${isActive ? 'bg-accent-600/20 text-accent-500 border-2 border-accent-500/40' : 'bg-accent-600 text-black hover:bg-accent-500'}`}
                aria-label={isActive ? 'Pausar' : 'Iniciar'}
              >
                {isActive ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
              </button>
              {restInProgress ? (
                <button
                  onClick={() => { resetTimer(); setIsExpanded(false); }}
                  className="h-14 px-5 rounded-full bg-slate-800 text-slate-200 hover:text-white border border-slate-600 transition flex items-center gap-2 font-extrabold text-sm"
                  aria-label="Terminar descanso"
                >
                  <Square size={16} fill="currentColor" /> Terminar descanso
                </button>
              ) : (
                <button
                  onClick={resetTimer}
                  className="p-4 rounded-full bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition"
                  aria-label="Reiniciar"
                >
                  <RotateCcw size={24} />
                </button>
              )}
            </div>

            {mode === 'timer' && (
              <>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2 text-center">Atajos</div>
                <div className="grid grid-cols-3 gap-2">
                  {[30, 60, 90, 120, 180, 240].map(secs => (
                    <button
                      key={secs}
                      onClick={() => setTimerPreset(secs)}
                      className="px-2 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold text-slate-300 border border-slate-700 hover:border-accent-500 transition active:scale-95"
                    >
                      {Math.floor(secs / 60) > 0 ? `${Math.floor(secs / 60)}m${secs % 60 > 0 ? secs % 60 : ''}` : `${secs}s`}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div
        ref={timerRef}
        className={`fixed top-0 left-0 z-[98] transition-opacity duration-150 ${
          keypadOpen && !isExpanded
            ? 'opacity-0 pointer-events-none'
            : isActive ? 'opacity-100' : 'opacity-60'
        }`}
        style={{ touchAction: 'none' }}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        onClick={handleClick}
      >
        <div
          className={`w-14 h-14 rounded-full bg-slate-900 border-2 flex flex-col items-center justify-center shadow-xl cursor-grab active:cursor-grabbing select-none transition-shadow ${
            alertRed
              ? 'border-red-500 animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.6)]'
              : isActive
              ? 'border-accent-500 shadow-[0_0_15px_rgb(var(--accent-500)/0.3)]'
              : 'border-slate-600'
          }`}
        >
          <Timer
            size={16}
            className={alertRed ? 'text-red-500' : isActive ? 'text-accent-500' : 'text-slate-400'}
            style={{ pointerEvents: 'none' }}
          />
          <span
            className={`text-[10px] font-bold font-mono leading-tight mt-0.5 ${alertRed ? 'text-red-500' : 'text-white'}`}
            style={{ pointerEvents: 'none' }}
          >
            {formatTime(displaySecs)}
          </span>
        </div>
        {showEndNow && (
          // Next to the bubble, on the side facing the screen. It sits inside the draggable
          // container, so its pointer events stop here: no drag, no expand.
          <button
            type="button"
            data-testid="timer-end-now"
            aria-label="Terminar descanso"
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); resetTimer(); }}
            className={`absolute top-1/2 -translate-y-1/2 min-h-[44px] min-w-[88px] px-4 rounded-full bg-amber-500 text-black font-black text-[13px] shadow-lg active:scale-95 transition ${corner.endsWith('l') ? 'left-full ml-2' : 'right-full mr-2'}`}
          >
            Terminar
          </button>
        )}
        {sourceName && mode === 'timer' && (isActive || t.hasAccumulated) && (
          <div
            data-testid="timer-source"
            className={`absolute max-w-[180px] truncate whitespace-nowrap rounded bg-slate-900/90 border border-slate-700 px-2 py-0.5 text-xs font-bold text-white pointer-events-none ${
              corner.startsWith('b') ? 'bottom-full mb-1' : 'top-full mt-1'
            } ${corner.endsWith('l') ? 'left-0' : 'right-0'}`}
          >
            {sourceName}
          </div>
        )}
      </div>
    </>
  );
};


// Con el «Diseño nuevo» NO se dibuja la burbuja: el descanso es la fila del ejercicio, la hoja y el ícono de la barra (RestOverlayNew lleva también la alerta de
// fin, con los tokens nuevos). Apagado, la burbuja y su hoja de siempre. Sin proveedor (tests sueltos) se crea uno; en App lo pone el proveedor de arriba.
const Inner = () => (useNewDesign() ? <RestOverlayNew /> : <RestBubble />);
const AdvancedTimer = () => (useRestTimerContext() ? <Inner /> : <RestTimerProvider><Inner /></RestTimerProvider>);

export default AdvancedTimer;
