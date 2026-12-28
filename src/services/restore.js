// Restaurar con seguridad: el único camino para Drive, archivo y automáticos.
//   leer → validar → confirmar → copia 'pre-restore' → restaurar → recargar
// Si la copia falla no se toca nada, y solo corre una restauración a la vez.
import { db } from '../db/database';
import { createAutoBackup, restoreFromBackup, validateBackup } from './backupService';
import { useSessionStore, guardarSesionPendiente } from '../stores/sessionStore';
import { bloquearEscrituras, desbloquearEscrituras } from '../utils/escrituras';
import { clearRestTimerStorage } from '../utils/restTimerStorage';
import { clearAllTimedSetTimers } from '../utils/timedSetTimerStorage';
import { recargarApp } from '../utils/recargar';
import { fmtShortDay, fmtShortDayTime } from '../utils/dateFormat';
import { logger } from './logger';
import { LOCAL_MARKS_TO_REPEAT } from './migrationMarks';

let enCurso = false;
/** Solo para tests: en la app, tras restaurar el candado dura hasta la recarga. */
export const reiniciarRestauracion = () => { enCurso = false; desbloquearEscrituras(); };

const ultima = (history) => history.reduce((max, h) => (h?.completedAt && (!max || h.completedAt > max) ? h.completedAt : max), null);
const sesiones = (n) => `${n} ${n === 1 ? 'sesión' : 'sesiones'}`;
const linea = (titulo, n, fecha) => `${titulo}: ${sesiones(n)}${fecha ? ` · última ${fmtShortDay(fecha)}` : ''}`;

/** El texto de la confirmación: Ahora contra Respaldo, y qué pasa con la sesión en curso. */
export const resumenDeRestauracion = async (backup) => {
  const actual = await db.history.toArray();
  const { history, settings } = backup.data;
  const cuando = backup.createdAt || backup.timestamp;
  const lineas = [
    'Reemplaza tus datos por este respaldo. Antes se guarda una copia de lo de ahora.',
    '',
    linea('Ahora', actual.length, ultima(actual)),
    linea(cuando ? `Respaldo del ${fmtShortDayTime(cuando)}` : 'Respaldo sin fecha', history.length, ultima(history)),
  ];
  const menos = actual.length - history.length;
  if (menos > 0) lineas.push(`${sesiones(menos)} menos que ahora`);
  // Sin `settings` en el respaldo, la sesión en curso del teléfono se queda como está.
  if (Array.isArray(settings)) {
    const avisos = [];
    if (useSessionStore.getState().session) avisos.push('Tu sesión en curso se reemplaza.');
    if (settings.some((r) => r?.key === 'activeSession' && r.value)) avisos.push('El respaldo trae una sesión en curso: la app entra en ella.');
    if (avisos.length) lineas.push('', ...avisos);
  }
  return lineas.join('\n');
};

/**
 * @param {() => Promise<object>} leer  trae el respaldo (Drive, archivo o automático); sus errores salen tal cual.
 * @param {(mensaje: string) => Promise<boolean>} confirmar
 * @param {number} [conservar]  id del respaldo automático que se restaura: la rotación no lo puede borrar.
 * @param {() => void} [alEscribir]  se llama al confirmar, justo antes de tocar nada.
 * @returns {Promise<{ estado: 'restaurado'|'cancelado'|'ocupado'|'invalido'|'sin-copia'|'fallo'|'a-medias', error?: string, copiaId?: number }>}
 */
export const restaurar = async ({ leer, confirmar, conservar, alEscribir }) => {
  if (enCurso) return { estado: 'ocupado' };
  enCurso = true;
  let listo = false;
  try {
    const backup = await leer();
    const v = await validateBackup(backup);
    if (!v.valid) return { estado: 'invalido', error: v.error };
    if (!(await confirmar(await resumenDeRestauracion(backup)))) return { estado: 'cancelado' };
    alEscribir?.();

    await guardarSesionPendiente(); // lo que esperaba los 500 ms entra en la copia
    bloquearEscrituras();
    const copia = await createAutoBackup('pre-restore', { conservar });
    if (!copia.success) return { estado: 'sin-copia', error: copia.error };
    try {
      await restoreFromBackup(backup);
    } catch (e) {
      logger.error('Restore failed', { error: String(e), aMedias: !!e?.aMedias });
      return { estado: e?.aMedias ? 'a-medias' : 'fallo', error: String(e), copiaId: copia.id };
    }
    listo = true;
    // Solo si salió bien: esas migraciones repasan lo restaurado al recargar.
    try { LOCAL_MARKS_TO_REPEAT.forEach((k) => localStorage.removeItem(k)); } catch { /* sin almacenamiento: no hay marcas */ }
    // Cronómetros de la sesión que ya no está (si el respaldo no trae ajustes, la sesión en curso sigue y los suyos también).
    if (Array.isArray(backup.data.settings)) { clearRestTimerStorage(); clearAllTimedSetTimers(); }
    recargarApp();
    return { estado: 'restaurado', copiaId: copia.id };
  } finally {
    if (!listo) { enCurso = false; desbloquearEscrituras(); }
  }
};
