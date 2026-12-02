import { useRef } from 'react';
import { saveClosedSession, saveRoutine, markRoutinePerformed } from '../db/repository';
import { createAutoBackup, createBackup } from '../services/backupService';
import { isSignedIn, performDriveBackup, getDriveStatus } from '../services/googleDriveService';
import { logger } from '../services/logger';
import { getActiveBlocks } from '../db/blocks';
import { updateRoutineFromSession } from '../utils/routineUpdate';
import { stripRuntimeFields } from '../utils/runtimeFields';
import { attributeBlocks, buildCompletedSession, closeIdsFor, pruneUnperformedExercises } from '../utils/sessionCompletion';
import { uniqueRoutineName } from '../utils/routineNaming';
import { DURATION_ALARM_THRESHOLD_SEC } from '../constants/sessionConstants';

// Cierre de la sesión activa: poda de series, backup previo, blockIds, aviso de duración inusual y todas las escrituras (historial,
// lastPerformed, plantilla actualizada o nueva, backup local y Drive). Las funciones se redefinen en cada render a propósito (sin
// useCallback): leen `session` y `safeRoutines` del render en que se crearon.
// Cierre idempotente (tests/sessionClose.test.js fija lo que se escribe):
//   · el historyId y el id de la plantilla nueva salen del id de la sesión, y el historial se guarda por historyId (upsert): reintentar
//     tras una falla a mitad —o tras recargar— no duplica nada y completa lo que faltaba,
//   · una sola ejecución a la vez (closing): un doble toque no crea dos backups ni empuja uno viejo fuera de la rotación,
//   · si falla la lectura de bloques se pregunta antes de guardar sin bloque (no se guarda en silencio con blockIds: []).
// Sigue sin haber transacción: una falla a mitad deja la sesión abierta (con lo ya escrito), y el reintento lo converge.
// El backup local y el de Drive posteriores corren sin esperarse; el de Drive registra su fallo (línea de estado y Logs) u ofrece reconectar.
export function useSessionClose({
  session, safeRoutines, showNotify, storeFinish, setShowPostSessionBanner, pendingDurationSave, setPendingDurationSave, confirm,
  setDriveBackupOffer, setClosedSession,
}) {
  // Reentrada: mientras un cierre está en curso, otra entrada (doble toque, otro botón) se ignora. Se libera al terminar o al fallar.
  const closing = useRef(false);
  const guarded = (fn) => async (...args) => {
    if (closing.current) return undefined;
    closing.current = true;
    try { return await fn(...args); } finally { closing.current = false; }
  };

  // Everything that happens AFTER saveSession — unchanged order/logic from before
  // the duration-alarm sprint. Shared by the normal path and all 3 dialog branches.
  const finalizeAndSave = async (completedSession, { safeFinalExercises, templateExercises = safeFinalExercises, sessionName, saveAsTemplate, newRoutineId = null, untaggedCount = 0 }) => {
    await saveClosedSession(completedSession);

    // "Última vez" de la plantilla de origen (y de la que se actualiza, si es otra).
    const performedIds = new Set([completedSession.routineId, saveAsTemplate && saveAsTemplate.updateRoutineId].filter(Boolean));
    for (const rid of performedIds) await markRoutinePerformed(rid, completedSession.completedAt);

    if (saveAsTemplate && saveAsTemplate.updateRoutineId) {
      // Sesión de una plantilla (o conflicto de nombre resuelto con "Actualizar la existente"): solo peso y reps.
      await updateRoutineFromSession(saveAsTemplate.updateRoutineId, { exercises: safeFinalExercises });
    } else if (saveAsTemplate) {
      const newId = newRoutineId ?? `routine-${Date.now()}`;
      const newRoutine = {
        id: newId,
        // El modal ya resuelve los conflictos; esto es solo la red de seguridad de la regla de nombres únicos (sin contar esta misma
        // fila, por si un intento anterior ya la había creado).
        name: uniqueRoutineName(sessionName || 'Nueva Plantilla', safeRoutines.filter((r) => (r.id ?? r.routineId) !== newId)),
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
    setClosedSession?.(completedSession); // la sesión recién guardada: el banner "¿Enviar el reporte al Coach?" abre su reporte
    setShowPostSessionBanner(true);
    logger.info('Session finished', { name: sessionName, exercises: safeFinalExercises.length });

    // Non-blocking local auto-backup
    createAutoBackup('session-completed').catch(() => {});

    // Non-blocking Drive backup after session. Con la sesión de Drive vigente sube sola (sin aviso emergente: un fallo queda en la línea
    // de estado de Ajustes → Backups y en Logs). Con la sesión vencida (el token dura ≈1 h y en web no se renueva en silencio) no puede
    // abrir el popup sin un gesto: el banner posterior a la sesión ofrece "Respaldar en Drive" (un toque = gesto del usuario).
    setDriveBackupOffer?.(false);
    (async () => {
      try {
        if (await isSignedIn()) {
          const backup = await createBackup();
          await performDriveBackup(backup);
        } else if ((await getDriveStatus()).state === 'expired') {
          setDriveBackupOffer?.(true);
        }
      } catch (e) {
        if (e?.code === 'auth_expired') setDriveBackupOffer?.(true); // Drive rechazó el token (p. ej. revocado): mismo ofrecimiento
        logger.warn('Backup a Drive tras la sesión falló', { code: e?.code ?? null });
      }
    })();
  };

  const handleFinishMission = guarded(async (sessionName, finalExercises, saveAsTemplate) => {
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
    let untaggedCount = 0;
    let blocksReadFailed = false;
    try {
      ({ blockIds, untaggedCount } = attributeBlocks(await getActiveBlocks(), safeFinalExercises));
    } catch { blocksReadFailed = true; }
    if (blocksReadFailed) {
      // No se guarda en silencio sin bloque: esa sesión no se podría reasignar después. Volver deja la sesión abierta, sin escribir datos.
      const seguir = await confirm({
        title: 'No pude leer los bloques activos',
        message: 'Si guardás ahora, esta sesión no se asigna a ningún bloque.',
        confirmLabel: 'Guardar sin bloque',
        cancelLabel: 'Volver',
      });
      if (!seguir) return;
    }

    const { historyId, newRoutineId } = closeIdsFor(session);
    const completedSession = buildCompletedSession({ sessionName, exercises: safeFinalExercises, session, blockIds, historyId });

    const extras = { safeFinalExercises, templateExercises: allExercises, sessionName, saveAsTemplate, newRoutineId, untaggedCount };

    // Edge case: session left open way too long — pause and ask before trusting
    // durationSec. The session itself is saved in full either way; only this one
    // field is in question.
    if (completedSession.durationSec > DURATION_ALARM_THRESHOLD_SEC) {
      setPendingDurationSave({ completedSession, extras });
      return;
    }

    await finalizeAndSave(completedSession, extras);
  });

  const resolveDurationKeep = guarded(async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    setPendingDurationSave(null);
    await finalizeAndSave(completedSession, extras);
  });

  const resolveDurationDiscard = guarded(async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = { ...completedSession };
    delete next.durationSec;
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  });

  const resolveDurationCorrect = guarded(async (minutes) => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = { ...completedSession, durationSec: Math.round(minutes * 60) };
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  });

  return { handleFinishMission, resolveDurationKeep, resolveDurationDiscard, resolveDurationCorrect };
}
