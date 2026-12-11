import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from './AdminApp.jsx';
import { Table, Modal, Field } from '../../components/ui.jsx';
import { clp, fecha, fechaHora, hoy, waLink } from '../../lib/format.js';

const TIPOS = [[33, 'Factura electrónica'], [34, 'Factura exenta'], [39, 'Boleta electrónica'], [41, 'Boleta exenta']];
const NOMBRE = Object.fromEntries(TIPOS);
const EXENTOS = [34, 41];
const FACTURA = [33, 34];
const EST = { borrador: ['Borrador', 'pill-warn'], emitida: ['Emitida', 'pill-ok'], anulada: ['Anulada', 'pill-mute'] };
const itemVacio = () => ({ descripcion: '', cantidad: 1, precio: '', descuento: 0, exento: false });
const montoItem = (it) => Math.round((Number(it.cantidad) || 0) * (Number(it.precio) || 0) * (1 - (Number(it.descuento) || 0) / 100));

// Mismo cálculo que el servidor: en facturas el precio es neto; en boletas incluye IVA.
function calcular(docTipo, items) {
  let afecto = 0, exento = 0;
  for (const it of items) { const m = montoItem(it); if (EXENTOS.includes(docTipo) || it.exento) exento += m; else afecto += m; }
  if (docTipo === 33) { const iva = Math.round(afecto * 0.19); return { neto: afecto, exento, iva, total: afecto + iva + exento }; }
  if (docTipo === 39) { const neto = Math.round(afecto / 1.19); return { neto, exento, iva: afecto - neto, total: afecto + exento }; }
  return { neto: 0, exento, iva: 0, total: exento };
}

function Totales({ docTipo, t }) {
  return (
    <div className="fact-totales">
      {docTipo === 33 && <><span>Neto</span><strong>{clp(t.neto)}</strong><span>IVA 19%</span><strong>{clp(t.iva)}</strong></>}
      {docTipo === 39 && <><span>Neto (incluido)</span><strong>{clp(t.neto)}</strong><span>IVA (incluido)</span><strong>{clp(t.iva)}</strong></>}
      {t.exento > 0 && <><span>Exento</span><strong>{clp(t.exento)}</strong></>}
      <span className="fact-total">Total</span><strong className="fact-total">{clp(t.total)}</strong>
    </div>
  );
}

function Editor({ doc, onClose, onOk }) {
  const { call, notify } = useApp();
  const [f, setF] = useState(() => doc ? { docTipo: doc.docTipo, fecha: doc.fecha, formaPago: doc.formaPago, vence: doc.formaPago === 'credito' ? doc.vence : '', cliente: { ...doc.cliente }, items: doc.items.map((x) => ({ ...x })), nota: doc.nota || '', categoria: doc.categoria || 'Facturación' }
    : { docTipo: 33, fecha: hoy(), formaPago: 'credito', vence: '', cliente: { rut: '', razonSocial: '', giro: '', direccion: '', comuna: '', correo: '', telefono: '' }, items: [itemVacio()], nota: '', categoria: 'Facturación' });
  const [clientes, setClientes] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { call('/facturacion/clientes').then(setClientes).catch(() => {}); }, [call]);
  const t = useMemo(() => calcular(f.docTipo, f.items), [f.docTipo, f.items]);
  const setC = (k, v) => setF((x) => ({ ...x, cliente: { ...x.cliente, [k]: v } }));
  const setItem = (i, k, v) => setF((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, [k]: v } : it)) }));
  const esFactura = FACTURA.includes(f.docTipo);
  function elegirCliente(v) {
    const c = clientes.find((x) => x.rut === v || x.razonSocial === v);
    if (c) setF((x) => ({ ...x, cliente: { rut: c.rut, razonSocial: c.razonSocial, giro: c.giro, direccion: c.direccion, comuna: c.comuna, correo: c.correo, telefono: c.telefono } }));
  }
  async function guardar(e) {
    e.preventDefault();
    setBusy(true);
    const body = { ...f, items: f.items.filter((it) => it.descripcion.trim()).map((it) => ({ ...it, cantidad: Number(it.cantidad), precio: Number(it.precio) || 0, descuento: Number(it.descuento) || 0 })) };
    try {
      const r = doc ? await call(`/facturacion/${doc.id}`, { method: 'PUT', body }) : await call('/facturacion', { method: 'POST', body });
      notify(doc ? 'Borrador actualizado.' : `Borrador #${r.numero} creado.`);
      onOk(r);
    } catch (x) { notify(x.message, 'error'); }
    setBusy(false);
  }
  return (
    <Modal title={doc ? `Editar borrador #${doc.numero}` : 'Nuevo documento'} wide onClose={onClose} footer={<><span className="muted small mf-total">Total {clp(t.total)}</span><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" form="form-fact" disabled={busy}>{busy ? 'Guardando…' : 'Guardar borrador'}</button></>}>
      <form id="form-fact" className="form-grid compact" onSubmit={guardar}>
        <Field label="Documento"><select value={f.docTipo} onChange={(e) => setF({ ...f, docTipo: Number(e.target.value) })}>{TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Fecha de emisión"><input type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} required /></Field>
        <Field label="Forma de pago"><select value={f.formaPago} onChange={(e) => setF({ ...f, formaPago: e.target.value })}><option value="credito">Crédito (por cobrar)</option><option value="contado">Contado</option></select></Field>
        {f.formaPago === 'credito' && <Field label="Vencimiento" hint="Vacío = plazo del cliente o el por defecto"><input type="date" value={f.vence} min={f.fecha} onChange={(e) => setF({ ...f, vence: e.target.value })} /></Field>}

        <h3 className="field-full">Cliente{esFactura ? '' : ' (opcional en boletas)'}</h3>
        <Field label="RUT"><input list="fact-clientes" value={f.cliente.rut} onChange={(e) => { setC('rut', e.target.value); elegirCliente(e.target.value); }} maxLength={15} required={esFactura} placeholder="12.345.678-9" /></Field>
        <Field label="Razón social"><input list="fact-clientes-nombre" value={f.cliente.razonSocial} onChange={(e) => { setC('razonSocial', e.target.value); elegirCliente(e.target.value); }} maxLength={100} required={esFactura} /></Field>
        <datalist id="fact-clientes">{clientes.map((c) => <option key={c.rutKey} value={c.rut}>{c.razonSocial}</option>)}</datalist>
        <datalist id="fact-clientes-nombre">{clientes.filter((c) => c.razonSocial).map((c) => <option key={c.rutKey} value={c.razonSocial}>{c.rut}</option>)}</datalist>
        {esFactura && <>
          <Field label="Giro"><input value={f.cliente.giro} onChange={(e) => setC('giro', e.target.value)} maxLength={80} required /></Field>
          <Field label="Dirección"><input value={f.cliente.direccion} onChange={(e) => setC('direccion', e.target.value)} maxLength={120} required /></Field>
          <Field label="Comuna"><input value={f.cliente.comuna} onChange={(e) => setC('comuna', e.target.value)} maxLength={40} required /></Field>
        </>}
        <Field label="Correo (para enviar y cobrar)"><input type="email" value={f.cliente.correo} onChange={(e) => setC('correo', e.target.value)} maxLength={120} /></Field>
        <Field label="Teléfono"><input value={f.cliente.telefono} onChange={(e) => setC('telefono', e.target.value)} maxLength={20} /></Field>

        <h3 className="field-full">Detalle <small className="muted">· precios {f.docTipo === 33 ? 'netos (sin IVA)' : f.docTipo === 39 ? 'con IVA incluido' : 'exentos'}</small></h3>
        <div className="field-full fact-items">
          {f.items.map((it, i) => (
            <div key={i} className="fact-item">
              <input aria-label="Descripción" placeholder="Descripción" value={it.descripcion} onChange={(e) => setItem(i, 'descripcion', e.target.value)} maxLength={200} />
              <input aria-label="Cantidad" type="number" min="0.01" step="any" value={it.cantidad} onChange={(e) => setItem(i, 'cantidad', e.target.value)} />
              <input aria-label="Precio unitario" type="number" min="0" step="0.01" placeholder="Precio" value={it.precio} onChange={(e) => setItem(i, 'precio', e.target.value)} />
              <input aria-label="Descuento %" type="number" min="0" max="100" value={it.descuento} onChange={(e) => setItem(i, 'descuento', e.target.value)} title="Descuento %" />
              {!EXENTOS.includes(f.docTipo) ? <label className="check small"><input type="checkbox" checked={it.exento} onChange={(e) => setItem(i, 'exento', e.target.checked)} /><span>Exento</span></label> : <span />}
              <strong className="num">{clp(montoItem(it))}</strong>
              <button type="button" className="icon-btn" aria-label="Quitar ítem" disabled={f.items.length === 1} onClick={() => setF({ ...f, items: f.items.filter((_, j) => j !== i) })}>✕</button>
            </div>
          ))}
          <button type="button" className="link-btn" onClick={() => setF({ ...f, items: [...f.items, itemVacio()] })}>+ Agregar ítem</button>
        </div>
        <Field label="Nota interna (opcional)" full><input value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} maxLength={500} /></Field>
        <div className="field-full"><Totales docTipo={f.docTipo} t={t} /></div>
      </form>
    </Modal>
  );
}

// Documento para imprimir o guardar como PDF (copia de control; el documento tributario oficial es el del SII).
function DocumentoImpreso({ d }) {
  const e = d.emisor || {};
  return (
    <div className="doc-impreso">
      <header>
        <div><strong>{e.razonSocial}</strong><div>{e.giro}</div><div>{[e.direccion, e.comuna].filter(Boolean).join(', ')}</div><div>{[e.telefono, e.correo].filter(Boolean).join(' · ')}</div></div>
        <div className="doc-caja"><div>R.U.T. {e.rut || '—'}</div><strong>{NOMBRE[d.docTipo]?.toUpperCase()}</strong><div>{d.folio ? `N° ${d.folio}` : `Borrador #${d.numero}`}</div></div>
      </header>
      <dl>
        <dt>Fecha</dt><dd>{fecha(d.fecha)}</dd>
        {d.cliente.rut && <><dt>Señor(es)</dt><dd>{d.cliente.razonSocial}</dd><dt>R.U.T.</dt><dd>{d.cliente.rut}</dd></>}
        {d.cliente.giro && <><dt>Giro</dt><dd>{d.cliente.giro}</dd></>}
        {d.cliente.direccion && <><dt>Dirección</dt><dd>{d.cliente.direccion}{d.cliente.comuna ? `, ${d.cliente.comuna}` : ''}</dd></>}
        <dt>Forma de pago</dt><dd>{d.formaPago === 'contado' ? 'Contado' : `Crédito · vence ${fecha(d.vence)}`}</dd>
      </dl>
      <table>
        <thead><tr><th>Cant.</th><th>Descripción</th><th className="num">Precio</th><th className="num">Desc.</th><th className="num">Total</th></tr></thead>
        <tbody>{d.items.map((it, i) => <tr key={i}><td>{it.cantidad}</td><td>{it.descripcion}{it.exento && !EXENTOS.includes(d.docTipo) ? ' (exento)' : ''}</td><td className="num">{clp(it.precio)}</td><td className="num">{it.descuento ? `${it.descuento}%` : ''}</td><td className="num">{clp(montoItem(it))}</td></tr>)}</tbody>
      </table>
      <Totales docTipo={d.docTipo} t={d} />
      {d.estado === 'anulada' && <p className="doc-anulada">ANULADA{d.folioNC ? ` · nota de crédito N° ${d.folioNC}` : ''} · {d.motivoAnulacion}</p>}
      <p className="doc-pie">Copia de control. {d.folio ? 'El documento tributario electrónico oficial se puede verificar en sii.cl.' : 'Documento no emitido: sin validez tributaria.'}</p>
    </div>
  );
}

function Ver({ id, onClose, onCambio }) {
  const { call, notify, user } = useApp();
  const [d, setD] = useState(null);
  const [accion, setAccion] = useState(null); // 'emitir' | 'anular' | 'enviar'
  const [form, setForm] = useState({});
  const [imprimir, setImprimir] = useState(false);
  const cargar = useCallback(() => call(`/facturacion/${id}`).then(setD).catch((e) => notify(e.message, 'error')), [call, notify, id]);
  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => {
    if (!imprimir) return undefined;
    document.body.classList.add('imprimiendo-doc');
    const fin = () => { document.body.classList.remove('imprimiendo-doc'); setImprimir(false); };
    window.addEventListener('afterprint', fin);
    const t = setTimeout(() => window.print(), 50);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', fin); document.body.classList.remove('imprimiendo-doc'); };
  }, [imprimir]);
  if (!d) return null;
  async function ejecutar(e) {
    e.preventDefault();
    try {
      const ruta = { emitir: 'emitir', anular: 'anular', enviar: 'enviar' }[accion];
      const body = accion === 'anular' && d.estado !== 'emitida' ? { motivo: form.motivo } : form;
      await call(`/facturacion/${d.id}/${ruta}`, { method: 'POST', body });
      notify({ emitir: 'Documento emitido: la venta quedó registrada.', anular: 'Documento anulado.', enviar: 'Documento enviado por correo.' }[accion]);
      setAccion(null); setForm({}); cargar(); onCambio();
    } catch (x) { notify(x.message, 'error'); }
  }
  function registrarWhatsapp() {
    call(`/facturacion/${d.id}/whatsapp`, { method: 'POST', body: {} }).then(() => { cargar(); onCambio(); }).catch(() => {});
  }
  async function reabrir() {
    if (!window.confirm('¿Volver a borrador? Se quita la venta registrada con este folio (úsalo solo si el folio se ingresó mal).')) return;
    try { await call(`/facturacion/${d.id}/reabrir`, { method: 'POST', body: {} }); notify('El documento volvió a borrador.'); cargar(); onCambio(); } catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title={`${NOMBRE[d.docTipo]} ${d.folio ? `N° ${d.folio}` : `· borrador #${d.numero}`}`} wide onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={() => setImprimir(true)}>Imprimir / PDF</button>
      {d.estado === 'borrador' && <><button className="btn btn-ghost" onClick={() => { setAccion('anular'); setForm({ motivo: '' }); }}>Anular</button><button className="btn btn-primary" onClick={() => { setAccion('emitir'); setForm({ folio: '', estadoPago: d.formaPago === 'contado' ? 'pagado' : 'pendiente', medioPago: 'transferencia' }); }}>Registrar emisión</button></>}
      {d.estado === 'emitida' && <>
        {user.role === 'admin' && <button className="btn btn-ghost" onClick={reabrir}>Corregir folio</button>}
        <button className="btn btn-ghost" onClick={() => { setAccion('anular'); setForm({ motivo: '', folioNC: '' }); }}>Anular con NC</button>
        <button className="btn btn-ghost" onClick={() => { setAccion('enviar'); setForm({ para: d.cliente.correo || '' }); }}>Enviar por correo</button>
        {d.whatsapp && <a className="btn btn-primary" href={waLink(d.whatsapp.telefono, d.whatsapp.texto)} target="_blank" rel="noopener noreferrer" onClick={registrarWhatsapp} title={d.whatsapp.telefono ? `+${d.whatsapp.telefono}` : 'Sin teléfono: eliges el contacto en WhatsApp'}>Enviar por WhatsApp</a>}
      </>}
    </>}>
      <p className="muted small">
        <span className={'pill ' + EST[d.estado][1]}>{EST[d.estado][0]}</span>
        {d.pedido && <> · pedido {d.pedido}</>}
        {d.estado === 'emitida' && <> · {d.saldo > 0 ? <>saldo por cobrar <strong>{clp(d.saldo)}</strong></> : 'pagado'}</>}
        {d.emitidaAt && <> · emitida por {d.emitidaPor} el {fechaHora(d.emitidaAt)}</>}
        {(d.envios || []).length > 0 && <> · enviada {d.envios.length} {d.envios.length === 1 ? 'vez' : 'veces'} (última: {d.envios[d.envios.length - 1].para})</>}
      </p>
      <DocumentoImpreso d={d} />
      {accion && (
        <form className="panel fact-accion" onSubmit={ejecutar}>
          {accion === 'emitir' && <>
            <h3>Registrar emisión</h3>
            <ol className="small muted"><li>Emite el documento en <a href="https://www.sii.cl" target="_blank" rel="noopener noreferrer">sii.cl</a> (Servicios online → Factura electrónica → Sistema de facturación gratuito del SII) con estos mismos datos y montos.</li><li>Copia aquí el folio que asignó el SII.</li></ol>
            <div className="form-grid compact">
              <Field label="Folio SII"><input value={form.folio} onChange={(e) => setForm({ ...form, folio: e.target.value.replace(/\D/g, '') })} inputMode="numeric" maxLength={10} required autoFocus /></Field>
              <Field label="Estado de pago"><select value={form.estadoPago} onChange={(e) => setForm({ ...form, estadoPago: e.target.value })}><option value="pendiente">Pendiente (por cobrar)</option><option value="pagado">Ya pagado</option></select></Field>
              <Field label="Medio de pago"><select value={form.medioPago} onChange={(e) => setForm({ ...form, medioPago: e.target.value })}>{['transferencia', 'efectivo', 'debito', 'credito', 'otro'].map((m) => <option key={m}>{m}</option>)}</select></Field>
            </div>
          </>}
          {accion === 'anular' && <>
            <h3>{d.estado === 'emitida' ? 'Anular con nota de crédito' : 'Anular borrador'}</h3>
            {d.estado === 'emitida' && <p className="small muted">Un documento emitido no se borra: emite en el SII una nota de crédito por el total que lo anule e indica aquí su folio. El documento quedará saldado y saldrá de la cobranza.</p>}
            <div className="form-grid compact">
              <Field label="Motivo"><input value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} minLength={3} maxLength={200} required /></Field>
              {d.estado === 'emitida' && <Field label="Folio nota de crédito"><input value={form.folioNC} onChange={(e) => setForm({ ...form, folioNC: e.target.value.replace(/\D/g, '') })} inputMode="numeric" maxLength={10} required /></Field>}
            </div>
          </>}
          {accion === 'enviar' && <>
            <h3>Enviar por correo</h3>
            <div className="form-grid compact"><Field label="Para"><input type="email" value={form.para} onChange={(e) => setForm({ ...form, para: e.target.value })} maxLength={120} required /></Field></div>
          </>}
          <div className="panel-actions"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setAccion(null)}>Cancelar</button><button className="btn btn-primary btn-sm">Confirmar</button></div>
        </form>
      )}
      {imprimir && createPortal(<div className="print-area"><DocumentoImpreso d={d} /></div>, document.body)}
    </Modal>
  );
}

function Emisor() {
  const { call, notify, user } = useApp();
  const [e, setE] = useState(null);
  useEffect(() => { call('/facturacion/emisor').then(setE).catch((x) => notify(x.message, 'error')); }, [call, notify]);
  if (!e) return <p className="muted">Cargando…</p>;
  const admin = user.role === 'admin';
  async function guardar(ev) {
    ev.preventDefault();
    try { setE(await call('/facturacion/emisor', { method: 'PUT', body: e })); notify('Datos del emisor guardados.'); } catch (x) { notify(x.message, 'error'); }
  }
  const campo = (k, l, max, extra = {}) => <Field label={l}><input value={e[k] || ''} onChange={(x) => setE({ ...e, [k]: x.target.value })} maxLength={max} disabled={!admin} {...extra} /></Field>;
  return (
    <form className="panel form-grid" onSubmit={guardar}>
      <p className="muted small field-full">Aparecen en la copia impresa y en los correos. Deben coincidir con los registrados en el SII.</p>
      {campo('razonSocial', 'Razón social', 100, { required: true })}{campo('rut', 'RUT', 15)}{campo('giro', 'Giro', 80)}
      {campo('direccion', 'Dirección', 120)}{campo('comuna', 'Comuna', 40)}{campo('telefono', 'Teléfono', 20)}
      {campo('correo', 'Correo', 120, { type: 'email' })}
      {admin && <div className="field-full"><button className="btn btn-primary">Guardar</button></div>}
    </form>
  );
}

function PedidoAFactura({ onClose, onOk }) {
  const { call, notify } = useApp();
  const [pedidos, setPedidos] = useState([]);
  const [sel, setSel] = useState({ pedidoId: '', docTipo: 39 });
  useEffect(() => { call('/admin/tienda/orders').then((l) => setPedidos(l.filter((o) => o.estado !== 'cancelado' && !o.movId))).catch((x) => notify(x.message, 'error')); }, [call, notify]);
  async function crear(e) {
    e.preventDefault();
    try { const r = await call('/facturacion/desde-pedido', { method: 'POST', body: sel }); notify(`Borrador #${r.numero} creado desde el pedido. ${r.aviso || ''}`); onOk(r); } catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title="Documento desde un pedido" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" form="form-ped" disabled={!sel.pedidoId}>Crear borrador</button></>}>
      <form id="form-ped" className="form-grid compact" onSubmit={crear}>
        <Field label="Pedido" full><select value={sel.pedidoId} onChange={(e) => setSel({ ...sel, pedidoId: e.target.value })} required><option value="">Elige un pedido…</option>{pedidos.map((o) => <option key={o.id} value={o.id}>{o.numero} · {o.cliente.nombre} · {clp(o.total)}</option>)}</select></Field>
        <Field label="Documento" full><select value={sel.docTipo} onChange={(e) => setSel({ ...sel, docTipo: Number(e.target.value) })}>{TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        {pedidos.length === 0 && <p className="small muted field-full">No hay pedidos sin venta registrada.</p>}
      </form>
    </Modal>
  );
}

export default function Facturacion() {
  const { call, notify } = useApp();
  const [tab, setTab] = useState('docs');
  const [list, setList] = useState([]);
  const [estado, setEstado] = useState('');
  const [q, setQ] = useState('');
  const [editar, setEditar] = useState(null); // {} = nuevo; doc = editar
  const [ver, setVer] = useState(null);
  const [desdePedido, setDesdePedido] = useState(false);
  const cargar = useCallback(() => call(`/facturacion?estado=${estado}&q=${encodeURIComponent(q)}`).then(setList).catch((e) => notify(e.message, 'error')), [call, notify, estado, q]);
  useEffect(() => { const t = setTimeout(cargar, 200); return () => clearTimeout(t); }, [cargar]);
  const borradores = list.filter((f) => f.estado === 'borrador').length;
  return (
    <div className="page">
      <header className="page-head"><div><p className="eyebrow">Facturas y boletas</p><h1>Facturación</h1></div>
        {tab === 'docs' && <div className="row-actions"><button className="btn btn-ghost" onClick={() => setDesdePedido(true)}>Desde pedido</button><button className="btn btn-primary" onClick={() => setEditar({})}>Nuevo documento</button></div>}
      </header>
      <div className="tabs" role="tablist">{[['docs', 'Documentos'], ['emisor', 'Datos del emisor']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'emisor' && <Emisor />}
      {tab === 'docs' && <>
        <div className="filters">
          <label>Estado<select value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos</option><option value="borrador">Borradores</option><option value="emitida">Emitidos</option><option value="anulada">Anulados</option></select></label>
          <input type="search" placeholder="Buscar cliente, RUT, folio o pedido" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} aria-label="Buscar" />
        </div>
        {borradores > 0 && !estado && <p className="note">{borradores} borrador{borradores === 1 ? '' : 'es'} sin emitir. Emítelos en sii.cl y registra el folio para que pasen a ventas y a la cobranza.</p>}
        <Table rows={list} empty="Aún no hay documentos. Crea uno nuevo o desde un pedido de la tienda." columns={[
          { key: 'n', label: 'Documento', render: (f) => <button className="link-btn" onClick={() => setVer(f.id)}><strong>{NOMBRE[f.docTipo]}</strong><small className="muted block">{f.folio ? `Folio ${f.folio}` : `Borrador #${f.numero}`}{f.pedido ? ` · ${f.pedido}` : ''}</small></button> },
          { key: 'f', label: 'Fecha', render: (f) => fecha(f.fecha) },
          { key: 'c', label: 'Cliente', render: (f) => <>{f.cliente.razonSocial || <span className="muted">Sin cliente</span>}<small className="muted block">{f.cliente.rut}</small></> },
          { key: 't', label: 'Total', className: 'num', render: (f) => <strong>{clp(f.total)}</strong> },
          { key: 'e', label: 'Estado', render: (f) => <><span className={'pill ' + EST[f.estado][1]}>{EST[f.estado][0]}</span>{f.estado === 'emitida' && <small className="block muted">{f.saldo > 0 ? `Por cobrar ${clp(f.saldo)}` : 'Pagado'}</small>}</> },
          { key: 'a', label: '', className: 'acc', render: (f) => <div className="row-actions">{f.estado === 'borrador' && <button className="link-btn" onClick={() => setEditar(f)}>Editar</button>}<button className="link-btn" onClick={() => setVer(f.id)}>Ver</button></div> },
        ]} />
        <p className="note">Etapa actual: el documento se prepara aquí, se emite en el sistema gratuito del SII y se registra su folio. Al registrarlo, la venta entra al control de ventas, a «Por cobrar» y a los recordatorios automáticos de cobranza.</p>
      </>}
      {editar && <Editor doc={editar.id ? editar : null} onClose={() => setEditar(null)} onOk={(r) => { setEditar(null); cargar(); setVer(r.id); }} />}
      {desdePedido && <PedidoAFactura onClose={() => setDesdePedido(false)} onOk={(r) => { setDesdePedido(false); cargar(); setEditar(r); }} />}
      {ver && <Ver id={ver} onClose={() => setVer(null)} onCambio={cargar} />}
    </div>
  );
}
