import { useState } from 'react';
import { TABLE_RPES, openingRpe, forceRow } from './forceTable';

const num = (n) => String(n).replace('.', ',');

// 1RM de referencia del historial y las cargas para 5 repeticiones. Informa y nada más: sin comparar con la serie ni opinar.
// Tocar una carga la entrega a `onPick`; el RPE elegido parte del de la serie si es 7, 8 o 9 (si no, @8).
export function ForcePanel({ oneRM, reps, rpe, equipment, onPick }) {
  const [chosen, setChosen] = useState(() => openingRpe(rpe));
  return (
    <div data-testid="force-panel" className="mt-2 rounded-2xl bg-ic-bg px-3 py-2">
      <div className="h-12 flex items-center justify-between gap-2">
        <span className="flex items-baseline gap-2">
          <span className="text-[13px] text-ic-muted">1RM</span>
          <span data-testid="one-rm" className="font-cond font-extrabold text-[40px] leading-none">{Math.round(oneRM)}</span>
        </span>
        <span className="flex">
          {TABLE_RPES.map((r) => (
            <button key={r} type="button" onClick={() => setChosen(r)} aria-pressed={r === chosen} className="h-11 w-12 flex items-center justify-center">
              <span className={`h-[30px] w-11 flex items-center justify-center rounded-full border-[1.5px] text-xs font-semibold ${r === chosen ? 'bg-ic-text text-ic-bg border-ic-text' : 'text-ic-muted border-ic-line'}`}>@{r}</span>
            </button>
          ))}
        </span>
      </div>
      <div className="mt-1 grid grid-cols-5 gap-1.5">
        {forceRow({ oneRM, reps, rpe: chosen, equipment }).map(({ reps: n, weight }) => {
          const usable = weight > 0 && weight <= 999;
          return (
            <button key={n} type="button" disabled={!usable} onClick={() => onPick(String(weight))} data-reps={n} className="h-14 min-w-0 rounded-xl bg-ic-surface flex flex-col items-center justify-center">
              <span className="text-[11px] text-ic-muted">{n === 1 ? '1 rep' : n}</span>
              <span className="font-cond font-extrabold text-[22px] leading-none">{usable ? num(weight) : '—'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
