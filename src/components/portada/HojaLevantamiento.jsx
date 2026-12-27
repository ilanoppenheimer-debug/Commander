import { useLayoutEffect, useRef, useState } from 'react';
import { X, ChevronRight } from 'lucide-react';
import { Sheet } from '../session-new/Sheet';
import { BarraCargada } from './BarraCargada';
import { EscaleraTiempo } from './Escaleras';
import { recordsDe, estimadoA, repsDelMaximo, REPS_HOJA } from '../../utils/marcas';
import { coma, fechaLarga } from '../../utils/portada';
import { plural } from '../../utils/plural';

// Las reps en una fila que se desliza. Todos los botones miden 44 px, elegido incluido, para que ninguno se mueva bajo el dedo.
function SelectorReps({ reps, conSeries, onElegir }) {
  const fila = useRef(null);
  useLayoutEffect(() => { // el elegido, siempre a la vista
    const caja = fila.current;
    const boton = caja?.children[reps - 1];
    if (!boton) return;
    const x = boton.offsetLeft - caja.offsetLeft;
    if (x < caja.scrollLeft || x + boton.offsetWidth > caja.scrollLeft + caja.clientWidth) caja.scrollLeft = x - (caja.clientWidth - boton.offsetWidth) / 2;
  }, [reps]);
  return (
    <div ref={fila} role="group" aria-label="Repeticiones" className="mt-1 flex gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
      {REPS_HOJA.map((n) => {
        const elegido = n === reps;
        const hay = conSeries.has(n);
        return (
          <button key={n} type="button" aria-pressed={elegido} aria-label={`${plural(n, 'rep', 'reps')}${hay ? '' : ', sin series'}`} onClick={() => onElegir(n)}
            className={`h-11 w-11 shrink-0 rounded-xl border flex flex-col items-center justify-center font-cond font-extrabold leading-none ${elegido ? 'border-ic-text bg-ic-text text-ic-bg' : hay ? 'border-ic-bg bg-ic-bg text-ic-text' : 'border-ic-line text-ic-faint'}`}>
            <span className={elegido ? 'text-lg' : 'text-xl'}>{n}</span>
            {elegido && <span className="text-[11px] uppercase">{n === 1 ? 'rep' : 'reps'}</span>}
          </button>
        );
      })}
    </div>
  );
}

// Hoja de un levantamiento: el mayor peso a las reps exactas que se elijan; sin series de esas reps, el estimado actual.
// Abre en las reps de la serie que da el máximo de la portada.
export function HojaLevantamiento({ levantamiento, barra, stock, onClose, onOpenSession, onProgreso }) {
  const [reps, setReps] = useState(() => repsDelMaximo(levantamiento));
  const porReps = new Map(REPS_HOJA.map((n) => [n, recordsDe(levantamiento, n)]));
  const records = porReps.get(reps);
  const mejor = records.at(-1) ?? null;
  const estimado = mejor ? null : estimadoA(levantamiento, reps);
  const nombre = levantamiento.name;
  const sinSeries = `Sin series de ${plural(reps, 'rep', 'reps')}`;
  return (
    <Sheet onClose={onClose} label={nombre}>
      <div className="flex items-center justify-between">
        <h2 className="min-w-0 truncate font-cond font-extrabold text-[32px] leading-none uppercase">{nombre}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 shrink-0 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <SelectorReps reps={reps} conSeries={new Set(REPS_HOJA.filter((n) => porReps.get(n).length))} onElegir={setReps} />
      <p className="sr-only" role="status">{mejor ? `${coma(mejor.peso)} kg` : estimado != null ? `Estimado actual: ${coma(estimado)} kg. ${sinSeries}` : sinSeries}</p>
      <div className="mt-3"><BarraCargada peso={mejor?.peso ?? estimado} estimado={estimado != null} barra={barra} stock={stock} fondo="bg-ic-surface" /></div>
      {/* Alto fijo: escalera y fila, o el aviso, ocupan lo mismo. */}
      <div data-testid="detalle-reps" className="flex flex-col h-[calc(min(170px,26vh)+68px)]">
        {mejor ? (
          <>
            <EscaleraTiempo records={records} />
            <ul className="sr-only" aria-label="Récords">
              {records.map((r) => <li key={r.t}>{`${coma(r.peso)} kg, ${fechaLarga(r.t)}`}</li>)}
            </ul>
            <button type="button" onClick={() => onOpenSession(mejor.sesion)} data-testid="serie-record" className="mt-2 w-full min-h-[56px] flex items-center gap-3 rounded-2xl bg-ic-bg px-4 text-left">
              <span className={`font-cond font-extrabold text-[26px] ${mejor.ultima ? 'text-volt' : ''}`}>{`${coma(mejor.peso)} × ${mejor.hechas}`}</span>
              <span className="flex-1 text-sm text-ic-muted">{fechaLarga(mejor.t)}</span>
              <ChevronRight size={18} className="text-ic-faint" />
            </button>
          </>
        ) : (
          <div className="pt-6 text-center">
            {estimado != null && <p className="mb-1 text-[11px] font-semibold tracking-[1.4px] text-ic-muted">ESTIMADO ACTUAL</p>}
            <p className="text-sm text-ic-muted">{sinSeries}</p>
          </div>
        )}
      </div>
      {levantamiento.peso != null && (
        <button type="button" onClick={() => onProgreso(levantamiento)} className="mt-1 w-full min-h-[44px] flex items-center text-left text-[15px] font-semibold text-ic-muted">
          <span className="flex-1">Ver progreso</span><ChevronRight size={18} className="text-ic-faint" />
        </button>
      )}
    </Sheet>
  );
}
