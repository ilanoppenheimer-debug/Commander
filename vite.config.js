import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// APK de prueba: el servicio de Drive se cambia por uno vacío, así el paquete no trae ni su código ni su client ID.
const sinDrive = {
  name: 'sin-drive',
  enforce: 'pre',
  resolveId: (id) => (/(^|\/)googleDriveService(\.js)?$/.test(id) ? path.resolve(__dirname, './apk/sinDrive.js') : null),
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'apk' ? [sinDrive] : [])],
  // Commit corto del build (Vercel lo entrega en VERCEL_GIT_COMMIT_SHA); «dev» en local.
  define: {
    __APP_COMMIT__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || '').slice(0, 7) || 'dev'),
    __APK__: JSON.stringify(mode === 'apk'),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
