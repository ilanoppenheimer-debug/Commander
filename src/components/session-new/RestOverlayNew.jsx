import { BellRing } from 'lucide-react';
import { useRestTimerContext } from '../../context/RestTimerContext';
import { Sheet } from './Sheet';
import { clock } from './format';
import { useAtras, atrasManda } from '../../utils/atras';

const formatLate = (ms) => {
  const s = Math.floor(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};

// Descanso del «Diseño nuevo» fuera de la tarjeta: la HOJA (se abre desde la fila del ejercicio o desde el ícono de la barra) y la ALERTA de fin a pantalla completa.
// Sin burbuja, sin pausa y sin atajos (la hoja es solo cuenta atrás: −15/+15 y Terminar). La alerta se comporta igual que la de la vista actual (mismo texto, apagar con
// APAGAR o tocándola, «terminó hace…»), con los tokens nuevos (volt en vez de ámbar). La lógica es la de useRestTimer (una sola instancia, en el proveedor).
export function RestOverlayNew() {
  const t = useRestTimerContext();
  useAtras(() => t.dismissAlert(), { capa: 120, activo: !!(t?.hasActiveSession && t.alertInfo) });
  if (!t || !t.hasActiveSession) return null;
  const { alertInfo, dismissAlert, running, sheetOpen, closeSheet, displaySecs, totalSecs, sourceName, handleAdjust, resetTimer } = t;
  const lateMs = alertInfo ? Date.now() - alertInfo.at : 0;
  return (
    <>
      {alertInfo && (
        <div role="alertdialog" aria-label="Descanso terminado" onClick={dismissAlert} className="fixed inset-0 z-[120] flex flex-col bg-volt text-on-volt">
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-3">
            <BellRing size={64} strokeWidth={2.2} className="animate-pulse" />
            <div className="font-cond font-extrabold text-5xl leading-tight tracking-tight">DESCANSO<br />TERMINADO</div>
            {alertInfo.name && <div className="text-xl font-bold">de {alertInfo.name}</div>}
            {lateMs > 5000 && <div className="text-sm font-bold opacity-80">terminó hace {formatLate(lateMs)}</div>}
            {alertInfo.next && (
              <>
                <div className="mt-2 text-lg font-bold">Sigue</div>
                <div className="font-cond font-extrabold text-3xl">{alertInfo.next}</div>
              </>
            )}
          </div>
          <div className="px-4 pb-8">
            <div className="text-center text-xs font-bold opacity-70 mb-3">Toca para apagar</div>
            <button onClick={(e) => { e.stopPropagation(); dismissAlert(); }} className="h-20 w-full rounded-[28px] bg-ic-bg text-volt font-cond font-extrabold text-3xl tracking-[0.08em] active:scale-[0.98] transition">
              APAGAR
            </button>
          </div>
        </div>
      )}
      {sheetOpen && running && (
        <Sheet onClose={closeSheet} label="Descanso">
          <div className="flex items-center justify-between">
            <span className="text-[15px] text-ic-muted">Descanso{sourceName ? ` · ${sourceName}` : ''}</span>
            <button type="button" onClick={closeSheet} aria-label="Cerrar" className="h-11 w-11 -mr-2 flex items-center justify-center text-ic-muted text-2xl leading-none">✕</button>
          </div>
          <div className={`mt-2 text-center font-cond font-extrabold text-[120px] leading-none tabular-nums ${displaySecs <= 10 ? 'text-int-red' : 'text-volt'}`} aria-label={`Quedan ${clock(displaySecs)}`}>{clock(displaySecs)}</div>
          <div className="mt-4 h-2 rounded-full bg-ic-line overflow-hidden" role="progressbar" aria-label="Descanso" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((displaySecs / totalSecs) * 100)}>
            <div className="h-full bg-volt rounded-full" style={{ width: `${Math.min(100, (displaySecs / totalSecs) * 100)}%` }} />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => handleAdjust(-15)} aria-label="Restar 15 segundos" className="h-16 rounded-2xl bg-ic-bg text-ic-text font-cond font-extrabold text-3xl">−15</button>
            <button type="button" onClick={() => handleAdjust(15)} aria-label="Sumar 15 segundos" className="h-16 rounded-2xl bg-ic-bg text-ic-text font-cond font-extrabold text-3xl">+15</button>
          </div>
          <button type="button" onClick={() => { resetTimer(); closeSheet(); }} className="mt-3 h-16 w-full rounded-[32px] bg-ic-text text-ic-bg font-cond font-extrabold text-2xl tracking-[0.08em]">TERMINAR DESCANSO</button>
        </Sheet>
      )}
    </>
  );
}
