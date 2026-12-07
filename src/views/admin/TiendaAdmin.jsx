import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table, Modal, Field } from '../../components/ui.jsx';
import Suscripciones from './Suscripciones.jsx';
import { clp, fecha, fechaHora } from '../../lib/format.js';

const ESTADOS = [['pendiente', 'Pendiente de pago'], ['pagado', 'Pagado'], ['despachado', 'Despachado'], ['entregado', 'Entregado'], ['cancelado', 'Cancelado']];
const EST = Object.fromEntries(ESTADOS);
const pillDe = (e) => (e === 'pendiente' ? 'pill-warn' : e === 'cancelado' ? 'pill-mute' : 'pill-ok');

function PagoModal({ pedido, estado, onClose, onOk }) {
  const [doc, setDoc] = useState('0');
  const [folio, setFolio] = useState('');
  const [err, setErr] = useState('');
  async function ok() {
    try { await onOk({ estado, docTipo: Number(doc), folio }); } catch (e) { setErr(e.message); }
  }
  return (
    <Modal title={`Pedido ${pedido.numero} · ${EST[estado]}`} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
      <button className="btn btn-primary" onClick={ok}>Confirmar y registrar venta</button>
    </>}>
      <p>Se registrará una venta por <strong>{clp(pedido.total)}</strong> en el control de ventas.</p>
      <div className="form-grid">
        <Field label="Documento emitido">
          <select value={doc} onChange={(e) => setDoc(e.target.value)}>
            <option value="0">Sin documento (por ahora)</option>
            <option value="39">Boleta electrónica</option>
            <option value="33" disabled={!pedido.cliente.rut}>Factura electrónica{pedido.cliente.rut ? '' : ' (falta RUT)'}</option>
          </select>
        </Field>
        {doc !== '0' && <Field label="Folio"><input value={folio} onChange={(e) => setFolio(e.target.value.replace(/\D/g, ''))} inputMode="numeric" /></Field>}
      </div>
      {err && <p className="form-msg error">{err}</p>}
    </Modal>
  );
}

function Pedidos() {
  const { call, notify } = useApp();
  const [items, setItems] = useState([]);
  const [filtro, setFiltro] = useState('activos');
  const [pago, setPago] = useState(null);
  const [ver, setVer] = useState(null);
  const cargar = useCallback(() => call('/admin/tienda/orders').then(setItems).catch((e) => notify(e.message, 'error')), [call, notify]);
  useEffect(() => { cargar(); }, [cargar]);

  async function cambiar(o, estado, extra = {}) {
    const r = await call(`/admin/tienda/orders/${o.id}`, { method: 'PUT', body: { estado, ...extra } });
    notify(`Pedido ${o.numero}: ${EST[estado]}. ${r.aviso || ''}`);
    setPago(null);
    cargar();
  }
  const onEstado = (o) => (e) => {
    const estado = e.target.value;
    if (['pagado', 'despachado', 'entregado'].includes(estado) && !o.movId) setPago({ pedido: o, estado });
    else cambiar(o, estado).catch((x) => notify(x.message, 'error'));
  };

  const lista = items.filter((o) => (filtro === 'activos' ? !['entregado', 'cancelado'].includes(o.estado) : filtro === 'todos' ? true : o.estado === filtro));
  const porCobrar = items.filter((o) => o.estado === 'pendiente').reduce((a, o) => a + o.total, 0);

  return (
    <>
      <div className="sum-row">
        <div><span>Pendientes de pago</span><strong>{items.filter((o) => o.estado === 'pendiente').length}</strong></div>
        <div><span>Monto por cobrar</span><strong>{clp(porCobrar)}</strong></div>
        <div><span>Por despachar</span><strong>{items.filter((o) => o.estado === 'pagado').length}</strong></div>
        <div><span>Pedidos totales</span><strong>{items.length}</strong></div>
      </div>
      <div className="filters">
        <label>Mostrar<select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="activos">En curso</option>
          {ESTADOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          <option value="todos">Todos</option>
        </select></label>
      </div>
      <Table rows={lista} empty="No hay pedidos en esta vista." columns={[
        { key: 'n', label: 'Pedido', render: (o) => <><button className="link-btn" onClick={() => setVer(o)}>{o.numero}</button><small className="muted block">{fechaHora(o.createdAt)}</small></> },
        { key: 'c', label: 'Cliente', render: (o) => <><strong>{o.cliente.nombre}</strong><small className="block"><a href={`https://wa.me/${o.cliente.telefono.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">{o.cliente.telefono}</a></small></> },
        { key: 'd', label: 'Entrega', render: (o) => <span className="small">{o.entrega === 'digital' ? 'Digital (gift card)' : `${o.cliente.direccion}, ${o.cliente.comuna}`}{o.fechaEntrega && <small className="muted block">Prefiere {fecha(o.fechaEntrega)}</small>}{o.giftcard && <small className="muted block">Gift card para {o.giftcard.para}</small>}</span> },
        { key: 'p', label: 'Productos', render: (o) => <span className="small">{o.items.map((x) => `${x.qty} × ${x.nombre}`).join(' · ')}</span> },
        { key: 'g', label: 'Pago', render: (o) => <span className="small">{o.pago === 'transferencia' ? 'Transferencia' : 'WhatsApp'}{o.movId && <small className="muted block">Venta registrada</small>}</span> },
        { key: 't', label: 'Total', className: 'num', render: (o) => <strong>{clp(o.total)}</strong> },
        { key: 'e', label: 'Estado', render: (o) => o.estado === 'cancelado' ? <span className="pill pill-mute">Cancelado</span> : <select value={o.estado} onChange={onEstado(o)} aria-label={`Estado de ${o.numero}`}>{ESTADOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> },
      ]} />
      {pago && <PagoModal pedido={pago.pedido} estado={pago.estado} onClose={() => setPago(null)} onOk={(b) => cambiar(pago.pedido, b.estado, b)} />}
      {ver && (
        <Modal title={`Pedido ${ver.numero}`} onClose={() => setVer(null)}>
          <p><span className={'pill ' + pillDe(ver.estado)}>{EST[ver.estado]}</span></p>
          <dl className="datos compact">
            <div><dt>Cliente</dt><dd>{ver.cliente.nombre}{ver.cliente.rut && ` · ${ver.cliente.rut}`}</dd></div>
            <div><dt>Contacto</dt><dd>{ver.cliente.telefono}{ver.cliente.correo && ` · ${ver.cliente.correo}`}</dd></div>
            <div><dt>Entrega</dt><dd>{ver.entrega === 'digital' ? 'Digital' : `${ver.cliente.direccion}, ${ver.cliente.comuna}`}</dd></div>
            {ver.giftcard && <div><dt>Gift card</dt><dd>Para {ver.giftcard.para} · de {ver.giftcard.de}{ver.giftcard.mensaje && <small className="block muted">“{ver.giftcard.mensaje}”</small>}{ver.giftcards?.length > 0 && <small className="block">{ver.giftcards.join(' · ')}</small>}</dd></div>}
            {ver.fechaEntrega && <div><dt>Día preferido</dt><dd>{fecha(ver.fechaEntrega)}</dd></div>}
            {ver.nota && <div><dt>Nota</dt><dd>{ver.nota}</dd></div>}
          </dl>
          <div className="panel-store">
            {ver.items.map((x) => <div key={x.productId} className="cart-row simple"><span>{x.qty} × {x.nombre}</span><strong>{clp(x.subtotal)}</strong></div>)}
            <div className="cart-total"><span>Total</span><strong>{clp(ver.total)}</strong></div>
          </div>
          <h3>Historial</h3>
          {ver.historial.map((h, i) => <p key={i} className="small">{fechaHora(h.at)} · {EST[h.estado]} · {h.por}</p>)}
        </Modal>
      )}
    </>
  );
}

function Productos() {
  const { call, notify } = useApp();
  const [data, setData] = useState({ productos: [], fotos: [] });
  const [form, setForm] = useState(null);
  const cargar = useCallback(() => call('/admin/tienda/products').then(setData).catch((e) => notify(e.message, 'error')), [call, notify]);
  useEffect(() => { cargar(); }, [cargar]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function guardar(e) {
    e.preventDefault();
    const body = { tipo: form.tipo === 'giftcard' ? 'giftcard' : 'fisico', nombre: form.nombre, descripcion: form.descripcion, detalle: form.detalle, categoria: form.categoria, precio: Number(form.precio), img: form.img, stock: form.conStock ? Number(form.stock || 0) : null, activo: form.activo, orden: Number(form.orden || 99) };
    try {
      if (form.id) await call(`/admin/tienda/products/${form.id}`, { method: 'PUT', body });
      else await call('/admin/tienda/products', { method: 'POST', body });
      notify('Producto guardado.'); setForm(null); cargar();
    } catch (x) { notify(x.message, 'error'); }
  }
  const nuevo = () => setForm({ nombre: '', descripcion: '', detalle: 'Despacho incluido', categoria: 'Canastas', precio: '', img: data.fotos[0], conStock: false, stock: '', activo: true, orden: 10 });

  return (
    <>
      <div className="panel-actions top"><button className="btn btn-primary" onClick={nuevo}>+ Nuevo producto</button></div>
      <Table rows={data.productos} columns={[
        { key: 'i', label: '', className: 'acc', render: (p) => <img src={p.img} alt="" width="48" height="60" className="thumb" /> },
        { key: 'n', label: 'Producto', render: (p) => <><strong>{p.nombre}</strong><small className="muted block">{p.categoria} · {p.detalle}</small></> },
        { key: 'p', label: 'Precio', className: 'num', render: (p) => clp(p.precio) },
        { key: 's', label: 'Stock', className: 'num', render: (p) => (p.stock === null ? <span className="muted">Sin control</span> : p.stock) },
        { key: 'a', label: 'En la tienda', render: (p) => <span className={'pill ' + (p.activo ? 'pill-ok' : 'pill-mute')}>{p.activo ? 'Visible' : 'Oculto'}</span> },
        { key: 'e', label: '', className: 'acc', render: (p) => <button className="link-btn" onClick={() => setForm({ ...p, conStock: p.stock !== null, stock: p.stock ?? '' })}>Editar</button> },
      ]} />
      {form && (
        <Modal title={form.id ? 'Editar producto' : 'Nuevo producto'} wide onClose={() => setForm(null)} footer={<>
          <button className="btn btn-ghost" onClick={() => setForm(null)}>Cancelar</button>
          <button className="btn btn-primary" form="pform">Guardar</button>
        </>}>
          <form id="pform" className="form-grid" onSubmit={guardar}>
            <Field label="Nombre" full><input value={form.nombre} onChange={set('nombre')} required maxLength={80} /></Field>
            <Field label="Categoría"><input value={form.categoria} onChange={set('categoria')} required maxLength={40} list="cats" /></Field>
            <datalist id="cats"><option value="Canastas" /><option value="Cajas de vino" /><option value="Vinos" /><option value="Gift cards" /></datalist>
            <Field label="Precio (CLP, despacho incluido)"><input type="number" min="0" value={form.precio} onChange={set('precio')} required inputMode="numeric" /></Field>
            <Field label="Detalle corto" hint="Ej: Despacho incluido"><input value={form.detalle} onChange={set('detalle')} maxLength={80} /></Field>
            <Field label="Orden en la tienda"><input type="number" min="0" max="999" value={form.orden} onChange={set('orden')} /></Field>
            <Field label="Descripción" full><textarea rows="3" value={form.descripcion} onChange={set('descripcion')} maxLength={600} /></Field>
            <div className="field field-full">
              <span className="field-label">Foto</span>
              <div className="foto-pick">{data.fotos.map((f) => <button type="button" key={f} className={form.img === f ? 'on' : ''} onClick={() => setForm({ ...form, img: f })}><img src={f} alt="" /></button>)}</div>
            </div>
            <label className="check"><input type="checkbox" checked={form.conStock} onChange={set('conStock')} /><span>Controlar stock</span></label>
            {form.conStock && <Field label="Unidades disponibles"><input type="number" min="0" value={form.stock} onChange={set('stock')} /></Field>}
            <label className="check field-full"><input type="checkbox" checked={form.tipo === 'giftcard'} onChange={(e) => setForm({ ...form, tipo: e.target.checked ? 'giftcard' : 'fisico' })} /><span>Es gift card (digital, sin despacho)</span></label>
            <label className="check field-full"><input type="checkbox" checked={form.activo} onChange={set('activo')} /><span>Visible en la tienda</span></label>
          </form>
        </Modal>
      )}
    </>
  );
}

function GiftCards() {
  const { call, notify } = useApp();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const cargar = useCallback(() => call('/admin/tienda/giftcards').then(setItems).catch((e) => notify(e.message, 'error')), [call, notify]);
  useEffect(() => { cargar(); }, [cargar]);
  const link = (g) => `${window.location.origin}/giftcard/${g.codigo}`;
  async function copiar(g) {
    try { await navigator.clipboard.writeText(link(g)); notify('Enlace copiado'); } catch { notify(link(g)); }
  }
  async function estado(g, e) {
    try { await call(`/admin/tienda/giftcards/${g.codigo}`, { method: 'PUT', body: { estado: e } }); notify(`Gift card ${g.codigo}: ${e}`); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  const lista = items.filter((g) => !q || [g.codigo, g.para, g.de, g.pedido].join(' ').toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <p className="note">Las gift cards se emiten solas cuando un pedido que las incluye se marca como pagado. Comparte el enlace con el cliente; al canjearla, márcala como canjeada.</p>
      <div className="filters"><label className="grow">Buscar<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Código, nombre o pedido" /></label></div>
      <Table rowKey={(g) => g.codigo} rows={lista} empty="Aún no hay gift cards emitidas." columns={[
        { key: 'c', label: 'Código', render: (g) => <><code>{g.codigo}</code><small className="muted block">Pedido {g.pedido}</small></> },
        { key: 'p', label: 'Regalo', render: (g) => <>{g.producto}<small className="muted block">Para {g.para}{g.de ? ` · de ${g.de}` : ''}</small></> },
        { key: 'v', label: 'Valor', className: 'num', render: (g) => clp(g.valor) },
        { key: 'e', label: 'Estado', render: (g) => <span className={'pill ' + (g.estado === 'activa' ? 'pill-ok' : 'pill-mute')}>{g.estado === 'activa' ? 'Activa' : g.estado === 'canjeada' ? `Canjeada ${fecha(g.canjeada)}` : 'Anulada'}</span> },
        { key: 'a', label: '', className: 'acc', render: (g) => <div className="row-actions">
          <a className="link-btn" href={`/giftcard/${g.codigo}`} target="_blank" rel="noopener noreferrer">Ver</a>
          <button className="link-btn" onClick={() => copiar(g)}>Copiar enlace</button>
          <a className="link-btn" href={`https://wa.me/?text=${encodeURIComponent(`Tu gift card de Campo Petrichor: ${link(g)}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          {g.estado === 'activa' && <button className="link-btn" onClick={() => estado(g, 'canjeada')}>Marcar canjeada</button>}
        </div> },
      ]} />
    </>
  );
}

function DatosPago() {
  const { call, notify, user } = useApp();
  const [f, setF] = useState(null);
  useEffect(() => { call('/admin/tienda/settings').then(setF).catch((e) => notify(e.message, 'error')); }, [call, notify]);
  if (!f) return <p className="muted">Cargando…</p>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ro = user.role !== 'admin';
  async function guardar(e) {
    e.preventDefault();
    try { setF(await call('/admin/tienda/settings', { method: 'PUT', body: f })); notify('Datos de pago guardados.'); } catch (x) { notify(x.message, 'error'); }
  }
  return (
    <form className="panel form-grid" onSubmit={guardar}>
      <p className="note field-full">Estos datos se muestran al cliente cuando elige pagar por transferencia. Mientras estén vacíos, se le indica que los enviarán por WhatsApp.</p>
      <Field label="Banco"><input value={f.banco} onChange={set('banco')} disabled={ro} /></Field>
      <Field label="Tipo de cuenta"><input value={f.tipoCuenta} onChange={set('tipoCuenta')} disabled={ro} placeholder="Cuenta corriente" /></Field>
      <Field label="Número de cuenta"><input value={f.numeroCuenta} onChange={set('numeroCuenta')} disabled={ro} /></Field>
      <Field label="Titular"><input value={f.titular} onChange={set('titular')} disabled={ro} /></Field>
      <Field label="RUT del titular"><input value={f.rut} onChange={set('rut')} disabled={ro} /></Field>
      <Field label="Correo para comprobantes"><input type="email" value={f.correo} onChange={set('correo')} disabled={ro} /></Field>
      <Field label="Nota de despacho (se ve en la tienda)" full><textarea rows="2" value={f.notaDespacho} onChange={set('notaDespacho')} disabled={ro} maxLength={300} /></Field>
      {!ro && <div className="field-full"><button className="btn btn-primary">Guardar</button></div>}
    </form>
  );
}

export default function TiendaAdmin() {
  const { user } = useApp();
  const gestion = user.role !== 'vendedor';
  const [tab, setTab] = useState('pedidos');
  return (
    <div className="page">
      <header className="page-head">
        <div><p className="eyebrow">Tienda online</p><h1>Tienda online</h1></div>
        <a className="btn btn-ghost btn-sm" href="/tienda" target="_blank" rel="noopener noreferrer">Ver tienda</a>
      </header>
      {gestion && (
        <div className="tabs" role="tablist">
          {[['pedidos', 'Pedidos'], ['suscripciones', 'Suscripciones'], ['giftcards', 'Gift cards'], ['productos', 'Productos y precios'], ['pago', 'Datos de pago']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>
      )}
      {tab === 'pedidos' && <Pedidos />}
      {tab === 'suscripciones' && <Suscripciones />}
      {tab === 'giftcards' && <GiftCards />}
      {tab === 'productos' && gestion && <Productos />}
      {tab === 'pago' && gestion && <DatosPago />}
    </div>
  );
}
