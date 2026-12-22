import { useState } from 'react';
import { Check, StickyNote, Trash2 } from 'lucide-react';
import { NoteModal } from '../session/NoteModal';
import { setLine, typeBadge } from './format';

const Badge = ({ type, index, onClick }) => {
  const b = typeBadge(type);
  return (
    <button type="button" onClick={onClick} aria-label="Cambiar tipo de serie" className="h-11 w-9 flex items-center justify-center">
      {b
        ? <span className={`w-6 h-6 rounded-[5px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${b.cls}`}>{b.label}</span>
        : <span className="text-xs font-semibold text-ic-faint">{index}</span>}
    </button>
  );
};

// Una fila de la lista de series, sin círculos: hechas en gris con ✓ (tocar el ✓ la desmarca), la actual con barra volt a la izquierda,
// las próximas tenues. Tocar la serie abre el teclado actual. La nota queda escondida (ícono blanco si hay); se ve al tocarlo.
export function SetRowNew({ set, index, isCurrent, line, equipment, onEdit, onToggle, onCycleType, onDelete, onSaveNote }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const done = !!set.completed;
  const hasNote = !!(set.notes && set.notes.trim());
  const tone = done ? 'text-ic-muted' : isCurrent ? 'text-ic-text' : 'text-ic-faint';
  return (
    <div className={`grid grid-cols-[36px_1fr_24px_44px_44px] items-center min-h-[48px] px-1.5 border-b border-ic-line ${isCurrent ? 'bg-ic-bg rounded-[10px] shadow-[inset_3px_0_0_#C8F031]' : ''}`}>
      <Badge type={set.type} index={index} onClick={onCycleType} />
      <button type="button" onClick={onEdit} aria-label={`Editar serie ${index}`} className={`text-left min-h-[44px] font-cond font-extrabold text-[22px] ${tone}`}>
        {line ?? setLine(set, equipment)}
      </button>
      {done
        ? <button type="button" onClick={onToggle} aria-label="Desmarcar" className="h-11 w-6 flex items-center justify-center text-ic-muted"><Check size={16} strokeWidth={3} /></button>
        : <span />}
      <button type="button" onClick={() => setNoteOpen(true)} aria-label="Nota de la serie" className={`h-11 flex items-center justify-center ${hasNote ? 'text-ic-text' : 'text-ic-faint'}`}>
        <StickyNote size={18} />
      </button>
      <button type="button" onClick={onDelete} aria-label="Borrar serie" className="h-11 flex items-center justify-center text-ic-faint">
        <Trash2 size={16} />
      </button>
      {noteOpen && (
        <NoteModal open onClose={() => setNoteOpen(false)} initialText={set.notes || ''} title={`Nota — Serie ${index}`} onSave={(text) => onSaveNote(text)} />
      )}
    </div>
  );
}

export function SetListNew({ exercise, currentIndex, actions }) {
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  return (
    <div className="mt-1.5">
      {sets.map((s, i) => (s ? (
        <SetRowNew
          key={i} set={s} index={i + 1} isCurrent={i === currentIndex} equipment={exercise.equipment}
          onEdit={() => actions.editSet(exercise, i, s)}
          onToggle={() => actions.completeSet(exercise, i)}
          onCycleType={() => actions.cycleSetType(exercise.id, i)}
          onDelete={() => actions.deleteSet(exercise, i)}
          onSaveNote={(text) => actions.updateSet(exercise.id, i, 'notes', text)}
        />
      ) : null))}
    </div>
  );
}
