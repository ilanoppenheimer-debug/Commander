import { X } from 'lucide-react';
import { Sheet } from '../session-new/Sheet';
import { Rpe } from './Rpe';
import { textoMarca, textoAntes, fechaLarga } from '../../utils/portada';

export function HojaMarcas({ marcas, onClose, onOpenSession }) {
  return (
    <Sheet onClose={onClose} label="Marcas">
      <div className="flex items-center justify-between">
        <h2 className="font-cond font-extrabold text-[32px] leading-none uppercase">Marcas</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <ul>
        {marcas.map((m) => (
          <li key={`${m.key}|${m.t}|${m.sesion.historyId ?? m.sesion._id}`} className="border-b border-ic-line last:border-0">
            <button type="button" onClick={() => onOpenSession(m.sesion)} data-testid="marca" className="w-full min-h-[60px] flex items-center gap-3 text-left">
              <span className="flex-1 min-w-0">
                <span className="block truncate text-[14.5px]">{m.label}</span>
                <span className="block text-[12.5px] text-ic-muted">{`${fechaLarga(m.t)} · `}<span className="inline-block">{textoAntes(m)}</span></span>
              </span>
              <span className={`shrink-0 whitespace-nowrap font-cond font-extrabold text-[26px] ${m.nueva ? 'text-volt' : ''}`}>{textoMarca(m)}<Rpe rpe={m.rpe} /></span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
