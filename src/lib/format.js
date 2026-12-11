export const clp = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n || 0)).toLocaleString('es-CL');
export const fecha = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('-') : '');
export const fechaHora = (iso) => (iso ? new Date(iso).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '');
export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const mesActual = () => hoy().slice(0, 7);
export function finDeMes(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
}

export const DOC_TIPOS = {
  0: 'Sin documento',
  33: 'Factura electrónica',
  34: 'Factura exenta',
  35: 'Boleta',
  38: 'Boleta exenta',
  39: 'Boleta electrónica',
  41: 'Boleta exenta',
  43: 'Liquidación factura',
  46: 'Factura de compra',
  48: 'Comprobante de pago electrónico',
  56: 'Nota de débito',
  61: 'Nota de crédito',
};
export const DOC_CORTO = { 0: 'S/D', 33: 'FAC', 34: 'FEX', 35: 'BOL', 38: 'BEX', 39: 'BOL', 41: 'BEX', 43: 'LIQ', 46: 'FCO', 48: 'CPE', 56: 'ND', 61: 'NC' };
export const signo = (t) => (Number(t) === 61 ? -1 : 1);

export const cleanRut = (r) => String(r || '').replace(/[.\-\s]/g, '').toUpperCase();
export function validRut(rut) {
  const c = cleanRut(rut);
  if (!/^\d{7,8}[0-9K]$/.test(c)) return false;
  let s = 0, m = 2;
  for (let i = c.length - 2; i >= 0; i--) { s += Number(c[i]) * m; m = m === 7 ? 2 : m + 1; }
  const r = 11 - (s % 11);
  return (r === 11 ? '0' : r === 10 ? 'K' : String(r)) === c.slice(-1);
}
export function fmtRut(rut) {
  const c = cleanRut(rut);
  if (c.length < 2) return c;
  return c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + c.slice(-1);
}

// Igual que el servidor (IVA 19 %).
export function calcMontos(docTipo, { neto = 0, exento = 0, total = 0 }) {
  const t = Number(docTipo);
  neto = Number(neto) || 0; exento = Number(exento) || 0; total = Number(total) || 0;
  if ([33, 46, 56, 61].includes(t)) { const iva = Math.round(neto * 0.19); return { neto, exento, iva, total: neto + iva + exento }; }
  if ([34, 38, 41].includes(t)) return { neto: 0, exento: exento || total, iva: 0, total: exento || total };
  if ([35, 39, 48].includes(t)) { const n = Math.round(total / 1.19); return { neto: n, exento: 0, iva: total - n, total }; }
  return { neto: total, exento: 0, iva: 0, total };
}

export const ROLES = { admin: 'Administrador', contador: 'Contador', vendedor: 'Ventas' };

// WhatsApp: número internacional sin + (celulares chilenos de 9 dígitos → 569XXXXXXXX) y enlace con el mensaje listo.
export function waNumero(tel) {
  const d = String(tel || '').replace(/\D/g, '').slice(0, 15);
  if (/^569\d{8}$/.test(d)) return d;
  if (/^9\d{8}$/.test(d)) return '56' + d;
  if (/^\d{8}$/.test(d)) return '569' + d;
  return d.length >= 10 ? d : '';
}
export const waLink = (tel, texto = '') => `https://wa.me/${waNumero(tel)}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
