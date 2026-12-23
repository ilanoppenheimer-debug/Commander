import { useEffect, useState } from 'react';
import { setLine, clock } from './format';
import { summarySetIndex } from '../../utils/sessionProgress';
import { LoadDrawing } from './LoadDrawing';
import { getMeasurement } from '../../constants/exerciseMetadata';
import { DoneCheck } from './DoneMarks';

const COUNTDOWN = 5;
// Tiempo de un hold que está corriendo (o detenido sin confirmar) en este ejercicio, en la fila plegada: volt y con punto si corre. Se recalcula con Date.now().
function HoldTime({ hold }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (hold.state !== 'running') return undefined;
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, [hold.state]);
  const end = hold.state === 'pending' ? hold.stoppedAt : Date.now();
  const secs = Math.max(0, Math.floor((end - hold.startedAt) / 1000 - COUNTDOWN));
  return (
    <span data-testid="compact-hold-time" className={`inline-flex items-center gap-1.5 ${hold.state === 'running' ? 'text-volt' : 'text-ic-muted'}`}>
      {hold.state === 'running' && <span className="w-2 h-2 rounded-full bg-volt" aria-hidden="true" />}{clock(secs)}
    </span>
  );
}

// Fila plegada de un ejercicio: nombre + resumen de su serie que sigue (o la última si todas están hechas). Tocarla la abre.
// `inGroup`: fila dentro de la tarjeta plegada de un superset (sin superficie propia: la pone la tarjeta; la línea fina entre filas también).
export function ExerciseCompactRow({ exercise, onOpen, hold = null, note = null, inGroup = false }) {
  const i = summarySetIndex(exercise);
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  const allDone = sets.length > 0 && sets.every((s) => !s || s.completed);
  const finished = !!exercise.finishedAt || allDone;
  const total = sets.filter(Boolean).length; const made = sets.filter((s) => s?.completed).length;
  const cut = !!exercise.finishedAt && made < total;
  return (
    <button type="button" onClick={onOpen} className={inGroup ? 'w-full min-h-[60px] py-1.5 flex items-center gap-3 text-left' : 'w-full min-h-[60px] py-1.5 flex items-center gap-3 px-3.5 rounded-[14px] bg-ic-surface text-left'}>
      {getMeasurement(exercise.name) !== 'time' && ['dumbbell', 'kettlebell', 'machine', 'cable', 'bodyweight', 'smith', 'landmine'].includes(exercise.equipment) && <span className="flex justify-center empty:hidden"><LoadDrawing equipment={exercise.equipment} name={exercise.name} small /></span>}
      <span className={`flex-1 min-w-0 text-left font-cond font-extrabold text-[21px] leading-tight uppercase break-words ${finished ? 'text-ic-muted' : 'text-ic-text'}`}>{exercise.name || 'Ejercicio'}</span>
      <span className="flex items-center gap-1.5 font-cond font-extrabold text-lg text-ic-muted whitespace-nowrap">
        {note ? <span className="text-volt">{note}</span> : hold ? <HoldTime hold={hold} /> : cut
          ? <><span aria-hidden="true">{made} de {total}</span><DoneCheck /><span className="sr-only">Finalizado, {made} de {total} series</span></>
          : <>{i >= 0 ? setLine(sets[i], exercise.equipment) : '—'}{finished && <><DoneCheck /><span className="sr-only">{allDone ? 'Todas las series hechas' : 'Finalizado'}</span></>}</>}
      </span>
    </button>
  );
}
