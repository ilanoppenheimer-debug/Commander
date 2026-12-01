import { saveSession, saveRoutine, markRoutinePerformed } from '../db/repository';
import { createAutoBackup, createBackup } from '../services/backupService';
import { isSignedIn, performDriveBackup } from '../services/googleDriveService';
import { logger } from '../services/logger';
import { getActiveBlocks } from '../db/blocks';
import { updateRoutineFromSession } from '../utils/routineUpdate';
import { stripRuntimeFields } from '../utils/runtimeFields';
import { attributeBlocks, buildCompletedSession, pruneUnperformedExercises } from '../utils/sessionCompletion';
import { uniqueRoutineName } from '../utils/routineNaming';
import { DURATION_ALARM_THRESHOLD_SEC } from '../constants/sessionConstants';

// Cierre de la sesión activa: poda de series, backup previo, blockIds, aviso de duración inusual y todas las escrituras (historial,
// lastPerformed, plantilla actualizada o nueva, backup local y Drive). El código y el ORDEN son los de AppMain, movidos tal cual
// (tests/sessionClose.test.js fija lo que se escribe). Las funciones se redefinen en cada render a propósito (sin useCallback): leen
// `session` y `safeRoutines` del render en que se crearon, igual que antes. Se preserva sin "arreglar":
//   · no hay transacción ni try/catch alrededor de las escrituras (una falla a mitad deja la sesión abierta; reintentar duplica),
//   · matchedBlocks se calcula y se pasa, pero finalizeAndSave no lo usa,
//   · el backup local y el de Drive posteriores corren sin esperarse y sin manejo de errores visible.
export function useSessionClose({
  session, safeRoutines, showNotify, storeFinish, setShowPostSessionBanner, pendingDurationSave, setPendingDurationSave,
}) {
  // Everything that happens AFTER saveSession — unchanged order/logic from before
  // the duration-alarm sprint. Shared by the normal path and all 3 dialog branches.
  const finalizeAndSave = async (completedSession, { safeFinalExercises, templateExercises = safeFinalExercises, sessionName, saveAsTemplate, matchedBlocks, untaggedCount = 0 }) => {
    await saveSession(completedSession);

    // "Última vez" de la plantilla de origen (y de la que se actualiza, si es otra).
    const performedIds = new Set([completedSession.routineId, saveAsTemplate && saveAsTemplate.updateRoutineId].filter(Boolean));
    for (const rid of performedIds) await markRoutinePerformed(rid, completedSession.completedAt);

    if (saveAsTemplate && saveAsTemplate.updateRoutineId) {
      // Sesión de una plantilla (o conflicto de nombre resuelto con "Actualizar la existente"): solo peso y reps.
      await updateRoutineFromSession(saveAsTemplate.updateRoutineId, { exercises: safeFinalExercises });
    } else if (saveAsTemplate) {
      const newRoutine = {
        id: `routine-${Date.now()}`,
        // El modal ya resuelve los conflictos; esto es solo la red de seguridad de la regla de nombres únicos.
        name: uniqueRoutineName(sessionName || 'Nueva Plantilla', safeRoutines),
        lastPerformed: new Date().toISOString(),
        // La plantilla nueva conserva todo lo planificado, también lo que no llegaste a hacer.
        exercises: stripRuntimeFields(templateExercises).map(ex => ({
          ...ex,
          sets: Array.isArray(ex?.sets) ? ex.sets.map(s => ({ ...s, weight: 0, reps: 0 })) : [],
        })),
      };
      await saveRoutine(newRoutine);
    }

    storeFinish();
    if (untaggedCount > 0) {
      showNotify(
        `Misión finalizada — ${untaggedCount} ejercicio${untaggedCount !== 1 ? 's' : ''} sin tag, no cuentan para la atribución al bloque`,
        "info"
      );
    } else {
      showNotify("Misión Finalizada Exitosamente", "success");
    }
    setShowPostSessionBanner(true);
    logger.info('Session finished', { name: sessionName, exercises: safeFinalExercises.length });

    // Non-blocking local auto-backup
    createAutoBackup('session-completed').catch(() => {});

    // Non-blocking Drive backup after session
    (async () => {
      try {
        if (await isSignedIn()) {
          const backup = await createBackup();
          await performDriveBackup(backup);
        }
      } catch { /* non-blocking */ }
    })();
  };

  const handleFinishMission = async (sessionName, finalExercises, saveAsTemplate) => {
    const allExercises = Array.isArray(finalExercises) ? finalExercises : [];
    // Solo se guardan los ejercicios con al menos una serie completada; sin ninguno, no se guarda nada
    // (el modal ya no ofrece guardar; esta es la red de seguridad).
    const safeFinalExercises = pruneUnperformedExercises(allExercises);
    if (safeFinalExercises.length === 0) {
      showNotify("Esta sesión no tiene series registradas: no se guardó", "info");
      return;
    }

    // Backup before any writes
    await createAutoBackup('pre-data-sprint').catch(() => {});

    // Compute blockIds at the moment of save — single query, reused for both stamp and increment
    let blockIds = [];
    let matchedBlocks = [];
    let untaggedCount = 0;
    try {
      ({ blockIds, matchedBlocks, untaggedCount } = attributeBlocks(await getActiveBlocks(), safeFinalExercises));
    } catch { /* non-blocking — blockIds stays [] */ }

    const completedSession = buildCompletedSession({ sessionName, exercises: safeFinalExercises, session, blockIds });

    const extras = { safeFinalExercises, templateExercises: allExercises, sessionName, saveAsTemplate, matchedBlocks, untaggedCount };

    // Edge case: session left open way too long — pause and ask before trusting
    // durationSec. The session itself is saved in full either way; only this one
    // field is in question.
    if (completedSession.durationSec > DURATION_ALARM_THRESHOLD_SEC) {
      setPendingDurationSave({ completedSession, extras });
      return;
    }

    await finalizeAndSave(completedSession, extras);
  };

  const resolveDurationKeep = async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    setPendingDurationSave(null);
    await finalizeAndSave(completedSession, extras);
  };

  const resolveDurationDiscard = async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = { ...completedSession };
    delete next.durationSec;
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  };

  const resolveDurationCorrect = async (minutes) => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = { ...completedSession, durationSec: Math.round(minutes * 60) };
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  };

  return { handleFinishMission, resolveDurationKeep, resolveDurationDiscard, resolveDurationCorrect };
}
