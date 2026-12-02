import { useEffect } from 'react';
import { getSetting } from '../db/repository';
import { createBackup } from '../services/backupService';
import { isSignedIn, performDriveBackup } from '../services/googleDriveService';
import { logger } from '../services/logger';

// Backup automático a Drive al abrir la app (una vez por día), solo con la sesión de Drive vigente (isSignedIn): vencida (≈1 h) no
// se intenta y el estado lo dice en Ajustes → Backups.
export function useAutoBackup(isMigrating) {
  useEffect(() => {
    if (isMigrating) return;
    (async () => {
      try {
        const lastBackup = await getSetting('lastBackupDate');
        const oneDayMs = 24 * 60 * 60 * 1000;
        const needsBackup = !lastBackup || (Date.now() - new Date(lastBackup).getTime() > oneDayMs);
        if (needsBackup && await isSignedIn()) {
          const backup = await createBackup();
          await performDriveBackup(backup);
          logger.info('Auto-backup completed on app open');
        }
      } catch (e) {
        // No bloquea la app y sin aviso emergente: el servicio ya dejó el error en la línea de estado de Ajustes → Backups y en Logs.
        logger.warn('Auto-backup a Drive falló', { code: e?.code ?? null });
      }
    })();
  }, [isMigrating]);
}
