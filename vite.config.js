import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API = process.env.API_LOCAL || 'http://127.0.0.1:3890';

export default defineConfig({
  plugins: [react()],
  // En local, /api y /pago van al backend (en Netlify lo hace dist/_redirects).
  server: { port: 5173, proxy: { '/api': API, '/pago': API } },
  preview: { port: 4173, proxy: { '/api': API, '/pago': API } },
  build: { outDir: 'dist', sourcemap: false },
});
