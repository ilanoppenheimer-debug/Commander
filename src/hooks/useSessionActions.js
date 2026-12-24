import { useState, useEffect, useRef } from 'react';
import { saveRoutine, getAllRoutines } from '../db/repository';
import { nextTemplateName } from '../utils/routineNaming';
import { trashSession } from '../db/trash';
import { db } from '../db/database';

// Lo que el detalle de una sesión guardada puede hacer con ella (los dos diseños): guardarla como plantilla, borrarla y saber de
// qué plantilla salió (para «Actualizar plantilla»). `onError` solo lo usa el diseño nuevo para avisar.
export function useSessionActions(session, { onClose, onDeleted, onGoToRoutines, onError }) {
  const [deleting,       setDeleting]       = useState(false);
  const [originRoutine,  setOriginRoutine]  = useState(null);
  const [allRoutines,    setAllRoutines]    = useState([]);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const savingRef = useRef(false); // guarda de reentrada: un segundo toque antes de que termine el guardado no crea otra plantilla

  useEffect(() => {
    if (session?.routineId) {
      db.routines.where('routineId').equals(session.routineId).first()
        .then(r => setOriginRoutine(r ?? null)).catch(() => {});
    }
    getAllRoutines().then(setAllRoutines).catch(() => {});
  }, [session?.routineId]);

  // Borrar manda la sesión a la Papelera (Ajustes → Datos): se puede restaurar durante 30 días, así que ya no hace
  // falta el backup previo. Actúa por fila (_id), no por historyId.
  const remove = async () => {
    setDeleting(true);
    try {
      let key = session._id;
      if (key == null) key = (await db.history.where('historyId').equals(session.historyId).first())?._id;
      await trashSession(key);
      onDeleted?.();
      onClose();
    } catch (e) {
      console.error('Delete failed', e);
      onError?.('No se pudo borrar la sesión');
    } finally {
      setDeleting(false);
    }
  };

  const saveAsTemplate = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSavingTemplate(true);
    try {
      // La lista se relee al tocar (la del modal puede estar vieja): el nombre no debe chocar con una plantilla recién creada.
      const current = await getAllRoutines().catch(() => allRoutines);
      const exercises = Array.isArray(session?.exercises) ? session.exercises : [];
      const newRoutine = {
        id: `routine-${crypto.randomUUID()}`,
        name: nextTemplateName(session.name, current),
        lastPerformed: null,
        exercises: exercises.map((ex, i) => ({
          id: `ex-${i}-${Date.now()}`,
          name: ex.name,
          equipment: ex.equipment ?? null,
          sets: Array.isArray(ex.sets) ? ex.sets.map(s => ({
            weight: 0,
            reps: s.reps || 0,
            rpe: 0,
            type: 'normal',
          })) : [],
        })),
      };
      await saveRoutine(newRoutine);
      onClose();
      onGoToRoutines?.(newRoutine.name);
    } catch (e) {
      console.error('Guardar como plantilla falló', e);
      onError?.('No se pudo guardar la plantilla');
      savingRef.current = false;
      setSavingTemplate(false);
    }
  };

  return { originRoutine, setOriginRoutine, allRoutines, savingTemplate, deleting, remove, saveAsTemplate };
}
