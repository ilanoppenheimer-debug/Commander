// Qué claves de `settings` NO viajan en un respaldo (ni se restauran). PURO.
//
// 1) Credenciales: lo que da acceso a una cuenta. Un respaldo se descarga, se sube a Drive y se comparte: no puede llevar secretos.
//    · googleToken  → access_token de Google Drive (OAuth, dura ≈1 h) y el correo asociado.
//    · cualquier clave que por su nombre parezca una credencial (token, secret, password, api key, bearer, authorization):
//      defensa en profundidad para claves futuras; tests/backupCredentials.test.js además exige clasificar cada clave nueva.
// 2) Estado de conexión de ESTE teléfono (no son secretos): describen la conexión a Drive de este dispositivo. Traerlos de otro
//    respaldo daría estados falsos (un error o un intento "interrumpido" que no son de aquí, una carpeta de otra cuenta).
//    · googleFolderId, lastBackupDriveId, driveLastError, driveSignInPending.
// Al restaurar, estas claves se IGNORAN en el respaldo y las del teléfono se CONSERVAN tal cual (no se pisan ni se borran).
export const SECRET_SETTING_KEYS = Object.freeze(['googleToken']);
export const SECRET_KEY_PATTERN = /token|secret|passw|credential|api[-_]?key|bearer|authorization/i;
export const DEVICE_ONLY_SETTING_KEYS = Object.freeze(['googleFolderId', 'lastBackupDriveId', 'driveLastError', 'driveSignInPending']);

export const isSecretSetting = (key) => SECRET_SETTING_KEYS.includes(key) || SECRET_KEY_PATTERN.test(String(key ?? ''));
export const isExcludedSetting = (key) => isSecretSetting(key) || DEVICE_ONLY_SETTING_KEYS.includes(key);

export const stripExcludedSettings = (rows) => (Array.isArray(rows) ? rows.filter((r) => !isExcludedSetting(r?.key)) : rows);

// Copia de un respaldo SIN esas claves y con el checksum recalculado: para respaldos viejos (automáticos ya guardados en el teléfono)
// que se descargan como archivo. `sha256` se inyecta (vive en backupService).
export const sanitizeBackup = async (backup, sha256) => {
  const settings = backup?.data?.settings;
  if (!Array.isArray(settings) || !settings.some((r) => isExcludedSetting(r?.key))) return backup;
  const data = { ...backup.data, settings: stripExcludedSettings(settings) };
  const out = { ...backup, data };
  if (backup.checksum) out.checksum = await sha256(JSON.stringify(data));
  return out;
};
