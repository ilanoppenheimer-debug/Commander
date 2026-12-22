import { useRestTimerContext } from '../../context/RestTimerContext';
import { clock } from './format';

// En los últimos 10 s el tiempo y la barra pasan a rojo (como el botón central de la barra).
// Fila del descanso bajo HECHA (tarjeta abierta, también la de superset): «Descanso · 1:42» + una barra fina que se vacía. Solo mientras corre el descanso;
// tocarla abre la hoja. Sin «Sigue: …» (eso lo dice HECHA · SIGUE). Lee la instancia única de useRestTimer (contexto); sin proveedor no se dibuja.
// `standalone`: fuera de una tarjeta (sobre FINALIZAR SESIÓN o al final de la lista), sobre el fondo de la pantalla: lleva su propia superficie.
export function RestRow({ standalone = false }) {
  const t = useRestTimerContext();
  if (!t || !t.running) return null;
  const frac = Math.min(1, Math.max(0, t.displaySecs / t.totalSecs));
  return (
    <button type="button" onClick={t.openSheet} aria-label={`Descanso ${clock(t.displaySecs)}`} className={`${standalone ? 'mt-3.5 bg-ic-surface' : 'mt-2.5 bg-ic-bg'} w-full rounded-2xl px-4 pt-2.5 pb-3 text-left`}>
      <span className="flex items-baseline justify-between">
        <span className="text-[13px] text-ic-muted">Descanso</span>
        <span className={`font-cond font-extrabold text-[28px] leading-none tabular-nums ${t.alertRed ? 'text-int-red' : 'text-volt'}`}>{clock(t.displaySecs)}</span>
      </span>
      <span className="mt-2 block h-1 rounded-full bg-ic-line overflow-hidden" aria-hidden="true">
        <span data-rest-bar className={`block h-full rounded-full ${t.alertRed ? 'bg-int-red' : 'bg-volt'}`} style={{ width: `${frac * 100}%` }} />
      </span>
    </button>
  );
}
