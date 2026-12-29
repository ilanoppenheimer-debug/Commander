import { useState } from 'react';
import { X } from 'lucide-react';
import { Sheet } from '../session-new/Sheet';
import { Principal } from '../ajustes/piezas';
import { useActualizarPlantilla } from './useActualizarPlantilla';
import { formatWeight, formatReps } from '../../utils/formatters';
import { plural } from '../../utils/plural';

const Linea = ({ titulo, children }) => (
  <li className="border-b border-ic-line py-2.5">
    <p className="font-cond font-extrabold text-xl uppercase leading-tight break-words">{titulo}</p>
    <p className="text-[15px] text-ic-muted">{children}</p>
  </li>
);
const Fuerte = ({ children }) => <span className="font-semibold text-ic-text">{children}</span>;

function Cambio({ c, barUnit }) {
  const serie = (s) => `${formatWeight(s.weight, barUnit)} × ${formatReps(s.reps)}`;
  if (c.type === 'add_exercise') return <Linea titulo={c.exercise.name}><Fuerte>Nuevo</Fuerte> · {plural(c.sets.length, 'serie')}</Linea>;
  if (c.type === 'replace_exercise') return <Linea titulo={`${c.from} → ${c.to}`}>{plural(c.sets.length, 'serie')} de esta sesión, sin el plan del original</Linea>;
  if (c.type === 'add_set') return <Linea titulo={c.exerciseName}><Fuerte>Serie nueva</Fuerte> · {serie(c.set)}</Linea>;
  return <Linea titulo={`${c.exerciseName} · Serie ${c.setIndex + 1}`}>{serie(c.before)} → <Fuerte>{serie(c.after)}</Fuerte></Linea>;
}

// «Actualizar plantilla» en «Diseño nuevo». Mientras guarda no se cierra; si falla, lo dice.
export function UpdateRoutineSheet({ onClose, routine, session, onUpdated, barUnit = 'kg' }) {
  const { changes, updating, aplicar, liberar } = useActualizarPlantilla({ open: true, onClose, routine, session, onUpdated });
  const [fallo, setFallo] = useState(false);
  const cerrar = () => { if (!updating) onClose(); };
  const confirmar = async () => {
    setFallo(false);
    try { if (!(await aplicar()).ok) setFallo(true); } catch { liberar(); setFallo(true); }
  };
  return (
    <Sheet label="Actualizar plantilla" onClose={cerrar} capa="z-[90]">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-ic-muted">Actualizar plantilla</p>
          <p className="truncate font-cond font-extrabold text-[28px] leading-tight uppercase">{routine?.name}</p>
        </div>
        <button type="button" onClick={cerrar} disabled={updating} aria-label="Cerrar" className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-ic-muted disabled:opacity-30"><X size={22} /></button>
      </div>
      {changes.length === 0 ? (
        <p className="py-8 text-center text-sm text-ic-muted">No hay cambios</p>
      ) : (
        <>
          <ul>{changes.map((c, i) => <Cambio key={i} c={c} barUnit={barUnit} />)}</ul>
          <p className="py-3 text-[13px] text-ic-muted">Lo que no hiciste en esta sesión se mantiene. Antes se guarda una copia.</p>
          {fallo && <p role="alert" className="pb-2 text-sm font-semibold text-[#F87171]">No se pudo actualizar la plantilla.</p>}
          <div className="sticky bottom-0 bg-ic-surface">
            <Principal onClick={confirmar} disabled={updating}>{updating ? 'APLICANDO…' : 'APLICAR'}</Principal>
          </div>
        </>
      )}
    </Sheet>
  );
}
