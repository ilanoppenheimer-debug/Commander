import { useState } from 'react';
import { X, ChevronRight } from 'lucide-react';
import { Sheet } from '../session-new/Sheet';
import { BarraCargada } from './BarraCargada';
import { EscaleraTiempo } from './Escaleras';
import { recordsDe, REPS_HOJA } from '../../utils/marcas';
import { coma, fechaLarga } from '../../utils/portada';
import { plural } from '../../utils/plural';

// Hoja de un levantamiento: se elige a cuántas reps mirar. Abre siempre en 1, que es lo que muestra la portada.
export function HojaLevantamiento({ levantamiento, barra, stock, onClose, onOpenSession, onProgreso }) {
  const [reps, setReps] = useState(1);
  const records = recordsDe(levantamiento, reps);
  const mejor = records.at(-1) ?? null;
  const nombre = levantamiento.name;
  return (
    <Sheet onClose={onClose} label={nombre}>
      <div className="flex items-center justify-between">
        <h2 className="min-w-0 truncate font-cond font-extrabold text-[32px] leading-none uppercase">{nombre}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 shrink-0 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <div role="group" aria-label="Repeticiones" className="mt-1 flex gap-1.5">
        {REPS_HOJA.map((n) => (
          <button key={n} type="button" aria-pressed={n === reps} aria-label={plural(n, 'rep', 'reps')} onClick={() => setReps(n)} className={`h-11 min-w-0 rounded-xl font-cond font-extrabold text-xl uppercase ${n === reps ? 'flex-[1.9] bg-ic-text text-ic-bg' : 'flex-1 bg-ic-bg text-ic-muted'}`}>
            {n === reps ? plural(n, 'rep', 'reps') : n}
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">{mejor ? `${coma(mejor.peso)} kg` : 'Sin datos'}</p>
      <div className="mt-3"><BarraCargada peso={mejor?.peso} barra={barra} stock={stock} fondo="bg-ic-surface" /></div>
      {mejor && (
        <>
          <EscaleraTiempo records={records} />
          <ul className="sr-only" aria-label="Récords">
            {records.map((r) => <li key={r.t}>{`${coma(r.peso)} kg, ${fechaLarga(r.t)}`}</li>)}
          </ul>
          <button type="button" onClick={() => onOpenSession(mejor.sesion)} data-testid="serie-record" className="mt-2 w-full min-h-[56px] flex items-center gap-3 rounded-2xl bg-ic-bg px-4 text-left">
            <span className={`font-cond font-extrabold text-[26px] ${mejor.ultima ? 'text-volt' : ''}`}>{`${coma(mejor.peso)} × ${coma(mejor.hechas)}`}</span>
            <span className="flex-1 text-sm text-ic-muted">{fechaLarga(mejor.t)}</span>
            <ChevronRight size={18} className="text-ic-faint" />
          </button>
        </>
      )}
      {levantamiento.peso != null && (
        <button type="button" onClick={() => onProgreso(levantamiento)} className="mt-1 w-full min-h-[44px] flex items-center text-left text-[15px] font-semibold text-ic-muted">
          <span className="flex-1">Ver progreso</span><ChevronRight size={18} className="text-ic-faint" />
        </button>
      )}
    </Sheet>
  );
}
