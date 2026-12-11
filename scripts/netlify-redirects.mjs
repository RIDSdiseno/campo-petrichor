// Genera dist/_redirects después de compilar. En Netlify, todo lo que va a /api y /pago se reenvía (proxy)
// al backend en Railway: el navegador ve un solo dominio, así funcionan la cookie de sesión (SameSite=Strict)
// y la protección anti-CSRF sin abrir CORS. El resto de las rutas carga la app (React Router).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const backend = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');

if (!backend) {
  if (process.env.NETLIFY === 'true') {
    console.error('\n✘ Falta la variable BACKEND_URL en Netlify (Site configuration → Environment variables).\n  Ejemplo: https://campo-petrichor-backend.up.railway.app\n');
    process.exit(1);
  }
  console.log('BACKEND_URL no definida: se omite dist/_redirects (solo hace falta en Netlify).');
  process.exit(0);
}
if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(backend)) {
  console.error(`✘ BACKEND_URL debe ser una dirección https sin ruta final, por ejemplo https://algo.up.railway.app (llegó: ${backend})`);
  process.exit(1);
}
// Con API_SIGNATURE_TOKEN las reglas las declara el plugin netlify/plugins/proxy-firmado (proxy firmado):
// aquí no se escribe _redirects, porque sus reglas se evaluarían antes y sin firma.
if (process.env.API_SIGNATURE_TOKEN) {
  console.log('API_SIGNATURE_TOKEN definido: el proxy firmado lo declara el plugin proxy-firmado (sin _redirects).');
  process.exit(0);
}
const reglas = [
  `/api/*   ${backend}/api/:splat   200!`,
  `/pago/*  ${backend}/pago/:splat  200!`,
  '/*       /index.html             200',
];
fs.writeFileSync(path.join(dist, '_redirects'), reglas.join('\n') + '\n');
console.log(`✓ dist/_redirects: /api y /pago → ${backend}`);
