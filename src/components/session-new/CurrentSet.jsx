import { shownValue, typeBadge } from './format';

// Serie actual en grande, con el dibujo de la carga a la izquierda (LoadDrawing): peso enorme + × reps @rpe + insignia del tipo. Tocar las cifras abre el teclado actual.
// Sin peso numérico (peso corporal, «PC+12,5»…) la cifra grande son las reps. Siempre en blanco (sugerida o escrita): HECHA registra ese valor.
// Serie vacía (sin peso, reps ni sugerido): raya tenue.
export function CurrentSet({ set, index, onEdit, drawing }) {
  const w = shownValue(set, 'weight'); const r = shownValue(set, 'reps'); const rpe = shownValue(set, 'rpe');
  const badge = typeBadge(set.type);
  const big = w ?? r;
  return (
    <div className="mt-2.5 flex items-center gap-4">
     {drawing}
     <div className="flex flex-col items-start min-w-0">
      {badge && <span className={`w-6 h-6 rounded-[5px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${badge.cls}`}>{badge.label}</span>}
      <button type="button" onClick={() => onEdit('weight')} aria-label={`Editar serie ${index}`} className="text-left">
        <span className={`block font-cond font-extrabold text-[80px] leading-[0.9] ${big ? 'text-ic-text' : 'text-ic-faint'}`}>{big ? big.text : '—'}</span>
      </button>
      <button type="button" onClick={() => onEdit(w ? 'reps' : 'rpe')} aria-label={`Editar reps de la serie ${index}`} className="text-left font-cond font-extrabold text-[30px] leading-none">
        {w && <span>× {r ? r.text : '—'}</span>}
        {!w && r && <span className="text-ic-muted text-[22px]">reps</span>}
        {rpe && <span className="ml-2 text-ic-muted font-semibold text-[22px]">@{rpe.text}</span>}
      </button>
     </div>
    </div>
  );
}

