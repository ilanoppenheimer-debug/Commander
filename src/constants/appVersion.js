// Commit corto del build, para saber qué versión corre (Ajustes → Datos). Lo inyecta `define` en vite.config.js desde
// VERCEL_GIT_COMMIT_SHA; en local y en tests (vitest no lee vite.config.js) queda «dev».
export const APP_VERSION = typeof __APP_COMMIT__ !== 'undefined' && __APP_COMMIT__ ? __APP_COMMIT__ : 'dev';
