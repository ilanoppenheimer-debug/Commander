import { useState, useEffect } from 'react';
import { diffRoutineVsSession, updateRoutineFromSession } from '../../utils/routineUpdate';

// Lo que hace «Actualizar plantilla», en los dos diseños: la lista de cambios y aplicarlos.
export const useActualizarPlantilla = ({ open, onClose, routine, session, onUpdated }) => {
  const [changes, setChanges] = useState([]);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (open && routine && session) {
      setChanges(diffRoutineVsSession(routine, session));
    }
  }, [open, routine, session]);

  const aplicar = async () => {
    setUpdating(true);
    const result = await updateRoutineFromSession(routine.id, session);
    setUpdating(false);
    if (result.ok) {
      onUpdated?.(result.routine);
      onClose();
    }
    return result;
  };

  return { changes, updating, aplicar, liberar: () => setUpdating(false) };
};
