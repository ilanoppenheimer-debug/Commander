import { setLine } from './format';
import { summarySetIndex } from '../../utils/sessionProgress';

// Fila plegada de un ejercicio: nombre + resumen de su serie que sigue (o la última si todas están hechas). Tocarla la abre.
export function ExerciseCompactRow({ exercise, onOpen }) {
  const i = summarySetIndex(exercise);
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  const allDone = sets.length > 0 && sets.every((s) => !s || s.completed);
  return (
    <button type="button" onClick={onOpen} className="w-full min-h-[60px] py-1.5 grid grid-cols-[1fr_auto] items-center gap-3 px-3.5 rounded-[14px] bg-ic-surface text-left">
      <span className={`font-cond font-extrabold text-[21px] leading-tight uppercase break-words ${allDone ? 'text-ic-muted' : 'text-ic-text'}`}>{exercise.name || 'Ejercicio'}</span>
      <span className="font-cond font-extrabold text-lg text-ic-muted whitespace-nowrap">
        {i >= 0 ? setLine(sets[i]) : '—'}{allDone ? ' ✓' : ''}
      </span>
    </button>
  );
}
