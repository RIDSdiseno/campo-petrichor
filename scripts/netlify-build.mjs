// Build para Netlify:
//  · con BACKEND_URL → versión real: la API vive en Railway y /api y /pago se reenvían a ella.
//  · sin BACKEND_URL → versión de DEMOSTRACIÓN: datos de ejemplo dentro del sitio, sin backend (no se guarda nada).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const run = (cmd, env = {}) => execSync(cmd, { cwd: raiz, stdio: 'inherit', env: { ...process.env, ...env } });

if ((process.env.BACKEND_URL || '').trim()) {
  run('npx vite build');
  run('node scripts/netlify-redirects.mjs');
} else {
  console.log('\n⚠ Sin BACKEND_URL: se publica la VERSIÓN DE DEMOSTRACIÓN (datos de ejemplo, sin backend).\n  Para la versión real agrega BACKEND_URL en Netlify y vuelve a desplegar.\n');
  run('npx vite build', { VITE_DEMO: '1' });
  fs.writeFileSync(path.join(raiz, 'dist/_redirects'), '/*  /index.html  200\n');
  fs.writeFileSync(path.join(raiz, 'dist/_headers'), '/*\n  X-Robots-Tag: noindex\n');
  console.log('✓ Demostración lista en dist/');
}
