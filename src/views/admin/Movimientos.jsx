import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import MovForm from './MovForm.jsx';
import { Table, Confirm } from '../../components/ui.jsx';
import { clp, fecha, mesActual, finDeMes, DOC_CORTO, DOC_TIPOS, signo } from '../../lib/format.js';
import { download } from '../../lib/api.js';

const NOMBRES_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const moverMes = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

export default function Movimientos({ tipo }) {
  const { call, notify, user } = useApp();
  const [anio, setAnio] = useState(mesActual().slice(0, 4));
  const [mesNum, setMesNum] = useState(mesActual().slice(5, 7)); // '' = todo el año
  const mes = mesNum ? `${anio}-${mesNum}` : '';
  const setMes = (ym) => { setAnio(ym.slice(0, 4)); setMesNum(ym.slice(5, 7)); };
  const anios = Array.from({ length: 6 }, (_, i) => String(Number(mesActual().slice(0, 4)) - i));
  const [q, setQ] = useState('');
  const [data, setData] = useState({ items: [], totales: { total: 0, neto: 0, iva: 0 }, count: 0 });
  const [form, setForm] = useState(null);
  const [borrar, setBorrar] = useState(null);
  const puedeEditar = user.role !== 'vendedor';
  const titulo = tipo === 'venta' ? 'Ventas' : 'Compras';

  const qs = `tipo=${tipo}${mes ? `&desde=${mes}-01&hasta=${finDeMes(mes)}` : `&desde=${anio}-01-01&hasta=${anio}-12-31`}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  const cargar = useCallback(() => call(`/movs?${qs}`).then(setData).catch((e) => notify(e.message, 'error')), [qs, call, notify]);
  useEffect(() => { const t = setTimeout(cargar, 200); return () => clearTimeout(t); }, [cargar]);

  async function guardar(body) {
    if (form?.id) await call(`/movs/${form.id}`, { method: 'PUT', body });
    else await call('/movs', { method: 'POST', body });
    setForm(null);
    notify(tipo === 'venta' ? 'Venta guardada.' : 'Compra guardada.');
    cargar();
  }
  async function eliminar() {
    try { await call(`/movs/${borrar.id}`, { method: 'DELETE' }); notify('Registro eliminado.'); cargar(); }
    catch (e) { notify(e.message, 'error'); }
    setBorrar(null);
  }

  const cols = [
    { key: 'fecha', label: 'Fecha', render: (m) => fecha(m.fecha) },
    { key: 'doc', label: 'Documento', render: (m) => <span className={'doc doc-' + m.docTipo} title={DOC_TIPOS[m.docTipo]}>{DOC_CORTO[m.docTipo]}{m.folio ? ` ${m.folio}` : ''}</span> },
    { key: 'quien', label: tipo === 'venta' ? 'Cliente' : 'Proveedor', render: (m) => m.razonSocial ? <><div>{m.razonSocial}</div><small className="muted">{m.rut}</small></> : <span className="muted">{m.rut || '—'}</span> },
    { key: 'categoria', label: 'Categoría', render: (m) => <>{m.categoria}{m.detalle && <small className="muted block">{m.detalle}</small>}</> },
    { key: 'estado', label: 'Estado', render: (m) => <span className={'pill ' + (m.estadoPago === 'pendiente' ? 'pill-warn' : 'pill-ok')}>{m.estadoPago === 'pendiente' ? 'Pendiente' : tipo === 'venta' ? 'Cobrado' : 'Pagado'}</span> },
    { key: 'origen', label: 'Origen', render: (m) => <span className="muted small">{m.origen === 'sii' ? 'SII' : m.origen === 'sii-resumen' ? 'SII (resumen)' : m.origen === 'tienda' ? `Tienda ${m.pedido || ''}` : m.demo ? 'Ejemplo' : 'Manual'}</span> },
    { key: 'total', label: 'Total', className: 'num', render: (m) => <strong>{clp(signo(m.docTipo) * m.total)}</strong> },
    puedeEditar && { key: 'acc', label: '', className: 'acc', render: (m) => <div className="row-actions"><button className="link-btn" onClick={() => setForm(m)}>Editar</button><button className="link-btn danger" onClick={() => setBorrar(m)}>Eliminar</button></div> },
  ].filter(Boolean);

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="eyebrow">Registro</p><h1>{titulo}</h1></div>
        <button className="btn btn-primary" onClick={() => setForm({})}>+ {tipo === 'venta' ? 'Nueva venta' : 'Nueva compra'}</button>
      </header>
      <div className="filters">
        <div className="mes-sel">
          <button type="button" className="icon-btn" aria-label="Mes anterior" disabled={!mes} onClick={() => setMes(moverMes(mes, -1))}>‹</button>
          <label>Mes<select value={mesNum} onChange={(e) => setMesNum(e.target.value)}><option value="">Todo el año</option>{NOMBRES_MES.map((n, i) => <option key={n} value={String(i + 1).padStart(2, '0')}>{n}</option>)}</select></label>
          <label>Año<select value={anio} onChange={(e) => setAnio(e.target.value)}>{anios.map((a) => <option key={a}>{a}</option>)}</select></label>
          <button type="button" className="icon-btn" aria-label="Mes siguiente" disabled={!mes} onClick={() => setMes(moverMes(mes, 1))}>›</button>
        </div>
        <label className="grow">Buscar<input type="search" placeholder="Folio, RUT, nombre, categoría…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {puedeEditar && <button className="btn btn-ghost btn-sm" onClick={() => download(`/movs/export?${qs}`, `${titulo.toLowerCase()}-${mes || anio}.csv`).catch((e) => notify(e.message, 'error'))}>Exportar CSV</button>}
      </div>
      <div className="sum-row">
        <div><span>Documentos</span><strong>{data.count}</strong></div>
        <div><span>Neto</span><strong>{clp(data.totales.neto)}</strong></div>
        <div><span>IVA</span><strong>{clp(data.totales.iva)}</strong></div>
        <div><span>Total</span><strong>{clp(data.totales.total)}</strong></div>
      </div>
      <Table columns={cols} rows={data.items} empty={`No hay ${titulo.toLowerCase()} en este período.`} />
      {form && <MovForm tipo={tipo} mov={form.id ? form : null} onClose={() => setForm(null)} onSave={guardar} />}
      {borrar && <Confirm text={`¿Eliminar ${DOC_TIPOS[borrar.docTipo]} ${borrar.folio || ''} por ${clp(borrar.total)}? Quedará registrado en la auditoría.`} yes="Eliminar" onYes={eliminar} onNo={() => setBorrar(null)} />}
    </div>
  );
}
