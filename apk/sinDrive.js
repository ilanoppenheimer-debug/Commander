// Reemplazo de services/googleDriveService.js en el APK de prueba: sin red, sin client ID. Nada conecta ni sube.
export const GIS_LOAD_TIMEOUT_MS = 0;
export const POPUP_TIMEOUT_MS = 0;
export const STALE_UPLOAD_DAYS = 7;
export const SIN_DATOS = 'No hay datos que respaldar';

const noVa = async () => { throw new Error('Drive no va en la app de prueba'); };

export const preloadGoogleAuth = () => {};
export const recordDriveFailure = async () => {};
export const getDriveStatus = async () => ({ state: 'disconnected', needsAttention: false, lastUploadAt: null, daysSinceUpload: null, lastError: null });
export const initGoogleAuth = noVa;
export const recoverInterruptedSignIn = async () => {};
export const signInToGoogle = noVa;
export const signOutFromGoogle = async () => {};
export const getSignedInEmail = async () => null;
export const isSignedIn = async () => false;
export const ensureBackupFolder = noVa;
export const uploadBackup = noVa;
export const listBackups = noVa;
export const downloadBackupFromDrive = noVa;
export const deleteBackupFromDrive = noVa;
export const applyRotationPolicy = noVa;
export const performDriveBackup = noVa;
