import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table, Modal, Field } from '../../components/ui.jsx';
import { fechaHora } from '../../lib/format.js';

const fmt = (n) => (Math.round(n * 1000) / 1000).toLocaleString('es-CL');
const TIPOS = [['entrada', 'Entrada (cosecha o compra)'], ['salida', 'Salida (venta directa, uso)'], ['merma', 'Merma (pérdida)'], ['ajuste', 'Ajuste (conteo real)']];

function MovModal({ item, onClose, onOk }) {
  const { call, notify } = useApp();
  const [f, setF] = useState({ tipo: 'entrada', cantidad: '', nota: '' });
  async function ok(e) {
    e.preventDefault();
    try { await call('/inventario/movimientos', { method: 'POST', body: { itemId: item.id, ...f, cantidad: Number(f.cantidad) } }); notify('Stock actualizado.'); onOk(); }
    catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title={item.nombre} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" form="smov">Guardar</button></>}>
      <p className="muted">Disponible ahora: <strong>{fmt(item.disponible)} {item.unidad}</strong></p>
      <form id="smov" className="form-grid" onSubmit={ok}>
        <Field label="Movimiento"><select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>{TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label={f.tipo === 'ajuste' ? `Cantidad real (${item.unidad})` : `Cantidad (${item.unidad})`}><input type="number" step="0.001" min="0" value={f.cantidad} onChange={(e) => setF({ ...f, cantidad: e.target.value })} required /></Field>
        <Field label="Nota (opcional)" full><input value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} maxLength={200} placeholder="Ej: cosecha del martes" /></Field>
      </form>
    </Modal>
  );
}

function ItemModal({ item, unidades, categorias, onClose, onOk }) {
  const { call, notify } = useApp();
  const [f, setF] = useState(item || { nombre: '', categoria: 'Hortalizas', unidad: 'kg', minimo: 0, disponible: 0, activo: true });
  async function ok(e) {
    e.preventDefault();
    const body = { nombre: f.nombre, categoria: f.categoria, unidad: f.unidad, minimo: Number(f.minimo), activo: f.activo, ...(item ? {} : { disponible: Number(f.disponible) }) };
    try { await call(item ? `/inventario/items/${item.id}` : '/inventario/items', { method: item ? 'PUT' : 'POST', body }); notify('Guardado.'); onOk(); }
    catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title={item ? 'Editar producto de stock' : 'Nuevo producto de stock'} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" form="sitem">Guardar</button></>}>
      <form id="sitem" className="form-grid" onSubmit={ok}>
        <Field label="Nombre" full><input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required maxLength={80} /></Field>
        <Field label="Categoría"><select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{categorias.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Unidad"><select value={f.unidad} onChange={(e) => setF({ ...f, unidad: e.target.value })}>{unidades.map((u) => <option key={u}>{u}</option>)}</select></Field>
        {!item && <Field label="Stock inicial"><input type="number" step="0.001" min="0" value={f.disponible} onChange={(e) => setF({ ...f, disponible: e.target.value })} /></Field>}
        <Field label="Mínimo (alerta)"><input type="number" step="0.001" min="0" value={f.minimo} onChange={(e) => setF({ ...f, minimo: e.target.value })} /></Field>
        <label className="check field-full"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /><span>Activo</span></label>
      </form>
    </Modal>
  );
}

function RecetaModal({ prod, items, onClose, onOk }) {
  const { call, notify } = useApp();
  const [rec, setRec] = useState(prod.receta.map((x) => ({ ...x })));
  const libres = items.filter((i) => !rec.some((x) => x.itemId === i.id));
  async function ok() {
    try { await call(`/inventario/recetas/${prod.id}`, { method: 'PUT', body: { receta: rec.filter((x) => Number(x.cantidad) > 0).map((x) => ({ itemId: x.itemId, cantidad: Number(x.cantidad) })) } }); notify('Composición guardada.'); onOk(); }
    catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title={`Qué lleva: ${prod.nombre}`} wide onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" onClick={ok}>Guardar</button></>}>
      <p className="muted small">Lo que se descuenta del stock por cada unidad vendida. Flori y la tienda muestran este contenido a los clientes.</p>
      <div className="receta">
        {rec.map((x, k) => { const it = items.find((i) => i.id === x.itemId); return (
          <div key={x.itemId} className="receta-row">
            <span>{it?.nombre || '—'}</span>
            <input type="number" step="0.001" min="0" value={x.cantidad} onChange={(e) => setRec(rec.map((y, j) => (j === k ? { ...y, cantidad: e.target.value } : y)))} aria-label="Cantidad" />
            <span className="muted small">{it?.unidad}</span>
            <button type="button" className="link-btn danger" onClick={() => setRec(rec.filter((_, j) => j !== k))}>Quitar</button>
          </div>
        ); })}
      </div>
      {libres.length > 0 && <Field label="Agregar ingrediente"><select value="" onChange={(e) => e.target.value && setRec([...rec, { itemId: e.target.value, cantidad: 1 }])}><option value="">Elegir…</option>{libres.map((i) => <option key={i.id} value={i.id}>{i.nombre} ({i.unidad})</option>)}</select></Field>}
    </Modal>
  );
}

export default function Inventario() {
  const { call, notify } = useApp();
  const [tab, setTab] = useState('stock');
  const [d, setD] = useState(null);
  const [movs, setMovs] = useState([]);
  const [mov, setMov] = useState(null);
  const [item, setItem] = useState(null);
  const [rec, setRec] = useState(null);
  const cargar = useCallback(() => {
    call('/inventario').then(setD).catch((e) => notify(e.message, 'error'));
    call('/inventario/movimientos').then(setMovs).catch(() => {});
  }, [call, notify]);
  useEffect(() => { cargar(); }, [cargar]);
  if (!d) return <p className="muted">Cargando…</p>;
  const bajos = d.items.filter((i) => i.activo !== false && i.disponible <= i.minimo);
  const cerrar = () => { setMov(null); setItem(null); setRec(null); cargar(); };

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="eyebrow">Cosecha y bodega</p><h1>Inventario</h1></div>
        {tab === 'stock' && <button className="btn btn-primary" onClick={() => setItem({})}>+ Producto de stock</button>}
      </header>
      <div className="sum-row">
        <div><span>Productos en stock</span><strong>{d.items.length}</strong></div>
        <div><span>Bajo el mínimo</span><strong>{bajos.length}</strong></div>
        {d.productos.filter((p) => p.disponibles !== null).slice(0, 2).map((p) => <div key={p.id}><span>{p.nombre}</span><strong>{p.disponibles} disponibles</strong></div>)}
      </div>
      {bajos.length > 0 && <p className="note">Bajo el mínimo: {bajos.map((i) => i.nombre).join(', ')}. Registra la cosecha para que la tienda y Flori sigan ofreciendo canastas.</p>}
      <div className="tabs" role="tablist">{[['stock', 'Stock'], ['canastas', 'Canastas y cajas'], ['movs', 'Movimientos']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'stock' && <Table rows={d.items} columns={[
        { key: 'n', label: 'Producto', render: (i) => <><strong>{i.nombre}</strong><small className="muted block">{i.categoria}{i.demo ? ' · cantidad de ejemplo' : ''}</small></> },
        { key: 'd', label: 'Disponible', className: 'num', render: (i) => <strong className={i.disponible <= i.minimo ? 'txt-warn' : ''}>{fmt(i.disponible)} {i.unidad}</strong> },
        { key: 'm', label: 'Mínimo', className: 'num', render: (i) => `${fmt(i.minimo)} ${i.unidad}` },
        { key: 'e', label: 'Estado', render: (i) => <span className={'pill ' + (i.disponible <= 0 ? 'pill-warn' : i.disponible <= i.minimo ? 'pill-warn' : 'pill-ok')}>{i.disponible <= 0 ? 'Agotado' : i.disponible <= i.minimo ? 'Bajo' : 'OK'}</span> },
        { key: 'a', label: '', className: 'acc', render: (i) => <div className="row-actions"><button className="link-btn" onClick={() => setMov(i)}>Mover stock</button><button className="link-btn" onClick={() => setItem(i)}>Editar</button></div> },
      ]} />}

      {tab === 'canastas' && <Table rows={d.productos} empty="No hay productos." columns={[
        { key: 'n', label: 'Producto de la tienda', render: (p) => <><strong>{p.nombre}</strong>{!p.activo && <small className="muted block">Oculto en la tienda</small>}</> },
        { key: 'r', label: 'Lleva', render: (p) => <span className="small">{p.receta.length ? p.receta.map((x) => { const it = d.items.find((i) => i.id === x.itemId); return it ? `${fmt(x.cantidad)} ${it.unidad === 'unidad' ? '' : it.unidad + ' '}${it.nombre.toLowerCase()}` : ''; }).filter(Boolean).join(' · ') : <span className="muted">Sin composición (no descuenta stock)</span>}</span> },
        { key: 'd', label: 'Se pueden armar', className: 'num', render: (p) => (p.disponibles === null ? '—' : <strong>{p.disponibles}</strong>) },
        { key: 'a', label: '', className: 'acc', render: (p) => <button className="link-btn" onClick={() => setRec(p)}>Editar composición</button> },
      ]} />}

      {tab === 'movs' && <Table rows={movs} empty="Sin movimientos todavía." columns={[
        { key: 'f', label: 'Fecha', render: (m) => fechaHora(m.at) },
        { key: 'i', label: 'Producto', render: (m) => m.item },
        { key: 't', label: 'Tipo', render: (m) => m.tipo },
        { key: 'c', label: 'Cantidad', className: 'num', render: (m) => <span className={m.cantidad < 0 ? 'txt-warn' : ''}>{m.cantidad > 0 ? '+' : ''}{fmt(m.cantidad)}</span> },
        { key: 'r', label: 'Referencia', render: (m) => <span className="small">{m.ref}<small className="muted block">{m.por}</small></span> },
      ]} />}

      {mov && <MovModal item={mov} onClose={() => setMov(null)} onOk={cerrar} />}
      {item && <ItemModal item={item.id ? item : null} unidades={d.unidades} categorias={d.categorias} onClose={() => setItem(null)} onOk={cerrar} />}
      {rec && <RecetaModal prod={rec} items={d.items} onClose={() => setRec(null)} onOk={cerrar} />}
    </div>
  );
}
