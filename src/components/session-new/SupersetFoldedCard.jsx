import { Link as LinkIcon } from 'lucide-react';
import { ExerciseCompactRow } from './ExerciseCompactRow';
import { timedHoldOfExercise } from '../../utils/timedSetTimerStorage';

const groupName = (n) => (n === 2 ? 'DUETO' : n === 3 ? 'TRÍO' : 'SUPERSET');

// Superset plegado (correcciones de la zona 1, punto 1): UNA tarjeta por grupo — encabezado «DUETO / TRÍO» con la cadena en gris (sin volt: volt es solo acción),
// los miembros como filas dentro, separadas por una línea fina. Tocar una fila abre ese miembro (y con él la tarjeta del grupo); el aviso del bloqueo y el hold de cada
// miembro se ven en su fila, como en las filas sueltas.
export function SupersetFoldedCard({ members, onOpen, lockedNote }) {
  return (
    <section data-testid="superset-folded" aria-label={`${groupName(members.length)} · superset`} className="rounded-2xl bg-ic-surface px-3.5 pt-3 pb-1">
      <div className="flex items-center justify-between text-xs font-bold tracking-[0.14em] text-ic-muted">
        <span>{groupName(members.length)}</span>
        <LinkIcon size={18} aria-hidden="true" className="text-ic-faint" />
      </div>
      <div className="mt-1">
        {members.map((m, i) => (
          <div key={m.id} className={i > 0 ? 'border-t border-ic-line' : ''}>
            <ExerciseCompactRow exercise={m} inGroup onOpen={() => onOpen(m)} hold={timedHoldOfExercise(m.id)} note={lockedNote === m.id ? 'Tiempo en curso' : null} />
          </div>
        ))}
      </div>
    </section>
  );
}
