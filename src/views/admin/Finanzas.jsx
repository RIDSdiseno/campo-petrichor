import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table, Modal, Field } from '../../components/ui.jsx';
import { clp, fecha, fechaHora, hoy, MESES, DOC_CORTO } from '../../lib/format.js';
import ResumenFinanciero from './ResumenFinanciero.jsx';

const TRAMOS = [['alDia', 'Al día'], ['d1_30', '1 a 30 días'], ['d31_60', '31 a 60'], ['d61_90', '61 a 90'], ['d90', 'Más de 90']];
const docTxt = (d) => `${DOC_CORTO[d.docTipo]} ${d.folio || ''}`.trim();

function Flujo({ meses }) {
  const max = Math.max(1, ...meses.flatMap((m) => [m.entradas, m.salidas]));
  const W = 720, H = 200, step = W / 12, bw = 16;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H + 28}`} role="img" aria-label="Entradas y salidas de dinero por mes">
      {[0.5, 1].map((g) => <line key={g} x1="0" x2={W} y1={H - g * H} y2={H - g * H} className="grid" />)}
      {meses.map((m, i) => { const x = i * step + step / 2; const he = (Math.max(0, m.entradas) / max) * H; const hs = (Math.max(0, m.salidas) / max) * H; return (
        <g key={m.mes}>
          <rect x={x - bw - 1} y={H - he} width={bw} height={he} rx="3" className="bar-v"><title>{`${MESES[i]} entradas ${clp(m.entradas)}`}</title></rect>
          <rect x={x + 1} y={H - hs} width={bw} height={hs} rx="3" className="bar-c"><title>{`${MESES[i]} salidas ${clp(m.salidas)}`}</title></rect>
          <text x={x} y={H + 20} textAnchor="middle" className="axis">{MESES[i]}</text>
        </g>
      ); })}
    </svg>
  );
}

function Resumen({ ir }) {
  const { call, notify } = useApp();
  const [d, setD] = useState(null);
  useEffect(() => { call('/finanzas/resumen').then(setD).catch((e) => notify(e.message, 'error')); }, [call, notify]);
  if (!d) return <p className="muted">Cargando…</p>;
  const tot = d.meses.reduce((a, m) => ({ e: a.e + m.entradas, s: a.s + m.salidas }), { e: 0, s: 0 });
  const mes = d.meses[new Date().getMonth()];
  const aging = (t, tipo) => (
    <section className="panel">
      <div className="panel-head"><h2>{tipo === 'venta' ? 'Por cobrar' : 'Por pagar'}</h2><button className="link-btn" onClick={() => ir(tipo === 'venta' ? 'cobrar' : 'pagar')}>Ver detalle</button></div>
      <p className="big-num">{clp(t.total)} <small className="muted">· {t.docs} documentos</small></p>
      {TRAMOS.map(([k, l]) => <div key={k} className="catbar"><span>{l}</span><div><i className={k === 'alDia' ? '' : 'warn'} style={{ width: `${t.total ? (t[k] / t.total) * 100 : 0}%` }} /></div><strong>{clp(t[k])}</strong></div>)}
    </section>
  );
  return (
    <>
      <div className="kpis">
        <div className="kpi"><span>Entró este mes</span><strong>{clp(mes.entradas)}</strong><small>Cobros y ventas pagadas</small></div>
        <div className="kpi"><span>Salió este mes</span><strong>{clp(mes.salidas)}</strong><small>Pagos a proveedores</small></div>
        <div className="kpi kpi-accent"><span>Saldo del mes</span><strong>{clp(mes.entradas - mes.salidas)}</strong><small>Entradas − salidas</small></div>
        <div className="kpi"><span>Cartola por conciliar</span><strong>{d.bancoPendientes}</strong><small><button className="link-btn small" onClick={() => ir('banco')}>Ir al banco</button></small></div>
      </div>
      <section className="panel">
        <div className="panel-head"><h2>Flujo de caja {d.anio}</h2><div className="legend"><i className="lg-v" />Entradas <i className="lg-c" />Salidas</div></div>
        <Flujo meses={d.meses} />
        <div className="year-tot"><div><span>Entradas año</span><strong>{clp(tot.e)}</strong></div><div><span>Salidas año</span><strong>{clp(tot.s)}</strong></div><div><span>Saldo año</span><strong>{clp(tot.e - tot.s)}</strong></div><div><span>Plazo de pago por defecto</span><strong>{d.plazoDias} días</strong></div></div>
      </section>
      <div className="grid-2">{aging(d.porCobrar, 'venta')}{aging(d.porPagar, 'compra')}</div>
      <section className="panel">
        <h2>Próximos 30 días</h2>
        <Table rows={d.proximos} empty="No hay vencimientos en los próximos 30 días." columns={[
          { key: 'v', label: 'Vence', render: (x) => <>{fecha(x.vence)}<small className="muted block">{x.enDias === 0 ? 'Hoy' : `En ${x.enDias} días`}</small></> },
          { key: 't', label: 'Tipo', render: (x) => <span className={'pill ' + (x.tipo === 'venta' ? 'pill-ok' : 'pill-warn')}>{x.tipo === 'venta' ? 'Entra' : 'Sale'}</span> },
          { key: 'd', label: 'Documento', render: (x) => <>{docTxt(x)}<small className="muted block">{x.razonSocial || x.categoria}</small></> },
          { key: 's', label: 'Saldo', className: 'num', render: (x) => <strong>{clp(x.saldo)}</strong> },
        ]} />
      </section>
    </>
  );
}

function AbonoModal({ doc, onClose, onOk }) {
  const { call, notify } = useApp();
  const [f, setF] = useState({ fecha: hoy(), monto: doc.saldo, medio: 'transferencia', referencia: '' });
  async function ok(e) {
    e.preventDefault();
    try { await call('/finanzas/abonos', { method: 'POST', body: { movId: doc.id, ...f, monto: Number(f.monto) } }); notify(doc.tipo === 'venta' ? 'Cobro registrado.' : 'Pago registrado.'); onOk(); }
    catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title={`${doc.tipo === 'venta' ? 'Registrar cobro' : 'Registrar pago'} · ${docTxt(doc)}`} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" form="abono">Guardar</button></>}>
      <p className="muted">Total {clp(doc.total)} · pagado {clp(doc.pagado)} · <strong>saldo {clp(doc.saldo)}</strong></p>
      <form id="abono" className="form-grid" onSubmit={ok}>
        <Field label="Fecha"><input type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} required /></Field>
        <Field label="Monto"><input type="number" min="1" max={doc.saldo} value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} required /></Field>
        <Field label="Medio"><select value={f.medio} onChange={(e) => setF({ ...f, medio: e.target.value })}>{['transferencia', 'efectivo', 'debito', 'credito', 'cheque', 'otro'].map((m) => <option key={m}>{m}</option>)}</select></Field>
        <Field label="Referencia (opcional)"><input value={f.referencia} onChange={(e) => setF({ ...f, referencia: e.target.value })} maxLength={120} placeholder="N° operación, cheque…" /></Field>
      </form>
      {doc.abonos.length > 0 && <><h3>Abonos anteriores</h3>{doc.abonos.map((a) => <p key={a.id} className="small">{fecha(a.fecha)} · {clp(a.monto)} · {a.medio}{a.referencia ? ` · ${a.referencia}` : ''}</p>)}</>}
    </Modal>
  );
}

function FichaTercero({ t, tipo, onClose }) {
  const { call, notify } = useApp();
  const [docs, setDocs] = useState([]);
  const [gest, setGest] = useState([]);
  const [msg, setMsg] = useState(null);
  const [c, setC] = useState({ nombre: t.contacto.nombre || t.nombre, telefono: t.contacto.telefono, correo: t.contacto.correo, plazo: t.contacto.plazo ?? '' });
  const [g, setG] = useState({ canal: 'whatsapp', nota: '', compromiso: '' });
  const [abono, setAbono] = useState(null);
  const cargar = useCallback(() => {
    call(`/finanzas/documentos?tipo=${tipo}&estado=todos&rutKey=${encodeURIComponent(t.rutKey)}`).then(setDocs).catch((e) => notify(e.message, 'error'));
    if (tipo === 'venta') { call(`/finanzas/gestiones?rutKey=${encodeURIComponent(t.rutKey)}`).then(setGest).catch(() => {}); call(`/finanzas/cobranza/mensaje?rutKey=${encodeURIComponent(t.rutKey)}`).then(setMsg).catch(() => {}); }
  }, [call, notify, t.rutKey, tipo]);
  useEffect(() => { cargar(); }, [cargar]);
  async function guardarContacto() {
    try { await call(`/finanzas/contactos/${encodeURIComponent(t.rutKey)}`, { method: 'PUT', body: { ...c, plazo: c.plazo === '' ? null : Number(c.plazo) } }); notify('Contacto guardado.'); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  async function gestion(canal) {
    try { await call('/finanzas/gestiones', { method: 'POST', body: { rutKey: t.rutKey, ...g, canal: canal || g.canal } }); setG({ canal: 'whatsapp', nota: '', compromiso: '' }); notify('Gestión registrada.'); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  const tel = (c.telefono || '').replace(/\D/g, '');
  const pend = docs.filter((x) => x.saldo > 0);
  return (
    <Modal title={t.nombre} wide onClose={onClose}>
      <p className="muted">{t.rut || 'Sin RUT'} · saldo <strong>{clp(t.saldo)}</strong>{t.vencido ? <> · vencido <strong className="txt-warn">{clp(t.vencido)}</strong></> : null}</p>
      {t.rutKey !== 'BOLETAS' && t.rutKey !== 'SIN-RUT' && (
        <div className="form-grid compact">
          <Field label="Contacto"><input value={c.nombre} onChange={(e) => setC({ ...c, nombre: e.target.value })} maxLength={80} /></Field>
          <Field label="Teléfono / WhatsApp"><input value={c.telefono} onChange={(e) => setC({ ...c, telefono: e.target.value })} maxLength={20} /></Field>
          <Field label="Correo"><input type="email" value={c.correo} onChange={(e) => setC({ ...c, correo: e.target.value })} maxLength={120} /></Field>
          <Field label="Plazo de pago (días)" hint="Vacío = plazo por defecto"><input type="number" min="0" max="365" value={c.plazo} onChange={(e) => setC({ ...c, plazo: e.target.value })} /></Field>
          <div className="field-full"><button className="btn btn-ghost btn-sm" onClick={guardarContacto}>Guardar contacto</button></div>
        </div>
      )}
      <h3>Documentos</h3>
      <Table rows={docs} empty="Sin documentos." columns={[
        { key: 'd', label: 'Documento', render: (x) => <>{docTxt(x)}<small className="muted block">{fecha(x.fecha)}</small></> },
        { key: 'v', label: 'Vence', render: (x) => (x.saldo > 0 ? <span className={x.diasVencido ? 'txt-warn' : ''}>{fecha(x.vence)}{x.diasVencido ? ` (+${x.diasVencido} d)` : ''}</span> : '—') },
        { key: 't', label: 'Total', className: 'num', render: (x) => clp(x.total) },
        { key: 's', label: 'Saldo', className: 'num', render: (x) => <strong>{clp(x.saldo)}</strong> },
        { key: 'a', label: '', className: 'acc', render: (x) => (x.saldo > 0 ? <button className="link-btn" onClick={() => setAbono(x)}>{tipo === 'venta' ? 'Registrar cobro' : 'Registrar pago'}</button> : <span className="pill pill-ok">Pagado</span>) },
      ]} />
      {tipo === 'venta' && pend.length > 0 && msg && (
        <>
          <h3>Cobranza</h3>
          <textarea className="msg-cobro" rows="7" value={msg.texto} readOnly />
          <div className="panel-actions">
            <a className={'btn btn-primary btn-sm' + (tel ? '' : ' disabled')} href={tel ? `https://wa.me/${tel}?text=${encodeURIComponent(msg.texto)}` : undefined} target="_blank" rel="noopener noreferrer" onClick={() => tel && gestion('whatsapp')}>Enviar por WhatsApp</a>
            <a className={'btn btn-ghost btn-sm' + (c.correo ? '' : ' disabled')} href={c.correo ? `mailto:${c.correo}?subject=${encodeURIComponent(msg.asunto)}&body=${encodeURIComponent(msg.texto)}` : undefined} onClick={() => c.correo && gestion('correo')}>Enviar por correo</a>
            <button className="btn btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(msg.texto).then(() => notify('Mensaje copiado'))}>Copiar mensaje</button>
          </div>
          {!tel && !c.correo && <p className="note">Agrega teléfono o correo del contacto para enviar el recordatorio.</p>}
        </>
      )}
      {tipo === 'venta' && (
        <>
          <h3>Gestiones de cobranza</h3>
          <div className="form-grid compact">
            <Field label="Canal"><select value={g.canal} onChange={(e) => setG({ ...g, canal: e.target.value })}>{['whatsapp', 'correo', 'llamada', 'presencial', 'otro'].map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Compromiso de pago (opcional)"><input type="date" value={g.compromiso} onChange={(e) => setG({ ...g, compromiso: e.target.value })} /></Field>
            <Field label="Nota" full><input value={g.nota} onChange={(e) => setG({ ...g, nota: e.target.value })} maxLength={500} placeholder="Qué se conversó" /></Field>
            <div className="field-full"><button className="btn btn-ghost btn-sm" onClick={() => gestion()}>Registrar gestión</button></div>
          </div>
          {gest.map((x) => <p key={x.id} className="small">{fechaHora(x.at)} · {x.canal} · {x.por}{x.compromiso ? ` · compromiso ${fecha(x.compromiso)}` : ''}{x.nota ? ` — ${x.nota}` : ''}</p>)}
        </>
      )}
      {abono && <AbonoModal doc={abono} onClose={() => setAbono(null)} onOk={() => { setAbono(null); cargar(); }} />}
    </Modal>
  );
}

function Terceros({ tipo }) {
  const { call, notify } = useApp();
  const [list, setList] = useState([]);
  const [ver, setVer] = useState(null);
  const [todos, setTodos] = useState(false);
  const cargar = useCallback(() => call(`/finanzas/terceros?tipo=${tipo}`).then(setList).catch((e) => notify(e.message, 'error')), [call, notify, tipo]);
  useEffect(() => { cargar(); }, [cargar]);
  const rows = todos ? list : list.filter((t) => t.saldo > 0);
  return (
    <>
      <div className="filters"><label className="check"><input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} /><span>Mostrar también {tipo === 'venta' ? 'clientes' : 'proveedores'} al día</span></label></div>
      <Table rowKey={(t) => t.rutKey} rows={rows} empty={tipo === 'venta' ? 'No hay saldos por cobrar.' : 'No hay saldos por pagar.'} columns={[
        { key: 'n', label: tipo === 'venta' ? 'Cliente' : 'Proveedor', render: (t) => <button className="link-btn" onClick={() => setVer(t)}><strong>{t.nombre}</strong><small className="muted block">{t.rut || '—'}</small></button> },
        { key: 'c', label: 'Contacto', render: (t) => <span className="small">{t.contacto.telefono || t.contacto.correo || <span className="muted">Sin contacto</span>}</span> },
        { key: 's', label: 'Saldo', className: 'num', render: (t) => <strong>{clp(t.saldo)}</strong> },
        { key: 'v', label: 'Vencido', className: 'num', render: (t) => (t.vencido ? <span className="txt-warn">{clp(t.vencido)}<small className="block">hasta {t.maxDias} días</small></span> : '—') },
        { key: 'g', label: 'Última gestión', render: (t) => (t.ultimaGestion ? <span className="small">{fecha(t.ultimaGestion.at.slice(0, 10))} · {t.ultimaGestion.canal}</span> : <span className="muted small">—</span>) },
        { key: 'a', label: '', className: 'acc', render: (t) => <button className="link-btn" onClick={() => setVer(t)}>{tipo === 'venta' ? 'Cobrar' : 'Ver'}</button> },
      ]} />
      {ver && <FichaTercero t={ver} tipo={tipo} onClose={() => { setVer(null); cargar(); }} />}
    </>
  );
}

const PROP = {
  PERFECTO: ['Perfecto', 'pill-ok'], COMBINADO: ['Combinado', 'pill-ok'], YA_PAGADA: ['Ya pagado', 'pill-mute'],
  SUGERIDO: ['Sugerido', 'pill-warn'], SIN_MATCH: ['Sin match', 'pill-alerta'],
};

function Banco() {
  const { call, notify } = useApp();
  const [estado, setEstado] = useState('pendiente');
  const [data, setData] = useState({ movimientos: [], conteo: {}, motivos: {} });
  const [filtro, setFiltro] = useState('');
  const [archivo, setArchivo] = useState(null);
  const [cuenta, setCuenta] = useState('Cuenta principal');
  const [sug, setSug] = useState(null);
  const [sel, setSel] = useState({});
  const [desc, setDesc] = useState(null);
  const [busy, setBusy] = useState(false);
  const cargar = useCallback(() => call(`/finanzas/banco?estado=${estado}`).then(setData).catch((e) => notify(e.message, 'error')), [call, notify, estado]);
  useEffect(() => { setFiltro(''); cargar(); }, [cargar]);
  const lista = filtro ? data.movimientos.filter((b) => b.propuesta?.tipo === filtro) : data.movimientos;
  const perfectos = data.movimientos.filter((b) => b.propuesta?.tipo === 'PERFECTO' && !b.posibleDuplicado);

  async function importar(e) {
    e.preventDefault();
    if (!archivo) return notify('Elige el archivo de la cartola (CSV).', 'error');
    const leer = (enc) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsText(archivo, enc); });
    let csv = await leer('utf-8');
    if (csv.includes('�')) csv = await leer('windows-1252');
    try {
      const r = await call('/finanzas/banco/import', { method: 'POST', body: { csv, cuenta, archivo: archivo.name } });
      notify([`${r.nuevos} movimientos nuevos`, r.repetidos && `${r.repetidos} ya estaban`, r.posibles && `${r.posibles} posibles duplicados (revísalos)`, r.autoDescartados && `${r.autoDescartados} descartados solos`].filter(Boolean).join(', ') + '.');
      setArchivo(null); e.target.reset(); cargar();
    } catch (x) { notify(x.message, 'error'); }
  }
  async function confirmar(b) {
    const asignaciones = b.propuesta.asignaciones.map((a) => ({ movId: a.movId, monto: a.monto, accion: a.accion }));
    try { await call(`/finanzas/banco/${b.id}/conciliar`, { method: 'POST', body: { asignaciones } }); notify(b.propuesta.tipo === 'YA_PAGADA' ? 'Movimiento vinculado al documento ya pagado.' : 'Movimiento conciliado y pago registrado.'); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  async function confirmarPerfectos() {
    setBusy(true);
    try { const r = await call('/finanzas/banco/confirmar-perfectos', { method: 'POST', body: { ids: perfectos.map((b) => b.id) } }); notify(`${r.confirmados} movimientos conciliados${r.omitidos ? `; ${r.omitidos} quedaron para revisar` : ''}.`); cargar(); } catch (x) { notify(x.message, 'error'); }
    setBusy(false);
  }
  async function abrir(b) {
    try {
      const r = await call(`/finanzas/banco/${b.id}/sugerencias`);
      setSug(r);
      const pre = {};
      for (const a of b.propuesta?.asignaciones || []) if (a.accion === 'abono') pre[a.movId] = a.monto;
      const first = r.candidatos[0];
      setSel(Object.keys(pre).length ? pre : first && first.saldo === Math.abs(b.monto) ? { [first.id]: first.saldo } : {});
    } catch (x) { notify(x.message, 'error'); }
  }
  async function conciliar() {
    const asignaciones = Object.entries(sel).filter(([, m]) => Number(m) > 0).map(([movId, monto]) => ({ movId, monto: Number(monto) }));
    try { await call(`/finanzas/banco/${sug.movimiento.id}/conciliar`, { method: 'POST', body: { asignaciones } }); notify('Movimiento conciliado y pago registrado.'); setSug(null); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  async function descartar(e) {
    e.preventDefault();
    try { await call(`/finanzas/banco/${desc.b.id}/clasificar`, { method: 'POST', body: { estado: 'ignorado', motivo: desc.motivo, categoria: desc.categoria, observacion: desc.observacion } }); setDesc(null); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  async function restaurar(b) {
    try { await call(`/finanzas/banco/${b.id}/clasificar`, { method: 'POST', body: { estado: 'pendiente' } }); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  async function deshacer(b) {
    if (!window.confirm('¿Deshacer la conciliación? Se borran los pagos que registró y el movimiento vuelve a "Por conciliar".')) return;
    try { await call(`/finanzas/banco/${b.id}/deshacer`, { method: 'POST', body: {} }); notify('Conciliación deshecha.'); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  const asignado = Object.values(sel).reduce((a, m) => a + (Number(m) || 0), 0);

  return (
    <>
      <section className="panel">
        <h2>Cargar cartola</h2>
        <p className="muted small">Descarga la cartola desde tu banco en formato CSV (fecha, descripción o glosa, cargos/abonos o monto y, si viene, RUT). Los repetidos se ignoran; los que coinciden en día, pagador y monto con otro quedan marcados como posible duplicado.</p>
        <form className="import-form" onSubmit={importar}>
          <label className="file"><input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => setArchivo(e.target.files[0] || null)} /><span>{archivo ? archivo.name : 'Elegir cartola CSV…'}</span></label>
          <input value={cuenta} onChange={(e) => setCuenta(e.target.value)} aria-label="Cuenta" className="w-auto" maxLength={60} />
          <button className="btn btn-primary">Importar</button>
        </form>
      </section>
      <div className="filters">
        <label>Mostrar<select value={estado} onChange={(e) => setEstado(e.target.value)}><option value="pendiente">Por conciliar</option><option value="conciliado">Conciliados</option><option value="ignorado">Descartados / sin documento</option><option value="">Todos</option></select></label>
        {estado === 'pendiente' && perfectos.length > 0 && <button className="btn btn-primary btn-sm" disabled={busy} onClick={confirmarPerfectos}>{busy ? 'Conciliando…' : `Confirmar ${perfectos.length} perfecto${perfectos.length === 1 ? '' : 's'}`}</button>}
      </div>
      {estado === 'pendiente' && Object.keys(data.conteo).length > 0 && (
        <div className="chips prop-chips" role="group" aria-label="Filtrar por propuesta">
          <button type="button" className={!filtro ? 'on' : ''} aria-pressed={!filtro} onClick={() => setFiltro('')}>Todos ({data.movimientos.length})</button>
          {Object.keys(PROP).filter((k) => data.conteo[k]).map((k) => <button key={k} type="button" className={filtro === k ? 'on' : ''} aria-pressed={filtro === k} onClick={() => setFiltro(filtro === k ? '' : k)}>{PROP[k][0]} ({data.conteo[k]})</button>)}
        </div>
      )}
      <Table rows={lista} empty="No hay movimientos en esta vista." columns={[
        { key: 'f', label: 'Fecha', render: (b) => fecha(b.fecha) },
        { key: 'd', label: 'Descripción', render: (b) => <span className="small">{b.descripcion}{b.documento && <small className="muted block">Doc {b.documento}</small>}{b.posibleDuplicado && <small className="txt-warn block">Posible duplicado: {b.posibleDuplicado}</small>}{b.categoria && <small className="muted block">{b.categoria}{b.observacion ? ` · ${b.observacion}` : ''}</small>}</span> },
        { key: 'm', label: 'Monto', className: 'num', render: (b) => <strong className={b.monto < 0 ? 'txt-warn' : 'txt-ok'}>{clp(b.monto)}</strong> },
        { key: 'p', label: estado === 'pendiente' ? 'Propuesta' : 'Resultado', render: (b) => (b.propuesta
          ? <div className="small"><span className={'pill ' + PROP[b.propuesta.tipo][1]}>{PROP[b.propuesta.tipo][0]}</span>{b.propuesta.asignaciones.length > 0 && <small className="block">→ {b.propuesta.asignaciones.map((a) => `${a.doc}${a.monto !== a.saldo && a.accion === 'abono' ? ` (${clp(a.monto)})` : ''}`).join(', ')}{b.propuesta.asignaciones[0].razonSocial ? ` · ${b.propuesta.asignaciones[0].razonSocial}` : ''}</small>}<small className="muted block">{b.propuesta.motivo}</small></div>
          : b.asignaciones?.length ? <span className="small">→ {b.asignaciones.map((a) => a.doc + (a.vinculo ? ' (vínculo)' : '')).join(', ')}</span> : <span className={'pill ' + (b.estado === 'conciliado' ? 'pill-ok' : 'pill-mute')}>{b.estado === 'conciliado' ? 'Conciliado' : 'Descartado'}</span>) },
        { key: 'a', label: '', className: 'acc', render: (b) => (b.estado === 'pendiente'
          ? <div className="row-actions">{['PERFECTO', 'COMBINADO', 'YA_PAGADA'].includes(b.propuesta?.tipo) && <button className="link-btn" onClick={() => confirmar(b)}>Confirmar</button>}<button className="link-btn" onClick={() => abrir(b)}>{b.propuesta?.tipo === 'SUGERIDO' ? 'Revisar' : 'Elegir'}</button><button className="link-btn" onClick={() => setDesc({ b, motivo: b.monto > 0 ? 'PASARELA' : 'OTRO', categoria: '', observacion: '' })}>Descartar</button></div>
          : b.estado === 'conciliado' ? <button className="link-btn" onClick={() => deshacer(b)}>Deshacer</button>
            : <button className="link-btn" onClick={() => restaurar(b)}>Restaurar</button>) },
      ]} />
      {sug && (
        <Modal title={`Conciliar ${clp(sug.movimiento.monto)} del ${fecha(sug.movimiento.fecha)}`} wide onClose={() => setSug(null)} footer={<><span className="muted small mf-total">Asignado {clp(asignado)} de {clp(Math.abs(sug.movimiento.monto))}</span><button className="btn btn-ghost" onClick={() => setSug(null)}>Cancelar</button><button className="btn btn-primary" disabled={!asignado} onClick={conciliar}>Conciliar</button></>}>
          <p className="muted small">{sug.movimiento.descripcion}</p>
          <p className="small">{sug.tipo === 'venta' ? 'Facturas por cobrar' : 'Compras por pagar'} sugeridas (por monto, RUT y folio):</p>
          <Table rows={sug.candidatos} empty="No hay documentos con saldo que calcen. Puedes descartarlo con un motivo." columns={[
            { key: 's', label: '', className: 'acc', render: (x) => <input type="checkbox" aria-label="Usar" checked={sel[x.id] !== undefined} onChange={(e) => { const n = { ...sel }; if (e.target.checked) n[x.id] = Math.min(x.saldo, Math.abs(sug.movimiento.monto) - asignado) || x.saldo; else delete n[x.id]; setSel(n); }} /> },
            { key: 'd', label: 'Documento', render: (x) => <>{docTxt(x)}<small className="muted block">{x.razonSocial || x.categoria} · {fecha(x.fecha)}</small></> },
            { key: 'sa', label: 'Saldo', className: 'num', render: (x) => clp(x.saldo) },
            { key: 'm', label: 'Asignar', render: (x) => (sel[x.id] !== undefined ? <input type="number" min="1" max={x.saldo} value={sel[x.id]} onChange={(e) => setSel({ ...sel, [x.id]: e.target.value })} className="w-num" /> : null) },
          ]} />
        </Modal>
      )}
      {desc && (
        <Modal title={`Descartar ${clp(desc.b.monto)} del ${fecha(desc.b.fecha)}`} onClose={() => setDesc(null)} footer={<><button className="btn btn-ghost" onClick={() => setDesc(null)}>Cancelar</button><button className="btn btn-primary" form="form-descartar">Descartar</button></>}>
          <form id="form-descartar" className="form-grid compact" onSubmit={descartar}>
            <p className="muted small field-full">{desc.b.descripcion}</p>
            <label className="field field-full"><span className="field-label">Motivo</span><select value={desc.motivo} onChange={(e) => setDesc({ ...desc, motivo: e.target.value })}>{Object.entries(data.motivos).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="field field-full"><span className="field-label">Categoría (opcional)</span><input value={desc.categoria} maxLength={60} placeholder="Ej: comisión bancaria, abono Transbank, aporte de socios" onChange={(e) => setDesc({ ...desc, categoria: e.target.value })} /></label>
            <label className="field field-full"><span className="field-label">Observación (opcional)</span><input value={desc.observacion} maxLength={200} onChange={(e) => setDesc({ ...desc, observacion: e.target.value })} /></label>
            {['TRASPASO', 'NO_ES_CLIENTE'].includes(desc.motivo) && <p className="small muted field-full">Los próximos movimientos de este mismo pagador se descartarán solos al importar.</p>}
          </form>
        </Modal>
      )}
    </>
  );
}

export default function Finanzas() {
  const [tab, setTab] = useState('tablero');
  return (
    <div className="page">
      <header className="page-head"><div><p className="eyebrow">Lo que entra y lo que sale</p><h1>Finanzas y cobranza</h1></div></header>
      <div className="tabs" role="tablist">{[['tablero', 'Resumen financiero'], ['resumen', 'Flujo de caja'], ['cobrar', 'Por cobrar'], ['pagar', 'Por pagar'], ['banco', 'Banco']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'tablero' && <ResumenFinanciero />}
      {tab === 'resumen' && <Resumen ir={setTab} />}
      {tab === 'cobrar' && <Terceros key="v" tipo="venta" />}
      {tab === 'pagar' && <Terceros key="c" tipo="compra" />}
      {tab === 'banco' && <Banco />}
      <p className="note">Módulos adaptados de la intranet de RIDS (cuentas por cobrar, cobranza y conciliación bancaria). Los datos de contacto y la cartola son datos personales: solo los ven perfiles Administrador y Contador, y cada consulta queda en la auditoría.</p>
    </div>
  );
}
