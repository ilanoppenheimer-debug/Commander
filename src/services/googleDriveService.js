import { getSetting, setSetting, deleteSetting } from '../db/repository';
import { logger } from './logger';
import { DriveError, DRIVE_MESSAGES, DRIVE_HINTS, driveErrorFromGis, driveErrorFromHttp } from './driveErrors';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER_NAME = 'Iron Commander Backups';

// Nada de esto puede dejar un spinner para siempre: cada espera tiene su tope.
export const GIS_LOAD_TIMEOUT_MS = 15_000;
export const POPUP_TIMEOUT_MS = 120_000;
export const STALE_UPLOAD_DAYS = 7;

// ── Google Identity Services loader ─────────────────────────────────────────
// Una sola carga en curso a la vez; si falla o se agota el tiempo se limpia para que el reintento cargue de nuevo.
let _gisLoading = null;
const hasGIS = () => !!window.google?.accounts?.oauth2;

const loadGIS = () => {
  if (hasGIS()) return Promise.resolve();
  if (_gisLoading) return _gisLoading;
  _gisLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    let timer = null;
    const fail = (err) => { clearTimeout(timer); _gisLoading = null; s.remove(); reject(err); };
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => { clearTimeout(timer); hasGIS() ? resolve() : fail(new DriveError('script_load', DRIVE_MESSAGES.script_load)); };
    s.onerror = () => fail(new DriveError('script_load', DRIVE_MESSAGES.script_load));
    timer = setTimeout(() => fail(new DriveError('script_timeout', DRIVE_MESSAGES.script_timeout)), GIS_LOAD_TIMEOUT_MS);
    document.head.appendChild(s);
  });
  return _gisLoading;
};

// Se llama al mostrar una pantalla que va a pedir el inicio de sesión: así el script ya está cargado cuando llega el toque del
// usuario (el navegador solo permite abrir el popup poco después de un gesto; cargar el script ahí podría gastar ese margen).
export const preloadGoogleAuth = () => { if (CLIENT_ID) loadGIS().catch(() => {}); };

// ── Estado y último error (visibles en Ajustes → Datos) ────────────────────
export const recordDriveFailure = async (e, where) => {
  const code = e?.code || 'unknown';
  const message = e instanceof DriveError ? e.message : `No se pudo completar la acción con Drive${e?.message ? ` (${e.message})` : ''}.`;
  logger.warn('Drive: falló', { where, code, status: e?.status ?? null, detail: e?.detail ?? e?.message ?? null });
  try { await setSetting('driveLastError', { at: new Date().toISOString(), code, message, ...(DRIVE_HINTS[code] ? { hint: DRIVE_HINTS[code] } : {}), where }); } catch { /* el registro nunca lanza */ }
};
const clearDriveFailure = () => deleteSetting('driveLastError').catch(() => {});

// ── Token management ─────────────────────────────────────────────────────────
const getStoredToken = () => getSetting('googleToken');

const getToken = async () => {
  const stored = await getStoredToken();
  if (!stored) return null;
  if (Date.now() < stored.expiresAt - 60_000) return stored.access_token;
  return null; // expired
};

const saveToken = (token, email = null) =>
  setSetting('googleToken', {
    access_token: token.access_token,
    expiresAt: Date.now() + (token.expires_in || 3600) * 1000,
    email: token.email || email || null,
  });

// Drive rechazó el token (401): se conserva el registro (para mostrar "sesión vencida") pero ya no vale.
const markTokenExpired = async () => {
  const stored = await getStoredToken().catch(() => null);
  if (stored) await setSetting('googleToken', { ...stored, expiresAt: 0 }).catch(() => {});
};

// 'disconnected' (nunca se conectó o se desconectó) | 'connected' (token vigente) | 'expired' (hubo sesión y venció: hay que reconectar).
// El token dura ~1 h y en web no hay renovación silenciosa: expired es un estado normal, no un error.
export const getDriveStatus = async () => {
  const [stored, lastUploadAt, lastError] = await Promise.all([
    getStoredToken().catch(() => null), getSetting('lastBackupDate').catch(() => null), getSetting('driveLastError').catch(() => null),
  ]);
  const state = !stored?.access_token ? 'disconnected' : (Date.now() < stored.expiresAt - 60_000 ? 'connected' : 'expired');
  const daysSinceUpload = lastUploadAt ? Math.floor((Date.now() - new Date(lastUploadAt).getTime()) / 86_400_000) : null;
  const failedSinceUpload = !!lastError && (!lastUploadAt || new Date(lastError.at) > new Date(lastUploadAt));
  const needsAttention = state !== 'disconnected' && (state === 'expired' || failedSinceUpload || daysSinceUpload === null || daysSinceUpload > STALE_UPLOAD_DAYS);
  return { state, email: stored?.email || null, lastUploadAt: lastUploadAt || null, daysSinceUpload, lastError: lastError || null, needsAttention };
};

// ── Auth ─────────────────────────────────────────────────────────────────────
export const initGoogleAuth = async () => {
  if (!CLIENT_ID) throw new DriveError('no_client_id', DRIVE_MESSAGES.no_client_id);
  await loadGIS();
};

// Un token client por intento: su callback y su error_callback cierran sobre el resolve/reject DE ESTE intento. (Antes el cliente se
// cacheaba y su callback quedaba atado a la promesa del primer intento: si ese no terminaba, los siguientes no se resolvían nunca.)
// error_callback recibe los fallos que no son de OAuth (popup bloqueado o cerrado); el temporizador cubre navegadores que no avisan.
const requestToken = () => new Promise((resolve, reject) => {
  let done = false;
  let timer = null;
  const finish = (fn, v) => { if (done) return; done = true; clearTimeout(timer); fn(v); };
  timer = setTimeout(() => finish(reject, new DriveError('no_response', DRIVE_MESSAGES.no_response)), POPUP_TIMEOUT_MS);
  try {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      // Sin error pero también sin token (respuesta vacía): no es una conexión; antes se daba por buena y no quedaba ningún mensaje.
      callback: (response) => (response?.error
        ? finish(reject, driveErrorFromGis(response.error, response.error_description))
        : response?.access_token
          ? finish(resolve, response)
          : finish(reject, new DriveError('not_completed', DRIVE_MESSAGES.not_completed, { detail: 'respuesta sin token' }))),
      error_callback: (err) => finish(reject, driveErrorFromGis(err?.type, err?.message)),
    });
    client.requestAccessToken({ prompt: '' });
  } catch (e) {
    finish(reject, new DriveError('google_error', `Google devolvió un error (${e?.message || 'desconocido'}).`, { detail: e?.message }));
  }
});

// El correo no viene en la respuesta del token de GIS; se pide aparte (about.get acepta drive.file, sin scopes nuevos).
// Mejor esfuerzo: si falla, el estado "conectado" no cambia.
const fetchEmail = async (accessToken) => {
  try {
    const res = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) return null;
    return (await res.json())?.user?.emailAddress || null;
  } catch { return null; }
};

// Marca de "intento en curso": si la página se recarga o el navegador la descarta mientras está abierta la ventana de Google (en
// Android pasa), la promesa se pierde sin error ni mensaje. La marca queda en la base y recoverInterruptedSignIn() la convierte
// en un mensaje al volver a Ajustes → Datos.
const PENDING_KEY = 'driveSignInPending';
let _signIn = null;

export const recoverInterruptedSignIn = async () => {
  if (_signIn) return false; // hay un intento vivo en esta página: no está interrumpido
  const pending = await getSetting(PENDING_KEY).catch(() => null);
  if (!pending) return false;
  await recordDriveFailure(new DriveError('interrupted', DRIVE_MESSAGES.not_completed, { detail: `intento iniciado ${pending.at} sin respuesta` }), 'signin');
  await deleteSetting(PENDING_KEY).catch(() => {});
  return true;
};

const attemptSignIn = async () => {
  let pendingWrite = null;
  try {
    await initGoogleAuth();
    // La marca se escribe sin esperarla: el popup se abre en el mismo instante (conserva el gesto del usuario).
    pendingWrite = setSetting(PENDING_KEY, { at: new Date().toISOString() }).catch(() => {});
    const response = await requestToken();
    try { await saveToken(response); } catch (e) { throw new DriveError('save_failed', DRIVE_MESSAGES.save_failed, { detail: e?.message }); }
    const email = await fetchEmail(response.access_token);
    if (email) await saveToken(response, email).catch(() => {});
    await clearDriveFailure();
    logger.info('Google Drive sign-in successful');
    return response.access_token;
  } catch (e) {
    await recordDriveFailure(e, 'signin');
    throw e;
  } finally {
    await pendingWrite; // que la marca ya esté escrita antes de borrarla
    await deleteSetting(PENDING_KEY).catch(() => {});
  }
};

// Dos llamadas seguidas comparten el intento en curso (un solo popup).
export const signInToGoogle = () => {
  if (_signIn) return _signIn;
  _signIn = attemptSignIn().finally(() => { _signIn = null; });
  return _signIn;
};

export const signOutFromGoogle = async () => {
  const stored = await getSetting('googleToken');
  if (stored?.access_token && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(stored.access_token);
  }
  await Promise.all([
    deleteSetting('googleToken'),
    deleteSetting('googleFolderId'),
    deleteSetting('driveLastError'),
  ]);
  logger.info('Google Drive signed out');
};

export const getSignedInEmail = async () => {
  const stored = await getSetting('googleToken');
  return stored?.email || null;
};

export const isSignedIn = async () => {
  const token = await getToken();
  return token !== null;
};

// ── Drive API helpers ────────────────────────────────────────────────────────
// Todo fallo de la API se tipifica, se registra (último error + Logs) y se relanza: nada se traga. Un 401 deja el estado en "vencida".
const driveRequest = async (url, options = {}) => {
  let err = null;
  const token = await getToken();
  if (!token) {
    const stored = await getStoredToken().catch(() => null);
    err = stored ? new DriveError('auth_expired', DRIVE_MESSAGES.auth_expired) : new DriveError('not_connected', DRIVE_MESSAGES.not_connected);
  } else {
    let res = null;
    try {
      res = await fetch(url, { ...options, headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` } });
    } catch (e) {
      err = new DriveError('network', DRIVE_MESSAGES.network, { detail: e?.message });
    }
    if (res && res.ok) return res;
    if (res) {
      const body = await res.json().catch(() => ({}));
      err = driveErrorFromHttp(res.status, body);
      if (err.code === 'auth_expired') await markTokenExpired();
    }
  }
  await recordDriveFailure(err, 'api');
  throw err;
};

export const ensureBackupFolder = async () => {
  const cached = await getSetting('googleFolderId');
  if (cached) return cached;

  const res = await driveRequest(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&orderBy=createdTime&fields=files(id,createdTime)&pageSize=100`
  );
  const data = await res.json();

  // Teléfono nuevo / caché vacía: se reusa la carpeta existente (con drive.file solo se ven las que creó esta app).
  // Si hay varias, la más antigua (la original); se ordena también aquí, sin depender de que Drive respete orderBy.
  if (data.files?.length > 0) {
    const oldest = [...data.files].sort((a, b) => String(a.createdTime ?? '9').localeCompare(String(b.createdTime ?? '9')))[0];
    await setSetting('googleFolderId', oldest.id);
    return oldest.id;
  }

  const createRes = await driveRequest(
    'https://www.googleapis.com/drive/v3/files',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  const folder = await createRes.json();
  await setSetting('googleFolderId', folder.id);
  return folder.id;
};

// La carpeta se cachea (googleFolderId). Si se borró en Drive, la primera operación da 404: se limpia la caché y se reintenta UNA vez
// con una carpeta nueva (antes todas las subidas fallaban para siempre). Una carpeta en la papelera no da 404 y no se detecta aquí.
const withBackupFolder = async (fn) => {
  const cachedBefore = await getSetting('googleFolderId');
  const folderId = await ensureBackupFolder();
  try {
    return await fn(folderId);
  } catch (e) {
    if (e?.code === 'not_found' && cachedBefore) {
      await deleteSetting('googleFolderId');
      return fn(await ensureBackupFolder());
    }
    throw e;
  }
};

export const uploadBackup = (jsonString, filename) => withBackupFolder(async (folderId) => {
  const metadata = { name: filename, parents: [folderId] };
  const boundary = '-------314159265358979323846';
  const body = [
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(metadata)}`,
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${jsonString}`,
    `--${boundary}--`,
  ].join('\r\n');

  const res = await driveRequest(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,createdTime',
    {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary="${boundary}"` },
      body,
    }
  );
  const file = await res.json();
  await setSetting('lastBackupDate', new Date().toISOString());
  await setSetting('lastBackupDriveId', file.id);
  await clearDriveFailure();
  logger.info('Backup uploaded to Drive', { fileId: file.id, filename });
  return file;
});

export const listBackups = () => withBackupFolder(async (folderId) => {
  const res = await driveRequest(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`'${folderId}' in parents and trashed=false`)}&orderBy=createdTime desc&fields=files(id,name,size,createdTime)&pageSize=50`
  );
  const data = await res.json();
  return data.files || [];
});

export const downloadBackupFromDrive = async (fileId) => {
  const res = await driveRequest(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`
  );
  const text = await res.text();
  return JSON.parse(text);
};

export const deleteBackupFromDrive = async (fileId) => {
  await driveRequest(
    `https://www.googleapis.com/drive/v3/files/${fileId}`,
    { method: 'DELETE' }
  );
};

// ── Rotation policy ───────────────────────────────────────────────────────────
export const applyRotationPolicy = async (files) => {
  const now = new Date();

  const keepIds = new Set();
  const byDate = [...files].sort((a, b) =>
    new Date(b.createdTime) - new Date(a.createdTime)
  );

  // Keep last 7 daily backups
  const seenDays = new Set();
  for (const f of byDate) {
    const day = f.createdTime.slice(0, 10);
    if (seenDays.size < 7 && !seenDays.has(day)) {
      seenDays.add(day);
      keepIds.add(f.id);
    }
  }

  // Keep last 4 weekly backups (last Monday of each week)
  const seenWeeks = new Set();
  for (const f of byDate) {
    const d = new Date(f.createdTime);
    const week = `${d.getFullYear()}-W${String(Math.ceil(d.getDate() / 7)).padStart(2, '0')}`;
    if (seenWeeks.size < 4 && !seenWeeks.has(week)) {
      seenWeeks.add(week);
      keepIds.add(f.id);
    }
  }

  // Keep last 6 monthly backups
  const seenMonths = new Set();
  for (const f of byDate) {
    const month = f.createdTime.slice(0, 7);
    if (seenMonths.size < 6 && !seenMonths.has(month)) {
      seenMonths.add(month);
      keepIds.add(f.id);
    }
  }

  const toDelete = files.filter(f => !keepIds.has(f.id));
  for (const f of toDelete) {
    try { await deleteBackupFromDrive(f.id); } catch { /* best-effort */ }
  }

  return { kept: keepIds.size, deleted: toDelete.length };
};

// ── High-level backup entrypoint ─────────────────────────────────────────────
export const SIN_DATOS = 'No hay datos que respaldar';
// La rotación deja solo el más nuevo de cada día: un respaldo vacío borraría el bueno. Vacío = sin sesiones ni plantillas.
const sinDatos = (b) => Array.isArray(b?.data?.history) && Array.isArray(b?.data?.routines) && !b.data.history.length && !b.data.routines.length;

/** Sube y rota. Con un respaldo vacío no toca nada (ni Drive ni la fecha del último respaldo) y devuelve null. */
export const performDriveBackup = async (backupObj) => {
  if (sinDatos(backupObj)) { logger.info('Drive: respaldo vacío, no se sube'); return null; }
  const json = JSON.stringify(backupObj);
  const date = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '');
  const filename = `iron-cmdr-backup-${date}.json`;

  const file = await uploadBackup(json, filename);

  try {
    const files = await listBackups();
    await applyRotationPolicy(files);
  } catch (e) {
    // rotation failure is non-critical (queda en Logs; el respaldo ya se subió)
    logger.warn('Drive: falló la rotación de respaldos', { code: e?.code ?? null });
  }

  return file;
};
