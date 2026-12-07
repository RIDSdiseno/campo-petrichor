// Completa dist-demo/ para subirla tal cual a Netlify (arrastrar la carpeta): rutas de la app y cabeceras de seguridad.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist-demo');
fs.writeFileSync(path.join(dir, '_redirects'), '/*  /index.html  200\n');
fs.writeFileSync(path.join(dir, '_headers'), `/*
  Content-Security-Policy: default-src 'self'; base-uri 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  X-Robots-Tag: noindex

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/index.html
  Cache-Control: no-cache

/sw.js
  Cache-Control: no-cache
`);
console.log('✓ dist-demo lista para Netlify (_redirects y _headers)');
