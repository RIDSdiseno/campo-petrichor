// Lee la hoja "BITACORA" del Cuaderno de Campo (.xlsx) en el navegador. El archivo no se sube: solo se envían las filas.
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
const dos = (n) => String(n).padStart(2, '0');

// Acepta fecha de Excel (Date o número de serie) o texto dd/mm/aaaa, dd-mm-aaaa, aaaa-mm-dd.
export function aFecha(v) {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 86400000).toISOString().slice(0, 10);
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return valida(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) return valida(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  return null;
}
function valida(a, m, d) {
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d && a >= 1990 && a <= 2100 ? `${a}-${dos(m)}-${dos(d)}` : null;
}

async function leerHoja(archivo) {
  const { readSheet, default: leerTodo } = await import('read-excel-file/universal');
  try { return await readSheet(archivo, 'BITACORA'); } catch (e) {
    if (e?.name !== 'SheetNotFoundError') throw e;
    const hojas = await leerTodo(archivo);
    const h = hojas.find((x) => /BITACORA/.test(norm(x.sheet)));
    if (!h) throw new Error('El archivo no tiene una hoja llamada "BITACORA".');
    return h.data;
  }
}

// Devuelve { filas: [{fecha, encargado, actividades, fila}], errores: [{fila, fecha, texto}] }.
export async function leerBitacora(archivo) {
  const datos = await leerHoja(archivo);
  const ih = datos.findIndex((r) => r.some((c) => norm(c) === 'FECHA') && r.some((c) => norm(c).startsWith('ACTIVIDAD')));
  if (ih < 0) throw new Error('No encontré la fila de títulos (FECHA, ENCARGADX, ACTIVIDADES) en la hoja BITACORA.');
  const tit = datos[ih].map(norm);
  const cF = tit.indexOf('FECHA'), cA = tit.findIndex((t) => t.startsWith('ACTIVIDAD')), cE = tit.findIndex((t) => t.startsWith('ENCARGAD'));
  const filas = [], errores = [];
  datos.slice(ih + 1).forEach((r, k) => {
    const fila = ih + k + 2; // número de fila tal como se ve en Excel
    const actividades = String(r[cA] ?? '').trim();
    if (!actividades) return;
    const fecha = aFecha(r[cF]);
    if (!fecha) { errores.push({ fila, fecha: String(r[cF] ?? '(vacía)'), texto: actividades.slice(0, 80), textoCompleto: actividades.slice(0, 4000) }); return; }
    filas.push({ fecha, encargado: cE >= 0 ? String(r[cE] ?? '').trim().slice(0, 80) : '', actividades: actividades.slice(0, 4000), fila });
  });
  return { filas, errores };
}
