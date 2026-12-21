import { useRestTimerContext } from '../../context/RestTimerContext';
import { clock } from './format';

// Fila del descanso bajo HECHA (tarjeta abierta, también la de superset): «Descanso · 1:42» + una barra fina que se vacía. Solo mientras corre el descanso;
// tocarla abre la hoja. Sin «Sigue: …» (eso lo dice HECHA · SIGUE). Lee la instancia única de useRestTimer (contexto); sin proveedor no se dibuja.
export function RestRow() {
  const t = useRestTimerContext();
  if (!t || !t.running) return null;
  const frac = Math.min(1, Math.max(0, t.displaySecs / t.totalSecs));
  return (
    <button type="button" onClick={t.openSheet} aria-label={`Descanso ${clock(t.displaySecs)}`} className="mt-2.5 w-full rounded-2xl bg-ic-bg px-4 pt-2.5 pb-3 text-left">
      <span className="flex items-baseline justify-between">
        <span className="text-[13px] text-ic-muted">Descanso</span>
        <span className="font-cond font-extrabold text-[28px] leading-none text-volt tabular-nums">{clock(t.displaySecs)}</span>
      </span>
      <span className="mt-2 block h-1 rounded-full bg-ic-line overflow-hidden" aria-hidden="true">
        <span data-rest-bar className="block h-full bg-volt rounded-full" style={{ width: `${frac * 100}%` }} />
      </span>
    </button>
  );
}
