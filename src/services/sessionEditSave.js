// Guardar y deshacer la edición de una sesión (zona 6, H4). Nada se escribe si la fila cambió, ya no existe, no hay respaldo previo
// o la comparación encuentra algo que no se pidió.
import { db } from '../db/database';
import { createAutoBackup, createBackup } from './backupService';
import { isSignedIn, performDriveBackup } from './googleDriveService';
import { logger } from './logger';
import { construirFila, comparar, inesperados, iguales } from '../utils/sessionEdit';

export const MOTIVO_RESPALDO = 'pre-session-edit';
export const leerSesion = (_id) => db.history.get(_id);

// { ok: true, previa, guardada } | { ok: false, reason: 'sin-cambios' | 'gone' | 'changed' | 'backup' | 'unexpected' | 'error' }
export const guardarEdicion = async (base, borrador, { now = new Date() } = {}) => {
  try {
    if (!comparar(base, construirFila(base, borrador), borrador).length) return { ok: false, reason: 'sin-cambios' };
    // Se mira antes del respaldo para que un intento que no va a guardar no gaste una de las 3 copias.
    const antes = await db.history.get(base._id);
    if (!antes) return { ok: false, reason: 'gone' };
    if (!iguales(antes, base)) return { ok: false, reason: 'changed' };
    const respaldo = await createAutoBackup(MOTIVO_RESPALDO);
    if (!respaldo?.success) return { ok: false, reason: 'backup' };
    return await db.transaction('rw', db.history, async () => {
      const fresca = await db.history.get(base._id);
      if (!fresca) return { ok: false, reason: 'gone' };
      if (!iguales(fresca, base)) return { ok: false, reason: 'changed' };
      const fila = construirFila(fresca, borrador);
      const rutas = inesperados(fresca, fila, borrador);
      if (rutas.length) return { ok: false, reason: 'unexpected', rutas };
      await db.history.put({ ...fila, updatedAt: now.toISOString() });
      return { ok: true, previa: fresca, guardada: await db.history.get(base._id), respaldoId: respaldo.id };
    }).then((r) => {
      if (r.reason === 'unexpected') logger.warn('Edición de sesión no guardada: cambios inesperados', { rutas: r.rutas });
      return r;
    });
  } catch (e) {
    logger.error('No se pudo guardar la edición', { error: String(e?.name || 'Error') });
    return { ok: false, reason: 'error' };
  }
};

// Repone la fila anterior completa, solo si la actual es exactamente la que se guardó. No recrea una sesión borrada.
export const deshacerEdicion = async ({ previa, guardada }) => {
  try {
    return await db.transaction('rw', db.history, async () => {
      const actual = await db.history.get(guardada._id);
      if (!actual) return { ok: false, reason: 'gone' };
      if (!iguales(actual, guardada)) return { ok: false, reason: 'changed' };
      await db.history.put(previa);
      return { ok: true, fila: previa };
    });
  } catch (e) {
    logger.error('No se pudo deshacer la edición', { error: String(e?.name || 'Error') });
    return { ok: false, reason: 'error' };
  }
};

// Con Drive conectado, sube el respaldo previo a la edición. Va después de guardar y nadie lo espera. Devuelve el error, si lo hay.
export const subirRespaldoADrive = async (respaldoId) => {
  if (!(await isSignedIn().catch(() => false))) return null;
  try {
    const copia = await db.backups.get(respaldoId); // la de ESTE guardado, aunque ya haya otra más nueva
    if (!copia) return await performDriveBackup(await createBackup()).then(() => null);
    const { id, trigger, createdAt, ...respaldo } = copia; // eslint-disable-line no-unused-vars
    await performDriveBackup(respaldo);
    return null;
  } catch (e) {
    return e;
  }
};
