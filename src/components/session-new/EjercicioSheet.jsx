import { ChevronUp, ChevronDown, ArrowLeftRight, SlidersHorizontal, StickyNote, Trash2, Plus, Link as LinkIcon, Unlink } from 'lucide-react';
import { Sheet, SheetRow } from './Sheet';
import { groupName } from './SupersetCardNew';
import { unitsOf, unitIndexOf } from '../../utils/exerciseUnits';

// La hoja de la pantalla «Ejercicios». Tres casos: ejercicio suelto, miembro de un superset (Subir/Bajar dentro del grupo) y encabezado del
// grupo (`group`: el grupo entero). Subir y Bajar dejan la hoja abierta, para tocar varias veces; lo demás la cierra.
// Con un reloj corriendo (`held`) no se ofrece nada que desmonte su tarjeta: Reemplazar, Implemento, Borrar, Unir ni Separar.
export function EjercicioSheet({ exercises, exId, group, held, actions, onClose, onSettings, onNote }) {
  const units = unitsOf(exercises);
  const i = unitIndexOf(units, exId);
  const unit = units[i];
  const exercise = unit.members.find((m) => m.id === exId);
  const inGroup = !!unit.supersetId && !group;
  const at = unit.members.indexOf(exercise);
  const canUp = inGroup ? at > 0 : i > 0;
  const canDown = inGroup ? at < unit.members.length - 1 : i < units.length - 1;
  const move = (dir) => (inGroup ? actions.moveInGroup(exId, dir) : actions.moveUnit(exId, i + dir));
  const run = (fn) => () => { onClose(); fn(); };
  const busy = (list) => list.some((m) => held.includes(m.id));
  const mine = busy([exercise]);
  const joinBusy = busy([...unit.members, ...(units[i + 1]?.members ?? [])]);
  const title = group ? groupName(unit.members.length) : (exercise.name || 'Ejercicio');
  const off = (blocked) => ({ disabled: blocked, value: blocked ? 'Tiempo en curso' : null });

  return (
    <Sheet title={title} onClose={onClose} label={`Opciones de ${title}`}>
      <div className="grid grid-cols-2 gap-2 mb-1">
        {[['Subir', ChevronUp, -1, canUp], ['Bajar', ChevronDown, 1, canDown]].map(([text, Icon, dir, can]) => (
          <button key={text} type="button" disabled={!can} onClick={() => move(dir)} className="h-12 rounded-2xl bg-ic-line flex items-center justify-center gap-2 font-semibold disabled:opacity-30"><Icon size={20} />{text}</button>
        ))}
      </div>
      {!group && (
        <>
          <SheetRow icon={<ArrowLeftRight size={22} />} onClick={run(() => actions.replaceExercise(exId))} {...off(mine)}>Reemplazar</SheetRow>
          <SheetRow icon={<SlidersHorizontal size={22} />} onClick={run(onSettings)} {...off(mine)}>Implemento, descanso y tipo</SheetRow>
        </>
      )}
      {!group && <SheetRow icon={<Plus size={22} />} onClick={run(() => actions.addBelowFromList(exId))}>Agregar uno debajo</SheetRow>}
      {!inGroup && i < units.length - 1 && (
        <SheetRow icon={<LinkIcon size={22} />} onClick={run(() => actions.joinBelow(exId))} {...off(joinBusy)}>{group ? 'Unir el siguiente' : 'Unir con el de abajo'}</SheetRow>
      )}
      {group && <SheetRow icon={<Unlink size={22} />} onClick={run(() => actions.splitGroup(exId))} {...off(busy(unit.members))}>Separar</SheetRow>}
      {!group && (
        <>
          <SheetRow icon={<StickyNote size={22} />} onClick={run(onNote)}>Nota</SheetRow>
          <SheetRow icon={<Trash2 size={22} />} onClick={run(() => actions.deleteExercise(exercise))} danger {...off(mine)}>Borrar</SheetRow>
        </>
      )}
    </Sheet>
  );
}
