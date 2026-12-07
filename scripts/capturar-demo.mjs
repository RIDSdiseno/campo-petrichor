// Captura respuestas reales de la API (backend con datos de EJEMPLO, nunca la base real) para la versión
// de demostración que corre en Netlify sin backend. Uso: node scripts/capturar-demo.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const BACK = path.resolve(AQUI, '../../backend');
const PORT = 3994, BASE = `http://127.0.0.1:${PORT}/api`;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-demo-'));
const srv = spawn(process.execPath, ['src/index.js'], { cwd: BACK, stdio: 'ignore',
  env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA, DATA_KEY: '', SEED_DEMO: '1', DEMO_ACCESO: '1', ADMIN_PASSWORD: 'Demo-Captura-2026', BASEAPI_KEY: '', TBK_AMBIENTE: 'simulado', LAN: '0', NUBE: '', PUBLIC_URL: 'https://demo.campopetrichor.cl' } });
let cookie = '';
async function req(p, { method = 'GET', body } = {}) {
  const h = { 'X-Requested-With': 'fetch' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (cookie) h.Cookie = cookie;
  const r = await fetch(BASE + p, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j };
}
const F = {};
const cap = async (p) => { const r = await req(p); if (r.s === 200) F[p] = r.j; else console.log('  (sin captura)', r.s, p); };
const hoy = new Date(); const ym = (d) => d.toISOString().slice(0, 7);
const mesAtras = (n) => { const d = new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth() - n, 10)); return d.toISOString().slice(0, 10); };
try {
  for (let i = 0; i < 60; i++) { try { await fetch(BASE + '/health'); break; } catch { await new Promise((r) => setTimeout(r, 150)); } }
  // --- Público (sin sesión)
  await cap('/public/tienda/products'); await cap('/public/suscripciones/planes'); await cap('/auth/demo');
  const prods = F['/public/tienda/products'].productos.filter((p) => p.tipo !== 'giftcard');
  const ped = await req('/public/tienda/orders', { method: 'POST', body: { nombre: 'Cliente de Prueba', correo: 'demo@ejemplo.cl', telefono: '+56 9 1234 5678', direccion: 'Av. Ejemplo 123', comuna: 'Paine', fechaEntrega: mesAtras(-1), pago: 'transferencia', consentimiento: true, items: [{ id: prods[0].id, qty: 1 }] } });
  F.__pedido = ped.j;
  F.__contacto = (await req('/public/contact', { method: 'POST', body: { nombre: 'Prueba', telefono: '+56 9 1111 1111', interes: 'cosecha-y-vino', personas: 2, consentimiento: true } })).j;
  F.__derechos = (await req('/public/rights', { method: 'POST', body: { tipo: 'acceso', nombre: 'Prueba', correo: 'prueba@ejemplo.cl' } })).j;
  // --- Sistema interno con usuario de prueba (perfil administrador)
  const lg = await req('/auth/demo-login', { method: 'POST', body: { cuenta: 'demo' } }); F.__user = lg.j.user;
  // Facturas por cobrar y por pagar ficticias (para el Resumen financiero y la conciliación)
  const clientes = [['76.543.210-3', 'Restaurante Ficticio SpA'], ['77.111.222-6', 'Almacén Ejemplo Ltda'], ['76.000.001-0', 'Hotel de Prueba SA']];
  let folio = 7100;
  for (let k = 0; k < 9; k++) { const [rut, rs] = clientes[k % 3]; await req('/movs', { method: 'POST', body: { tipo: 'venta', fecha: mesAtras(k % 5), docTipo: 33, folio: String(folio++), rut, razonSocial: rs, categoria: k % 2 ? 'Canastas de hortalizas' : 'Vino', neto: 60000 + k * 17000, estadoPago: 'pendiente' } }); }
  for (let k = 0; k < 5; k++) await req('/movs', { method: 'POST', body: { tipo: 'compra', fecha: mesAtras(k % 3), docTipo: 33, folio: String(8800 + k), rut: '76.111.111-6', razonSocial: 'Proveedor de Insumos Ejemplo', categoria: 'Insumos', neto: 40000 + k * 9000, estadoPago: 'pendiente' } });
  const cart = `Fecha;Descripción;Cargos;Abonos\n${[['PAGO FACTURA 7100 RESTAURANTE', 71400], ['Transf 77.111.222-6 facturas', 0], ['ABONO TRANSBANK VENTAS TARJETA', 245300], ['Deposito efectivo', 12000]].map(([d, m], i) => `${mesAtras(0).slice(8, 10)}/${mesAtras(0).slice(5, 7)}/${mesAtras(0).slice(0, 4)};${d};;${(m || 90000 + i).toLocaleString('es-CL')}`).join('\n')}\n`;
  await req('/finanzas/banco/import', { method: 'POST', body: { csv: cart, archivo: 'cartola-ejemplo.csv' } });
  await req('/finanzas/banco/import', { method: 'POST', body: { csv: `Fecha;Descripción;Cargos;Abonos\n05/${mesAtras(1).slice(5, 7)}/${mesAtras(1).slice(0, 4)};Pago proveedor insumos;47.600;\n`, archivo: 'cartola-ejemplo-2.csv' } });
  // Capturas
  for (const p of ['/auth/me', '/dashboard?anio=' + hoy.getFullYear(), '/movs?tipo=venta', '/movs?tipo=compra', '/inventario', '/finanzas/resumen', '/finanzas/config',
    '/finanzas/tablero?tipo=venta', '/finanzas/tablero?tipo=compra', '/finanzas/terceros?tipo=venta', '/finanzas/terceros?tipo=compra',
    '/finanzas/banco?estado=pendiente', '/finanzas/banco?estado=conciliado', '/finanzas/banco?estado=ignorado', '/finanzas/banco?estado=',
    '/admin/users', '/admin/audit', '/admin/contacts', '/admin/rights', '/admin/tienda/products', '/admin/tienda/settings', '/admin/tienda/orders', '/admin/tienda/giftcards',
    '/admin/suscripciones', '/admin/suscripciones/config', '/sii/directo', '/sii/periodos']) await cap(p);
  for (let m = 1; m <= 12; m++) await cap(`/sii/cuadratura?periodo=${hoy.getFullYear()}-${String(m).padStart(2, '0')}`);
  for (const t of [...(F['/finanzas/terceros?tipo=venta'] || []), ...(F['/finanzas/terceros?tipo=compra'] || [])]) {
    const k = encodeURIComponent(t.rutKey);
    for (const tipo of ['venta', 'compra']) await cap(`/finanzas/documentos?tipo=${tipo}&estado=todos&rutKey=${k}`);
    await cap(`/finanzas/gestiones?rutKey=${k}`); await cap(`/finanzas/cobranza/mensaje?rutKey=${k}`);
  }
  for (const b of F['/finanzas/banco?estado=pendiente'].movimientos) await cap(`/finanzas/banco/${b.id}/sugerencias`);
  for (const p of F['/admin/tienda/products'].productos || F['/admin/tienda/products']) if (p?.id) await cap(`/inventario/recetas/${p.id}`);
  const out = path.resolve(AQUI, '../src/demo/fixtures.json');
  fs.writeFileSync(out, JSON.stringify(F));
  console.log(`✓ ${Object.keys(F).length} respuestas guardadas en src/demo/fixtures.json (${Math.round(fs.statSync(out).size / 1024)} KB)`);
} catch (e) { console.error(e); process.exitCode = 1; } finally { srv.kill(); fs.rmSync(DATA, { recursive: true, force: true }); }
