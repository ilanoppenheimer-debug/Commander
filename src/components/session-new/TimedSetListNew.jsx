import { useState } from 'react';
import { Heart } from 'lucide-react';
import { SetRowNew } from './SetListNew';
import { SecondsSheet } from './SecondsSheet';
import { clock, hasValue } from './format';
import { companionKind } from '../../utils/companion';

const DOT = { 1: 'bg-int-green', 2: 'bg-int-yellow', 3: 'bg-int-red' };

// Lo que dice la fila de una serie de tiempo: el tiempo (el real; si no hay, el objetivo de esa serie) + los puntos de dificultad (o «♥ 128»).
export const timedTime = (set) => {
  const goal = Number(set.goalSeconds) > 0 ? Number(set.goalSeconds) : Number(set.targetSeconds);
  return hasValue(set.seconds) ? clock(parseInt(set.seconds, 10)) : (goal > 0 ? clock(goal) : '—');
};

function TimedLine({ set, companion }) {
  const time = timedTime(set);
  const level = parseInt(set.companionValue, 10);
  const kind = companionKind(set.companionValue, companion);
  return (
    <span className="inline-flex items-center gap-2.5">
      <span>{time}</span>
      {kind === 'difficulty' && level >= 1 && level <= 3 && (
        <span className="inline-flex gap-1" aria-label={`Dificultad ${level}`}>
          {[1, 2, 3].map((n) => <span key={n} className={`w-2.5 h-2.5 rounded-full ${n <= level ? DOT[level] : 'bg-ic-faint'}`} />)}
        </span>
      )}
      {kind === 'hr' && hasValue(set.companionValue) && (
        <span className="inline-flex items-center gap-1 text-base text-ic-muted font-sans font-medium"><Heart size={14} className="fill-current" aria-hidden="true" />{parseInt(set.companionValue, 10)}</span>
      )}
    </span>
  );
}

// Lista de series de una serie-de-tiempo: mismas filas que SetListNew, con el tiempo en vez de peso × reps. Tocar una fila abre el teclado de segundos.
export function TimedSetListNew({ exercise, currentIndex, companion, actions }) {
  const [padIndex, setPadIndex] = useState(null);
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  return (
    <div className="mt-1.5">
      {sets.map((s, i) => (s ? (
        <SetRowNew
          key={i} set={s} index={i + 1} isCurrent={i === currentIndex}
          line={<TimedLine set={s} companion={companion} />}
          onEdit={() => setPadIndex(i)}
          onToggle={() => actions.completeTimedSet(exercise, i)}
          onCycleType={() => actions.cycleSetType(exercise.id, i)}
          onDelete={() => actions.deleteSet(exercise, i)}
          onSaveNote={(text) => actions.updateSet(exercise.id, i, 'notes', text)}
        />
      ) : null))}
      {padIndex != null && sets[padIndex] && (
        <SecondsSheet nombre={exercise.name} onClose={() => setPadIndex(null)} initialValue={sets[padIndex].seconds} setIndex={padIndex + 1} onSave={(val) => actions.updateSet(exercise.id, padIndex, 'seconds', val)} />
      )}
    </div>
  );
}
