import { useState } from 'react';
import { useConfirm } from '../components/ui/ConfirmDialog';
import { downloadBackupFromDrive } from '../services/googleDriveService';
import { DriveError } from '../services/driveErrors';
import { parseBackupFile, downloadBackupAsFile, downloadAutoBackupAsFile } from '../services/backupService';
import { restaurar } from '../services/restore';
import { db } from '../db/database';

// Restaurar desde la interfaz (los dos diseños): services/restore hace el trabajo; acá van la confirmación y los avisos.
// `contenido(datos)`: cómo se muestra la comparación (sin él, el texto). `alFallar`: se canceló o falló y la pantalla sigue.
export function useRestaurar({ showNotify, contenido, alFallar }) {
  const confirm = useConfirm();
  // Qué se está restaurando (id de Drive, id del automático o 'archivo'): una a la vez.
  const [restaurando, setRestaurando] = useState(null);
  const [escribiendo, setEscribiendo] = useState(false); // ya confirmada: la pantalla queda bloqueada hasta recargar

  const descargarAhora = async () => {
    try {
      const filename = await downloadBackupAsFile();
      showNotify?.(`Descargado: ${filename}`, 'success');
    } catch (e) {
      showNotify?.('Error: ' + String(e), 'error');
    }
  };

  const avisarSinCopia = async () => {
    const descargar = await confirm({
      title: 'Respaldo sin restaurar',
      message: 'No se pudo guardar la copia. No se cambió nada.',
      confirmLabel: 'Descargar un respaldo',
      cancelLabel: 'Cerrar',
    });
    if (descargar) await descargarAhora();
  };

  const avisarAMedias = async (copiaId) => {
    const descargar = await confirm({
      title: 'Restauración incompleta',
      message: 'No se pudo restaurar todo. La copia de antes de restaurar está en Respaldos automáticos.',
      confirmLabel: 'Descargar la copia',
      cancelLabel: 'Cerrar',
    });
    if (descargar) await downloadAutoBackupAsFile(await db.backups.get(copiaId));
  };

  const desde = async (origen, leer, { conservar } = {}) => {
    if (restaurando) return;
    setRestaurando(origen);
    let recarga = false;
    try {
      const r = await restaurar({
        leer,
        conservar,
        confirmar: (message, datos) => confirm({ title: '¿Restaurar este respaldo?', message, contenido: contenido?.(datos), confirmLabel: 'Restaurar', danger: true }),
        alEscribir: () => setEscribiendo(true),
      });
      recarga = r.estado === 'restaurado';
      if (!recarga) setEscribiendo(false);
      if (r.estado === 'invalido') showNotify?.(`Ese respaldo no sirve: ${r.error}. No se cambió nada.`, 'error');
      if (r.estado === 'fallo') showNotify?.('No se pudo restaurar. No se cambió nada.', 'error');
      if (r.estado === 'sin-copia') await avisarSinCopia();
      if (r.estado === 'a-medias') await avisarAMedias(r.copiaId);
    } catch (e) {
      showNotify?.('Error restaurando: ' + (e instanceof DriveError ? e.message : (e?.message ?? String(e))), 'error');
    } finally {
      if (!recarga) { setEscribiendo(false); setRestaurando(null); Promise.resolve(alFallar?.()).catch(() => {}); }
    }
  };

  return {
    restaurando,
    escribiendo,
    desdeDrive: (fileId) => desde(fileId, () => downloadBackupFromDrive(fileId)),
    desdeArchivo: (file) => desde('archivo', () => parseBackupFile(file)),
    desdeAutomatico: (backup) => desde(backup.id, async () => {
      const entry = await db.backups.get(backup.id);
      if (!entry) throw new Error('Respaldo no encontrado');
      return entry;
    }, { conservar: backup.id }),
  };
}
