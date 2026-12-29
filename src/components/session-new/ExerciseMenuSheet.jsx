import { StickyNote, ArrowLeftRight, SlidersHorizontal, Trash2, Plus, Link as LinkIcon } from 'lucide-react';
import { Sheet, SheetRow } from './Sheet';

// ⋯ del ejercicio: Nota del ejercicio · Reemplazar ejercicio · Implemento, descanso y tipo · Borrar ejercicio (rojo). Sin «Mover» (va en Ordenar).
// `onJoinNext` solo lo trae la tarjeta de superset (y solo si hay un ejercicio libre justo debajo del grupo): «Unir el siguiente».
export function ExerciseMenuSheet({ exercise, onClose, onNote, onReplace, onSettings, onDelete, onJoinNext, onAddBelow }) {
  const run = (fn) => () => { onClose(); fn(); };
  return (
    <Sheet title={exercise.name || 'Ejercicio'} onClose={onClose} label="Opciones del ejercicio">
      <SheetRow icon={<StickyNote size={22} />} onClick={run(onNote)}>Nota del ejercicio</SheetRow>
      <SheetRow icon={<ArrowLeftRight size={22} />} onClick={run(onReplace)}>Reemplazar ejercicio</SheetRow>
      <SheetRow icon={<SlidersHorizontal size={22} />} onClick={run(onSettings)}>Implemento, descanso y tipo</SheetRow>
      <SheetRow icon={<Plus size={22} />} onClick={run(onAddBelow)}>Agregar uno debajo</SheetRow>
      {onJoinNext && <SheetRow icon={<LinkIcon size={22} />} onClick={run(onJoinNext)}>Unir el siguiente</SheetRow>}
      <SheetRow icon={<Trash2 size={22} />} onClick={run(onDelete)} danger>Borrar ejercicio</SheetRow>
    </Sheet>
  );
}
