import { db } from '../db/database';
import { logger } from './logger';
import { buildFilename } from '../utils/downloadNaming';
import { loadExerciseMeta, replaceAllExerciseMeta } from '../constants/exerciseMetadata';
import { isExcludedSetting, stripExcludedSettings, sanitizeBackup } from './backupSecrets';

const APP_VERSION = '14.1';
// Rotación por tipo (cada grupo rota por separado, para que una ráfaga de respaldos previos a un cambio no saque el de cierre de sesión):
//  - 'session': los de cierre de sesión (trigger 'session-completed')
//  - 'pre': todos los demás (antes de acciones, migraciones, restaurar…)
const MAX_AUTO_BACKUPS = 7;
export const autoBackupGroup = (trigger) => (trigger === 'session-completed' ? 'session' : trigger === 'pre-session-edit' ? 'edit' : 'pre');
// Los de editar sesiones van aparte y son menos: corregir varias seguidas no empuja fuera a los demás, ni al revés.
const MAX_BY_GROUP = { session: MAX_AUTO_BACKUPS, pre: MAX_AUTO_BACKUPS, edit: 3 };

// localStorage preferences worth carrying across devices — small, user-set, and cheap
// to snapshot as plain strings. Mirrors key names owned by their respective modules
// (constants/exerciseMetadata.js's SORT_1RM_KEY, components/keypad/SecondsNumPad.jsx's
// UNIT_PREF_KEY, features/AdvancedTimer.jsx's CORNER_KEY) — read directly here rather
// than importing those UI modules into this service layer. Deliberately excluded:
// in-progress timer state (ironcmdr_active_timer, the per-set TimedSetRow timer keys —
// device-local, tied to a live clock, meaningless to transplant) and migration-flag
// keys (replaying them on a device that hasn't run that migration would make it skip
// work it still needs).
const PREF_KEYS = {
  sort1RM: 'ironCmdrExMeta1RMSort',
  secondsPadUnit: 'ironcmdr_seconds_pad_unit',
  timerCorner: 'timerCorner',
};

const readPreferences = () => {
  const prefs = {};
  for (const [name, key] of Object.entries(PREF_KEYS)) {
    prefs[name] = localStorage.getItem(key);
  }
  return prefs;
};

const sha256 = async (str) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
};

export const createBackup = async () => {
  const [history, routines, customExercises, allSettings, logs, blocks, trash] = await Promise.all([
    db.history.toArray(),
    db.routines.toArray(),
    db.customExercises.toArray(),
    db.settings.toArray(),
    db.logs.orderBy('_id').reverse().limit(200).toArray(),
    db.blocks.toArray(),
    db.trash.toArray(),
  ]);

  // Sin credenciales ni estado de conexión de este teléfono (googleToken, etc.): ver backupSecrets.js.
  const settings = stripExcludedSettings(allSettings);
  const data = {
    history, routines, customExercises, settings, logs, blocks, trash,
    exerciseMetadata: loadExerciseMeta(),
    preferences: readPreferences(),
  };
  const dataStr = JSON.stringify(data);
  const checksum = await sha256(dataStr);

  return {
    version: 1,
    appVersion: APP_VERSION,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    counts: {
      history: history.length,
      routines: routines.length,
      customExercises: customExercises.length,
      blocks: blocks.length,
      trash: trash.length,
    },
    checksum,
    data,
  };
};

export const validateBackup = async (backupObj) => {
  if (!backupObj || typeof backupObj !== 'object') return { valid: false, error: 'Formato inválido' };
  if (!backupObj.version || !backupObj.data) return { valid: false, error: 'Campos faltantes' };

  const dataStr = JSON.stringify(backupObj.data);
  const expectedChecksum = await sha256(dataStr);
  if (backupObj.checksum && backupObj.checksum !== expectedChecksum) {
    return { valid: false, error: 'Checksum no coincide — archivo posiblemente corrupto' };
  }
  return { valid: true };
};

export const restoreFromBackup = async (backupObj) => {
  const validation = await validateBackup(backupObj);
  if (!validation.valid) throw new Error(validation.error);

  const { history, routines, customExercises, settings, blocks, trash, exerciseMetadata, preferences } = backupObj.data;
  const hasBlocks = Array.isArray(blocks);
  // Igual que blocks: un backup viejo (sin papelera) deja la papelera actual intacta; uno con papelera la REEMPLAZA.
  const hasTrash = Array.isArray(trash);
  // Old backups (pre- this change) omit these — leave localStorage untouched in that
  // case, same non-destructive-fallback precedent as hasBlocks above for pre-14.2.
  const hasExerciseMetadata = exerciseMetadata != null && typeof exerciseMetadata === 'object';
  const hasPreferences = preferences != null && typeof preferences === 'object';

  await db.transaction('rw', db.history, db.routines, db.customExercises, db.settings, db.blocks, db.trash, async () => {
    // El token de Drive y el estado de conexión de ESTE teléfono no se pisan ni se borran: se guardan antes del clear() y se
    // vuelven a poner. Los de un respaldo (los viejos aún los traen) se ignoran.
    const localKept = (await db.settings.toArray()).filter((r) => isExcludedSetting(r?.key));
    await Promise.all([
      db.history.clear(),
      db.routines.clear(),
      db.customExercises.clear(),
      db.settings.clear(),
      // Old backups (pre-14.2) omit blocks — leave db.blocks intact in that case.
      ...(hasBlocks ? [db.blocks.clear()] : []),
      ...(hasTrash ? [db.trash.clear()] : []),
    ]);
    if (Array.isArray(history)) await db.history.bulkPut(history);
    if (Array.isArray(routines)) await db.routines.bulkPut(routines);
    if (Array.isArray(customExercises)) await db.customExercises.bulkPut(customExercises);
    if (Array.isArray(settings)) await db.settings.bulkPut(stripExcludedSettings(settings));
    if (localKept.length) await db.settings.bulkPut(localKept);
    if (hasBlocks) await db.blocks.bulkPut(blocks);
    if (hasTrash) await db.trash.bulkPut(trash);
  });

  // localStorage isn't part of the Dexie transaction above (different storage engine) —
  // restore = return to the snapshot, so a present field fully REPLACES the target's
  // current value (never merges), same as Dexie's clear()+bulkPut() for everything else.
  if (hasExerciseMetadata) replaceAllExerciseMeta(exerciseMetadata);
  if (hasPreferences) {
    for (const [name, key] of Object.entries(PREF_KEYS)) {
      const value = preferences[name];
      try {
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch { /* non-blocking */ }
    }
  }

  logger.info('Backup restored', {
    historySessions: history?.length || 0,
    blocksRestored: hasBlocks ? blocks.length : 'not in backup — left intact',
    trashRestored: hasTrash ? trash.length : 'not in backup — left intact',
    exerciseMetadataRestored: hasExerciseMetadata,
    preferencesRestored: hasPreferences,
    timestamp: backupObj.timestamp,
  });
};

export const downloadBackupAsFile = async () => {
  const backup = await createBackup();
  const json = JSON.stringify(backup, null, 2);
  const filename = buildFilename('backup', '', 'json');
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
};

export const parseBackupFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        resolve(JSON.parse(e.target.result));
      } catch {
        reject(new Error('JSON inválido'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo'));
    reader.readAsText(file);
  });

// ── Auto-backups (stored in Dexie backups table) ───────────────────────────

export const createAutoBackup = async (trigger = 'manual') => {
  try {
    const snapshot = await createBackup();
    const entry = { ...snapshot, trigger, createdAt: new Date().toISOString() };
    const id = await db.backups.add(entry);

    const all = await db.backups.orderBy('createdAt').toArray();
    const toDelete = [];
    for (const [group, max] of Object.entries(MAX_BY_GROUP)) {
      const mine = all.filter((b) => autoBackupGroup(b.trigger) === group);
      if (mine.length > max) toDelete.push(...mine.slice(0, mine.length - max));
    }
    await Promise.all(toDelete.map(b => db.backups.delete(b.id)));

    logger.info('Auto-backup created', { trigger });
    return { success: true, id };
  } catch (e) {
    logger.error('Auto-backup failed', { error: String(e) });
    return { success: false, error: String(e) };
  }
};

export const listAutoBackups = () =>
  db.backups.orderBy('createdAt').reverse().toArray();

export const restoreFromAutoBackup = async (backupId) => {
  const entry = await db.backups.get(backupId);
  if (!entry) throw new Error('Respaldo no encontrado');
  await createAutoBackup('pre-restore');
  await restoreFromBackup(entry);
};

export const downloadAutoBackupAsFile = async (backup) => {
  const label = backup.trigger ? backup.trigger.replace(/-/g, '_') : 'auto';
  const filename = buildFilename(`backup_${label}`, '', 'json');
  // Los respaldos automáticos viejos (de antes de este cambio) pueden traer el token de Drive: el archivo sale sin él.
  const json = JSON.stringify(await sanitizeBackup(backup, sha256), null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
};
