import { ChevronUp, ChevronDown } from 'lucide-react';
import { Sheet } from './Sheet';

// Ordenar: cada ejercicio con subir/bajar (moveExercise tal como existe hoy; el superset como unidad es de la Fase 4).
export function OrderSheet({ exercises, onMove, onClose }) {
  return (
    <Sheet title="Ordenar" onClose={onClose} label="Ordenar ejercicios">
      {exercises.map((e, i) => (e ? (
        <div key={e.id || i} className="min-h-[52px] flex items-center gap-2 border-b border-ic-line">
          <span className="flex-1 font-cond font-extrabold text-xl uppercase truncate">{e.name}</span>
          <button type="button" onClick={() => onMove(i, -1)} disabled={i === 0} aria-label={`Subir ${e.name}`} className="h-11 w-11 flex items-center justify-center text-ic-muted disabled:opacity-30"><ChevronUp size={22} /></button>
          <button type="button" onClick={() => onMove(i, 1)} disabled={i === exercises.length - 1} aria-label={`Bajar ${e.name}`} className="h-11 w-11 flex items-center justify-center text-ic-muted disabled:opacity-30"><ChevronDown size={22} /></button>
        </div>
      ) : null))}
    </Sheet>
  );
}
