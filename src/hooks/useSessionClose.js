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
// La fila con la duración elegida para una sesión que quedó abierta demasiado.
const withDuration = (row, { modo, minutos }) => {
  if (modo === 'corregir') return { ...row, durationSec: Math.round(minutos * 60) };
  if (modo !== 'sin') return row;
  const next = { ...row };
  delete next.durationSec;
  return next;
};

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
  const finalizeAndSave = async (completedSession, { safeFinalExercises, templateExercises = safeFinalExercises, sessionName, saveAsTemplate, newRoutineId = null, untaggedCount = 0, conHoja = false }) => {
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
    // Con la hoja, «Guardada» reemplaza al aviso y a la tarjeta «¿Enviar el reporte al Coach?».
    if (conHoja) {
      // nada que anunciar aparte
    } else if (untaggedCount > 0) {
      showNotify(
        `Sesión guardada · ${untaggedCount} sin tipo: no cuentan para el bloque`,
        "info"
      );
    } else {
      showNotify("Sesión guardada", "success");
    }
    setClosedSession?.(completedSession); // la sesión recién guardada: el banner "¿Enviar el reporte al Coach?" abre su reporte
    if (!conHoja) setShowPostSessionBanner(true);
    logger.info('Session finished', { name: sessionName, exercises: safeFinalExercises.length });

    // Non-blocking local auto-backup
    createAutoBackup('session-completed').catch(() => {});

    // Non-blocking Drive backup after session. Con la sesión de Drive vigente sube sola (sin aviso emergente: un fallo queda en la línea
    // de estado de Ajustes → Datos y en Logs). Con la sesión vencida (el token dura ≈1 h y en web no se renueva en silencio) no puede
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

  // Devuelve { estado: 'guardada', sesion, sinTipo } o { estado: 'cancelada' }. `hoja` solo lo pasa la hoja «Antes de guardar»: { duracion } con lo ya elegido para una
  // duración inusual ({ modo: 'dejar' | 'sin' | 'corregir', minutos }). No cambia el orden de las escrituras.
  const cerrar = guarded(async (sessionName, finalExercises, saveAsTemplate, hoja) => {
    const allExercises = Array.isArray(finalExercises) ? finalExercises : [];
    // Solo se guardan los ejercicios con al menos una serie completada; sin ninguno, no se guarda nada
    // (el modal ya no ofrece guardar; esta es la red de seguridad).
    const safeFinalExercises = pruneUnperformedExercises(allExercises);
    if (safeFinalExercises.length === 0) {
      showNotify("Sin series: no se guardó", "info");
      return { estado: 'cancelada' };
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
        title: 'No se pudieron leer los bloques activos',
        message: 'Si guardas ahora, no se asigna a ningún bloque.',
        confirmLabel: 'Guardar sin bloque',
        cancelLabel: 'Volver',
      });
      if (!seguir) return { estado: 'cancelada' };
    }

    const { historyId, newRoutineId } = closeIdsFor(session);
    const completedSession = buildCompletedSession({ sessionName, exercises: safeFinalExercises, session, blockIds, historyId });

    const extras = { safeFinalExercises, templateExercises: allExercises, sessionName, saveAsTemplate, newRoutineId, untaggedCount, conHoja: !!hoja };

    // Edge case: session left open way too long — pause and ask before trusting
    // durationSec. The session itself is saved in full either way; only this one
    // field is in question.
    let fila = completedSession;
    if (completedSession.durationSec > DURATION_ALARM_THRESHOLD_SEC) {
      const elegida = hoja?.duracion;
      if (!elegida) {
        // La hoja pregunta en el mismo lugar (y vuelve a llamar con la elección); el diseño viejo abre su diálogo.
        if (hoja) return { estado: 'cancelada', motivo: 'duracion' };
        setPendingDurationSave({ completedSession, extras });
        return { estado: 'cancelada', motivo: 'duracion' };
      }
      fila = withDuration(completedSession, elegida);
    }

    await finalizeAndSave(fila, extras);
    return { estado: 'guardada', sesion: fila, sinTipo: untaggedCount };
  });

  // Con `hoja`, una escritura que falla no queda sin capturar: se informa como { estado: 'fallo' }. Sin ella (diseño viejo), como siempre.
  const handleFinishMission = async (sessionName, finalExercises, saveAsTemplate, hoja) => {
    if (!hoja) return cerrar(sessionName, finalExercises, saveAsTemplate);
    try {
      return (await cerrar(sessionName, finalExercises, saveAsTemplate, hoja)) ?? { estado: 'cancelada' };
    } catch (error) {
      logger.warn('No se pudo guardar la sesión', { error: String(error?.message ?? error) });
      return { estado: 'fallo' };
    }
  };

  const resolveDurationKeep = guarded(async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    setPendingDurationSave(null);
    await finalizeAndSave(completedSession, extras);
  });

  const resolveDurationDiscard = guarded(async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = withDuration(completedSession, { modo: 'sin' });
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  });

  const resolveDurationCorrect = guarded(async (minutes) => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = withDuration(completedSession, { modo: 'corregir', minutos: minutes });
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  });

  return { handleFinishMission, resolveDurationKeep, resolveDurationDiscard, resolveDurationCorrect };
}
