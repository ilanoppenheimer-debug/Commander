import { db } from '../db/database';
import { logger } from './logger';
import { buildFilename } from '../utils/downloadNaming';
import { loadExerciseMeta, META_KEY } from '../constants/exerciseMetadata';
import { isExcludedSetting, stripExcludedSettings, sanitizeBackup } from './backupSecrets';
import { MARKS_TO_REPEAT } from './migrationMarks';
import { writeVerified } from '../utils/verifiedStorage';

const APP_VERSION = '14.1';
// Rotación por tipo (cada grupo rota por separado, para que una ráfaga de respaldos previos a un cambio no saque el de cierre de sesión):
//  - 'session': los de cierre de sesión (trigger 'session-completed')
//  - 'restore': las copias de antes de restaurar, aparte: las migraciones que corren al recargar no las sacan
//  - 'pre': todos los demás (antes de acciones, migraciones…)
const MAX_AUTO_BACKUPS = 7;
const GROUPS = { 'session-completed': 'session', 'pre-session-edit': 'edit', 'pre-restore': 'restore', 'pre-reset': 'reset' };
export const autoBackupGroup = (trigger) => GROUPS[trigger] || 'pre';
// Los de editar sesiones van aparte y son menos: corregir varias seguidas no empuja fuera a los demás, ni al revés.
const MAX_BY_GROUP = { session: MAX_AUTO_BACKUPS, pre: MAX_AUTO_BACKUPS, edit: 3, restore: 3, reset: 3 };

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

const isRow = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isList = (v) => Array.isArray(v) && v.every(isRow);
const absent = (v) => v === undefined || v === null;

// Se valida TODO antes de tocar la base. `history` y `routines` son obligatorias; el resto puede faltar (respaldos viejos).
const shapeError = (data) => {
  if (!isRow(data)) return 'Campos faltantes';
  for (const name of ['history', 'routines']) if (!isList(data[name])) return name === 'history' ? 'No trae el historial' : 'No trae las plantillas';
  for (const name of ['customExercises', 'settings', 'blocks', 'trash']) if (!absent(data[name]) && !isList(data[name])) return 'Tiene datos dañados';
  for (const name of ['exerciseMetadata', 'preferences']) if (!absent(data[name]) && !isRow(data[name])) return 'Tiene datos dañados';
  return null;
};

export const validateBackup = async (backupObj) => {
  if (!backupObj || typeof backupObj !== 'object') return { valid: false, error: 'Formato inválido' };
  if (!backupObj.version || !backupObj.data) return { valid: false, error: 'Campos faltantes' };
  const error = shapeError(backupObj.data);
  if (error) return { valid: false, error };

  const dataStr = JSON.stringify(backupObj.data);
  const expectedChecksum = await sha256(dataStr);
  if (backupObj.checksum && backupObj.checksum !== expectedChecksum) {
    return { valid: false, error: 'Checksum no coincide — archivo posiblemente corrupto' };
  }
  return { valid: true };
};

// Lo que un respaldo trae para localStorage (otro motor: fuera de la transacción). Cada escritura se comprueba releyendo.
// Devuelve `revert`, que deja todo como estaba y dice si de verdad quedó así; si algo no se pudo escribir, ya lo llamó y lanza.
const writeLocal = ({ exerciseMetadata, preferences }) => {
  const writes = [];
  if (!absent(exerciseMetadata)) writes.push([META_KEY, JSON.stringify(exerciseMetadata)]);
  if (!absent(preferences)) for (const [name, key] of Object.entries(PREF_KEYS)) writes.push([key, preferences[name] ?? null]);
  const done = [];
  const revert = () => done.reduceRight((ok, w) => w.revert() && ok, true);
  for (const [key, raw] of writes) {
    const w = writeVerified(key, raw);
    done.push(w);
    if (!w.ok) throw restoreError(new Error('Sin espacio en el teléfono'), revert());
  }
  return revert;
};
const restoreError = (cause, reverted) => Object.assign(cause instanceof Error ? cause : new Error(String(cause)), { aMedias: !reverted });

// Se queda lo del teléfono: las credenciales y el estado de Drive (backupSecrets) y la fecha del último respaldo en Drive
// (con la del respaldo, al recargar se subiría solo y la rotación de Drive podría borrar archivos antiguos).
const staysLocal = (r) => isExcludedSetting(r?.key) || r?.key === 'lastBackupDate';

// Escribe. No confirma, no copia y no recarga: eso es de services/restore.js, el único camino de la app.
export const restoreFromBackup = async (backupObj) => {
  const validation = await validateBackup(backupObj);
  if (!validation.valid) throw new Error(validation.error);

  const { history, routines, customExercises, settings, blocks, trash } = backupObj.data;
  // Una tabla que el respaldo no trae (respaldos viejos) se deja como está; una que trae la REEMPLAZA.
  const has = (v) => Array.isArray(v);

  const revertLocal = writeLocal(backupObj.data);
  try {
    await db.transaction('rw', db.history, db.routines, db.customExercises, db.settings, db.blocks, db.trash, async () => {
      await db.history.clear();
      await db.history.bulkPut(history);
      await db.routines.clear();
      await db.routines.bulkPut(routines);
      if (has(customExercises)) { await db.customExercises.clear(); await db.customExercises.bulkPut(customExercises); }
      if (has(blocks)) { await db.blocks.clear(); await db.blocks.bulkPut(blocks); }
      if (has(trash)) { await db.trash.clear(); await db.trash.bulkPut(trash); }
      if (has(settings)) {
        const local = (await db.settings.toArray()).filter(staysLocal);
        await db.settings.clear();
        await db.settings.bulkPut(settings.filter((r) => !staysLocal(r)));
        if (local.length) await db.settings.bulkPut(local);
      } else {
        // Las preferencias del teléfono se quedan, pero las migraciones tienen que repasar lo restaurado.
        await db.settings.bulkDelete([...MARKS_TO_REPEAT]);
      }
    });
  } catch (e) {
    throw restoreError(e, revertLocal());
  }

  logger.info('Backup restored', {
    historySessions: history.length,
    blocksRestored: has(blocks) ? blocks.length : 'not in backup — left intact',
    trashRestored: has(trash) ? trash.length : 'not in backup — left intact',
    settingsRestored: has(settings),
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

// `conservar`: id que la rotación no puede borrar (el respaldo que se está restaurando). La copia recién hecha tampoco.
export const createAutoBackup = async (trigger = 'manual', { conservar } = {}) => {
  try {
    const snapshot = await createBackup();
    const entry = { ...snapshot, trigger, createdAt: new Date().toISOString() };
    const id = await db.backups.add(entry);

    const all = await db.backups.orderBy('createdAt').toArray();
    const toDelete = [];
    for (const [group, max] of Object.entries(MAX_BY_GROUP)) {
      const mine = all.filter((b) => autoBackupGroup(b.trigger) === group);
      if (mine.length > max) toDelete.push(...mine.filter((b) => b.id !== id && b.id !== conservar).slice(0, mine.length - max));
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
