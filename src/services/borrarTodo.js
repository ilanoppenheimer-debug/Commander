// «Borrar todo» de «Diseño nuevo»: copia en el teléfono → descarga → borrar → recargar. Si la copia o la descarga fallan, no se borra nada.
// Los respaldos automáticos no se borran. Las marcas de migración de localStorage (MIGRATED_TO_DEXIE_V1) no se tocan: quitarlas volvería
// a importar datos viejos.
import { db } from '../db/database';
import { clearAllData } from '../db/repository';
import { createAutoBackup, downloadBackupAsFile } from './backupService';
import { guardarSesionPendiente } from '../stores/sessionStore';
import { bloquearEscrituras, desbloquearEscrituras } from '../utils/escrituras';
import { clearRestTimerStorage } from '../utils/restTimerStorage';
import { clearAllTimedSetTimers } from '../utils/timedSetTimerStorage';
import { clearReady } from '../utils/routineImport/readyRoutine';
import { recargarApp } from '../utils/recargar';
import { logger } from './logger';

/** @returns {Promise<{ estado: 'borrado'|'sin-copia'|'sin-descarga'|'fallo', error?: string }>} */
export const borrarTodo = async () => {
  let listo = false;
  try {
    await guardarSesionPendiente(); // la sesión en curso entra en la copia
    bloquearEscrituras(); // nada de lo que está en memoria vuelve a escribirse encima
    const copia = await createAutoBackup('pre-reset');
    if (!copia.success) return { estado: 'sin-copia', error: copia.error };
    try { await downloadBackupAsFile(); } catch (e) { return { estado: 'sin-descarga', error: String(e) }; }
    await clearAllData(); // una sola transacción: o se borra todo o nada
    await db.settings.put({ key: 'newDesign', value: true }); // se sigue en el diseño en que se estaba
    listo = true;
    clearReady(); // la rutina lista vive fuera de la base
    clearRestTimerStorage(); clearAllTimedSetTimers();
    recargarApp();
    return { estado: 'borrado' };
  } catch (e) {
    logger.error('Borrar todo falló', { error: String(e) });
    return { estado: 'fallo', error: String(e) };
  } finally {
    if (!listo) desbloquearEscrituras();
  }
};
