import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  // Commit corto del build (Vercel lo entrega en VERCEL_GIT_COMMIT_SHA); «dev» en local.
  define: { __APP_COMMIT__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7) || 'dev') },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
