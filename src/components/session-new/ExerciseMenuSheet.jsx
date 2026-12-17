import { StickyNote, ArrowLeftRight, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Sheet, SheetRow } from './Sheet';

// ⋯ del ejercicio: Nota del ejercicio · Reemplazar ejercicio · Implemento, descanso y tipo · Borrar ejercicio (rojo). Sin «Mover» (va en Ordenar).
export function ExerciseMenuSheet({ exercise, onClose, onNote, onReplace, onSettings, onDelete }) {
  const run = (fn) => () => { onClose(); fn(); };
  return (
    <Sheet title={exercise.name || 'Ejercicio'} onClose={onClose} label="Opciones del ejercicio">
      <SheetRow icon={<StickyNote size={22} />} onClick={run(onNote)}>Nota del ejercicio</SheetRow>
      <SheetRow icon={<ArrowLeftRight size={22} />} onClick={run(onReplace)}>Reemplazar ejercicio</SheetRow>
      <SheetRow icon={<SlidersHorizontal size={22} />} onClick={run(onSettings)}>Implemento, descanso y tipo</SheetRow>
      <SheetRow icon={<Trash2 size={22} />} onClick={run(onDelete)} danger>Borrar ejercicio</SheetRow>
    </Sheet>
  );
}
