// Versión de DEMOSTRACIÓN (sin backend): responde con datos de ejemplo capturados de la API real
// (src/demo/fixtures.json, generado con scripts/capturar-demo.mjs). Nada se guarda en un servidor.
import F from './fixtures.json';

const SES = 'cp_demo_sesion';
const conSesion = () => { try { return sessionStorage.getItem(SES) === '1'; } catch { return demoSesion; } };
let demoSesion = false;
const abrir = () => { demoSesion = true; try { sessionStorage.setItem(SES, '1'); } catch { /* sin almacenamiento */ } };
const cerrar = () => { demoSesion = false; try { sessionStorage.removeItem(SES); } catch { /* sin almacenamiento */ } };
const copia = (x) => JSON.parse(JSON.stringify(x));
const error = (status, msg) => { const e = new Error(msg); e.status = status; e.data = { error: msg }; throw e; };
const espera = () => new Promise((r) => setTimeout(r, 180));

function movs(q) {
  const tipo = q.get('tipo') === 'compra' ? 'compra' : 'venta';
  let items = copia(F[`/movs?tipo=${tipo}`]?.items || []);
  const desde = q.get('desde'), hasta = q.get('hasta'), s = (q.get('q') || '').trim().toLowerCase();
  if (desde) items = items.filter((m) => m.fecha >= desde);
  if (hasta) items = items.filter((m) => m.fecha <= hasta);
  if (s) items = items.filter((m) => [m.folio, m.rut, m.razonSocial, m.categoria, m.detalle].join(' ').toLowerCase().includes(s));
  const sg = (m) => (Number(m.docTipo) === 61 ? -1 : 1);
  const totales = items.reduce((a, m) => ({ total: a.total + sg(m) * m.total, neto: a.neto + sg(m) * (m.neto + (m.exento || 0)), iva: a.iva + sg(m) * m.iva }), { total: 0, neto: 0, iva: 0 });
  return { items, totales, count: items.length };
}

function pedido(body) {
  const prods = F['/public/tienda/products']?.productos || [];
  const items = (body?.items || []).map((x) => { const p = prods.find((y) => y.id === x.id) || {}; return { id: x.id, nombre: p.nombre, qty: x.qty, precio: p.precio, subtotal: (p.precio || 0) * x.qty }; });
  const total = items.reduce((a, x) => a + x.subtotal, 0);
  return { ...copia(F.__pedido), numero: `DEMO-${String(Date.now()).slice(-5)}`, items, total, fechaEntrega: body?.fechaEntrega || F.__pedido?.fechaEntrega, pago: body?.pago || 'transferencia' };
}

export async function demoApi(ruta, { method = 'GET', body } = {}) {
  await espera();
  const [base, qs = ''] = ruta.split('?');
  const q = new URLSearchParams(qs);
  // Sesión del sistema interno
  if (base === '/auth/demo') return copia(F['/auth/demo'] || { activo: true });
  if (base === '/auth/login' || base === '/auth/demo-login') { abrir(); return { user: copia(F.__user) }; }
  if (base === '/auth/logout') { cerrar(); return { ok: true }; }
  if (base === '/auth/me') { if (!conSesion()) error(401, 'Sin sesión'); return { user: copia(F.__user) }; }
  if (base === '/auth/password') return { ok: true };
  // Formularios públicos
  if (method !== 'GET') {
    if (base === '/public/tienda/orders') return pedido(body);
    if (base === '/public/contact') return copia(F.__contacto || { ok: true });
    if (base === '/public/rights') return { ...copia(F.__derechos || {}), ticket: `D-DEMO${String(Date.now()).slice(-4)}` };
    if (base === '/public/suscripciones') error(400, 'Esta es una demostración: aquí el sitio real abre el formulario seguro de Transbank para inscribir la tarjeta.');
    if (!base.startsWith('/public/') && !conSesion()) error(401, 'Inicia sesión.');
    // Acciones del sistema: se simulan (no se guardan) y la pantalla se recarga con los datos de ejemplo.
    return { ok: true, demo: true, ...(body && typeof body === 'object' && !Array.isArray(body) ? body : {}) };
  }
  if (!base.startsWith('/public/') && !conSesion()) error(401, 'Inicia sesión.');
  if (base === '/movs') return movs(q);
  if (F[ruta] !== undefined) return copia(F[ruta]);
  if (base === '/dashboard') return copia(F[Object.keys(F).find((k) => k.startsWith('/dashboard'))]);
  const parecida = Object.keys(F).find((k) => k.split('?')[0] === base);
  if (parecida) return copia(F[parecida]);
  if (base.startsWith('/sii/cuadratura')) return copia(F[Object.keys(F).find((k) => k.startsWith('/sii/cuadratura'))]);
  if (base.startsWith('/finanzas/banco')) return { movimientos: [], conteo: {}, motivos: {} };
  if (base === '/finanzas/cobranza/auto') return { activo: false, hora: 9, diasAntes: 3, escalones: [1, 7, 15, 30], copia: '', canal: 'whatsapp', correoActivo: false, remitente: '' };
  if (base === '/facturacion/emisor') return { razonSocial: 'Campo Petrichor', rut: '', giro: 'Agrícola', direccion: '', comuna: 'Paine', telefono: '', correo: '' };
  if (base.startsWith('/finanzas/gestiones') || base.startsWith('/finanzas/documentos')) return [];
  if (base.startsWith('/public/tienda/giftcard/')) error(404, 'Gift card no encontrada (demostración).');
  return [];
}

export async function demoDownload(ruta, nombre) {
  const [, qs = ''] = ruta.split('?');
  const { items } = movs(new URLSearchParams(qs));
  const fila = (a) => a.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';');
  const csv = [fila(['Tipo', 'Fecha', 'Folio', 'RUT', 'Razón social', 'Categoría', 'Neto', 'IVA', 'Total', 'Estado'])]
    .concat(items.map((m) => fila([m.tipo, m.fecha, m.folio, m.rut, m.razonSocial, m.categoria, m.neto, m.iva, m.total, m.estadoPago]))).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
