import { Sheet } from './Sheet';
import { SetListNew } from './SetListNew';
import { TimedSetListNew } from './TimedSetListNew';
import { getMeasurement, getCompanion } from '../../constants/exerciseMetadata';
import { firstPendingSetIndex } from '../../utils/sessionProgress';

// Hoja de UN miembro del superset: su nombre, sus series en lista (tipo, valores, nota, papelera) y «+ Serie». Las acciones son las del hook
// (deleteSet / addSet / updateSet…): la tarjeta del superset no cambia, y ya no hay forma de «abrirlo suelto» fuera del grupo.
export function MemberSetsSheet({ member, actions, onClose }) {
  const cur = member.finishedAt ? -1 : firstPendingSetIndex(member); // finalizado: ninguna serie es la actual
  return (
    <Sheet title={member.name || 'Ejercicio'} onClose={onClose} label={`Series de ${member.name}`}>
      {getMeasurement(member.name) === 'time'
        ? <TimedSetListNew exercise={member} currentIndex={cur} companion={getCompanion(member.name) || 'difficulty'} actions={actions} />
        : <SetListNew exercise={member} currentIndex={cur} actions={actions} />}
      <button type="button" onClick={() => actions.addSet(member.id)} className="mt-3 h-11 w-full rounded-xl border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Serie</button>
    </Sheet>
  );
}
