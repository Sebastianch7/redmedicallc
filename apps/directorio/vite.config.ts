import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  // Ruta donde se sirve la app. "/" en local; detrás de un único dominio
  // (docker-compose.ngrok.yml) cada app va en su carpeta, ej. "/portal/".
  base: process.env.VITE_BASE || '/',
  // Un solo .env en la raíz del monorepo para las 4 apps — evita la
  // duplicación de credenciales que hoy vive copiada en los 4 HTML legacy.
  envDir: fileURLToPath(new URL('../..', import.meta.url)),
  // Puerto fijo en `pnpm dev`: los enlaces entre apps (VITE_PORTAL_URL, etc. en .env)
  // apuntan a localhost:<puerto> y no pueden depender del orden en que arrancan.
  server: { port: 5175, strictPort: true },
})
