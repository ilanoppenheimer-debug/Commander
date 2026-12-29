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

/** Lo que se compara antes de restaurar. El diseño viejo lo muestra como texto; el nuevo, en dos columnas. */
export const datosDeRestauracion = async (backup) => {
  const actual = await db.history.toArray();
  const { history, settings } = backup.data;
  const cuando = backup.createdAt || backup.timestamp;
  const menos = actual.length - history.length;
  const avisos = [];
  // Sin `settings` en el respaldo, la sesión en curso del teléfono se queda como está.
  if (Array.isArray(settings)) {
    if (useSessionStore.getState().session) avisos.push('Tu sesión en curso se reemplaza.');
    if (settings.some((r) => r?.key === 'activeSession' && r.value)) avisos.push('El respaldo trae una sesión en curso: la app entra en ella.');
  }
  return {
    intro: 'Reemplaza tus datos por este respaldo. Antes se guarda una copia de lo de ahora.',
    ahora: { sesiones: actual.length, ultima: ultima(actual) },
    respaldo: { cuando: cuando || null, sesiones: history.length, ultima: ultima(history) },
    menos: menos > 0 ? `${sesiones(menos)} menos que ahora` : null,
    avisos,
  };
};

const texto = ({ intro, ahora, respaldo, menos, avisos }) => {
  const lineas = [
    intro,
    '',
    linea('Ahora', ahora.sesiones, ahora.ultima),
    linea(respaldo.cuando ? `Respaldo del ${fmtShortDayTime(respaldo.cuando)}` : 'Respaldo sin fecha', respaldo.sesiones, respaldo.ultima),
  ];
  if (menos) lineas.push(menos);
  if (avisos.length) lineas.push('', ...avisos);
  return lineas.join('\n');
};

/** El texto de la confirmación: Ahora contra Respaldo, y qué pasa con la sesión en curso. */
export const resumenDeRestauracion = async (backup) => texto(await datosDeRestauracion(backup));

/**
 * @param {() => Promise<object>} leer  trae el respaldo (Drive, archivo o automático); sus errores salen tal cual.
 * @param {(mensaje: string, datos: object) => Promise<boolean>} confirmar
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
    const datos = await datosDeRestauracion(backup);
    if (!(await confirmar(texto(datos), datos))) return { estado: 'cancelado' };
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
