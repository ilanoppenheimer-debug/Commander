import { shownValue, typeBadge } from './format';
import { baseSize, useFitNumber } from './fitNumber';

// Serie actual en grande, en dos zonas: el dibujo de la carga (LoadDrawing) a la izquierda y, a la derecha y centrados, el número enorme con su línea (insignia · × reps · @rpe).
// Sin dibujo, la zona izquierda desaparece (`empty:hidden`) y el número queda centrado en la tarjeta. Tocar las cifras abre el teclado actual.
// Sin peso numérico (peso corporal, «PC+12,5»…) la cifra grande son las reps. Siempre en blanco (sugerida o escrita): HECHA registra ese valor.
// Serie vacía (sin peso, reps ni sugerido): raya tenue.
export function CurrentSet({ set, index, onEdit, drawing, added = false }) {
  const w = shownValue(set, 'weight'); const r = shownValue(set, 'reps'); const rpe = shownValue(set, 'rpe');
  const badge = typeBadge(set.type);
  const big = w ?? r;
  const text = !big ? '—' : added && w ? `+${w.text}` : big.text; // «+10»: lastre sobre el peso corporal (solo aquí; la lista y los textos siguen «PC+10»)
  const ref = useFitNumber(text);
  return (
    <div className="mt-2.5 flex items-center gap-2">
      <div data-testid="drawing-zone" className="w-[138px] h-[146px] shrink-0 flex items-center justify-center empty:hidden">{drawing}</div>
      <div className="flex-1 min-w-0 flex flex-col items-center">
        <button type="button" onClick={() => onEdit('weight')} aria-label={`Editar serie ${index}`} className="w-full overflow-hidden text-center">
          <span ref={ref} data-testid="big-number" style={{ fontSize: baseSize(text) }} className={`inline-block whitespace-nowrap font-cond font-extrabold leading-[0.9] ${big ? 'text-ic-text' : 'text-ic-faint'}`}>{text}</span>
        </button>
        <div className="flex items-center justify-center gap-1.5">
          {badge && <span className={`w-6 h-6 rounded-[5px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${badge.cls}`}>{badge.label}</span>}
          <button type="button" onClick={() => onEdit(w ? 'reps' : 'rpe')} aria-label={`Editar reps de la serie ${index}`} className="flex items-baseline gap-2 whitespace-nowrap font-cond font-extrabold text-[38px] leading-none">
            {w && <span>× {r ? r.text : '—'}</span>}
            {!w && r && <span>reps</span>}
            {rpe && <span className="text-ic-muted text-[27px]">@{rpe.text}</span>}
          </button>
        </div>
      </div>
    </div>
  );
}
