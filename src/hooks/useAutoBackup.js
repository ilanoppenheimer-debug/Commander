import { useEffect } from 'react';
import { getSetting } from '../db/repository';
import { createBackup } from '../services/backupService';
import { isSignedIn, performDriveBackup } from '../services/googleDriveService';
import { logger } from '../services/logger';

// Backup automático a Drive al abrir la app (una vez por día). SOLO MOVIDO desde AppMain, sin cambios: el flujo de Drive está
// fuera del alcance de este refactor.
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
      } catch { /* non-blocking */ }
    })();
  }, [isMigrating]);
}
