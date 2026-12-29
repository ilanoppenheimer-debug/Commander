// Errores de Google Drive / Google Identity Services con código estable y mensaje listo para mostrar (español de Chile).
// El código técnico va entre paréntesis solo cuando el mensaje es genérico, para poder diagnosticar sin consola.
import { useDesignStore } from '../stores/designStore';

export class DriveError extends Error {
  constructor(code, message, { status = null, detail = null } = {}) {
    super(message);
    this.name = 'DriveError';
    this.code = code;
    this.status = status;
    this.detail = detail;
  }
}

export const DRIVE_MESSAGES = {
  popup_failed_to_open: 'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo de nuevo.',
  popup_closed: 'Cerraste o cancelaste la ventana de Google.',
  not_completed: 'No se completó la conexión con Google. Inténtalo de nuevo.',
  access_denied: 'Sin permiso para usar tu Drive.',
  script_load: 'No se pudo cargar Google. Revisa tu conexión o el bloqueador de contenido.',
  script_timeout: 'Google está tardando demasiado en cargar. Inténtalo de nuevo.',
  no_response: 'Google no respondió. Inténtalo de nuevo.',
  save_failed: 'Google te conectó, pero no se pudo guardar la sesión. Inténtalo de nuevo.',
  no_client_id: 'Falta configurar el acceso a Google Drive en esta versión de la app.',
  // «Diseño nuevo» no tiene la pestaña «Datos».
  get not_connected() { return useDesignStore.getState().newDesign ? 'Drive no está conectado. Conéctalo en Ajustes.' : 'Drive no está conectado. Conéctalo en Ajustes → Datos.'; },
  auth_expired: 'Tu sesión de Drive venció. Toca Reconectar.',
  forbidden: 'Drive rechazó el permiso para esta acción.',
  quota: 'Tu Drive no tiene espacio disponible.',
  not_found: 'No se encontró el archivo o la carpeta en tu Drive.',
  network: 'Sin conexión con Drive. Revisa tu internet.',
};

// Detalle que solo va en la línea fija «Último error de Drive» (en el aviso emergente sobra).
export const DRIVE_HINTS = {
  popup_closed: 'Si viste un error en la ventana (p. ej. origin_mismatch), anótalo.',
};

// Códigos que Google entrega en callback({ error }) o en error_callback({ type }).
const GIS_CODE_TO_KEY = {
  popup_failed_to_open: 'popup_failed_to_open',
  popup_closed: 'popup_closed',
  popup_closed_by_user: 'popup_closed', // nombre antiguo del mismo caso
  access_denied: 'access_denied',
};

export const driveErrorFromGis = (code, description) => {
  const key = GIS_CODE_TO_KEY[code];
  if (key) return new DriveError(key, DRIVE_MESSAGES[key], { detail: code });
  const c = code || 'desconocido';
  return new DriveError('google_error', `Google devolvió un error (${c}).`, { detail: description || c });
};

export const driveErrorFromHttp = (status, body) => {
  const msg = body?.error?.message || null;
  const reason = body?.error?.errors?.[0]?.reason || body?.error?.status || '';
  if (status === 401) return new DriveError('auth_expired', DRIVE_MESSAGES.auth_expired, { status, detail: msg });
  if (status === 403) {
    if (/storageQuota|quota/i.test(reason) || /quota/i.test(msg || '')) return new DriveError('quota', DRIVE_MESSAGES.quota, { status, detail: msg });
    return new DriveError('forbidden', DRIVE_MESSAGES.forbidden + (msg ? ` (${msg})` : ''), { status, detail: msg });
  }
  if (status === 404) return new DriveError('not_found', DRIVE_MESSAGES.not_found, { status, detail: msg });
  return new DriveError('http', `Drive respondió con un error (${status})${msg ? `: ${msg}` : ''}.`, { status, detail: msg });
};

// Mensaje para mostrar de cualquier error (los que no son DriveError se muestran genéricos, sin "Error: Error:").
export const userMessage = (e) => (e instanceof DriveError ? (e.message || DRIVE_MESSAGES.not_completed) : (e?.message ? `No se pudo completar la acción con Drive (${e.message}).` : 'No se pudo completar la acción con Drive.'));
