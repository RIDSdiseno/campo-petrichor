import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table, Modal, Field, Confirm } from '../../components/ui.jsx';
import { clp, fecha, fechaHora } from '../../lib/format.js';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const ESTADO = { activa: ['Activa', 'ok'], pausada: ['Pausada', 'mute'], 'pago-rechazado': ['Pago rechazado', 'warn'], cancelada: ['Cancelada', 'mute'], 'pendiente-tarjeta': ['Sin tarjeta', 'warn'] };
const COBRO = { aprobado: 'Aprobado', rechazado: 'Rechazado', 'sin-stock': 'Sin stock (no se cobró)', 'en-curso': 'En curso', error: 'Error' };
const AMB = { integracion: 'Transbank · ambiente de pruebas', produccion: 'Transbank · producción', simulado: 'Simulación local (sin cobros)' };

function Config({ c, onClose, onOk }) {
  const { call, notify } = useApp();
  const [f, setF] = useState({ ...c });
  const tog = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  async function ok(e) {
    e.preventDefault();
    try { await call('/admin/suscripciones/config', { method: 'PUT', body: f }); notify('Configuración guardada.'); onOk(); } catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title="Configurar suscripciones" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" form="cfgsus">Guardar</button></>}>
      <form id="cfgsus" className="form-grid" onSubmit={ok}>
        <label className="check field-full"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /><span>Aceptar nuevas suscripciones en el sitio</span></label>
        <label className="check field-full"><input type="checkbox" checked={f.cobroAutomatico} onChange={(e) => setF({ ...f, cobroAutomatico: e.target.checked })} /><span>Cobrar automáticamente (si se apaga, se cobra desde aquí con "Cobrar ahora")</span></label>
        <div className="field field-full"><span className="field-label">Frecuencias ofrecidas</span><div className="chips">{[['semanal', 'Semanal'], ['quincenal', 'Quincenal'], ['mensual', 'Mensual']].map(([k, l]) => <label key={k} className="check"><input type="checkbox" checked={f.frecuencias.includes(k)} onChange={() => tog('frecuencias', k)} /><span>{l}</span></label>)}</div></div>
        <div className="field field-full"><span className="field-label">Días de entrega</span><div className="chips">{DIAS.map((d, i) => <label key={d} className="check"><input type="checkbox" checked={f.diasEntrega.includes(i)} onChange={() => tog('diasEntrega', i)} /><span>{d}</span></label>)}</div></div>
        <Field label="Cobrar días antes de la entrega" hint="Tiempo para cosechar a pedido"><input type="number" min="0" max="6" value={f.diasCobroAntes} onChange={(e) => setF({ ...f, diasCobroAntes: Number(e.target.value) })} /></Field>
        <Field label="Descuento por suscribirse (%)" hint="0 = mismo precio de la tienda"><input type="number" min="0" max="40" value={f.descuentoPct} onChange={(e) => setF({ ...f, descuentoPct: Number(e.target.value) })} /></Field>
        <Field label="Comunas de despacho" full hint="Se muestra en el formulario"><input value={f.comunas} onChange={(e) => setF({ ...f, comunas: e.target.value })} maxLength={400} placeholder="Paine, Buin, Santiago…" /></Field>
      </form>
    </Modal>
  );
}

function Detalle({ s, onClose, onAccion, puede }) {
  const [et, ec] = ESTADO[s.estado] || [s.estado, 'mute'];
  return (
    <Modal title={`${s.numero} · ${s.cliente.nombre}`} wide onClose={onClose}>
      <p><span className={'pill pill-' + ec}>{et}</span> {s.qty} × {s.producto} · {s.frecuenciaTxt} · <strong>{clp(s.monto)}</strong></p>
      {s.alerta && <p className="form-msg error">{s.alerta}</p>}
      <dl className="datos compact">
        <div><dt>Próxima entrega</dt><dd>{s.estado === 'activa' ? fecha(s.proximaEntrega) : '—'}</dd></div>
        <div><dt>Próximo cobro</dt><dd>{s.proximoCobro ? fecha(s.proximoCobro) : '—'}</dd></div>
        <div><dt>Tarjeta</dt><dd>{s.tarjeta || '—'}</dd></div>
        <div><dt>Contacto</dt><dd>{s.cliente.telefono} · {s.cliente.correo}</dd></div>
        <div><dt>Despacho</dt><dd>{s.cliente.direccion}, {s.cliente.comuna}</dd></div>
        {s.nota && <div><dt>Indicaciones</dt><dd>{s.nota}</dd></div>}
      </dl>
      {puede && s.estado !== 'cancelada' && (
        <div className="panel-actions">
          {s.estado === 'activa' && <button className="btn btn-primary btn-sm" onClick={() => onAccion(s, 'cobrar')}>Cobrar ahora</button>}
          {s.estado === 'activa' && <button className="btn btn-ghost btn-sm" onClick={() => onAccion(s, 'saltar')}>Saltar entrega</button>}
          {s.estado === 'activa' && <button className="btn btn-ghost btn-sm" onClick={() => onAccion(s, 'pausar')}>Pausar</button>}
          {['pausada', 'pago-rechazado'].includes(s.estado) && <button className="btn btn-ghost btn-sm" onClick={() => onAccion(s, 'reanudar')}>Reanudar</button>}
          <button className="btn btn-danger btn-sm" onClick={() => onAccion(s, 'cancelar')}>Cancelar</button>
        </div>
      )}
      <h3>Cobros</h3>
      <Table rows={s.cobros.map((c, i) => ({ ...c, id: i }))} empty="Aún no hay cobros." columns={[
        { key: 'f', label: 'Fecha', render: (c) => <>{fecha(c.fecha)}<small className="muted block">entrega {fecha(c.entrega)}</small></> },
        { key: 'e', label: 'Resultado', render: (c) => <><span className={c.estado === 'aprobado' ? 'txt-ok' : c.estado === 'en-curso' ? '' : 'txt-warn'}>{COBRO[c.estado] || c.estado}</span>{c.detalle && <small className="muted block">{c.detalle}</small>}</> },
        { key: 'a', label: 'Autorización', render: (c) => <span className="small">{c.autorizacion || (c.codigo !== undefined && c.codigo !== null ? `código ${c.codigo}` : '—')}<small className="muted block">{c.buyOrder}</small></span> },
        { key: 'p', label: 'Pedido', render: (c) => c.pedido || '—' },
        { key: 'm', label: 'Monto', className: 'num', render: (c) => clp(c.monto) },
      ]} />
      <h3>Historial</h3>
      {s.historial.map((h, i) => <p key={i} className="small">{fechaHora(h.at)} · {h.por} — {h.txt}</p>)}
    </Modal>
  );
}

export default function Suscripciones() {
  const { call, notify, user } = useApp();
  const [d, setD] = useState(null);
  const [ver, setVer] = useState(null);
  const [cfg, setCfg] = useState(false);
  const [conf, setConf] = useState(null);
  const [filtro, setFiltro] = useState('vigentes');
  const puede = ['admin', 'contador'].includes(user.role);
  const cargar = useCallback(() => call('/admin/suscripciones').then((r) => { setD(r); setVer((v) => (v ? r.suscripciones.find((x) => x.id === v.id) : v)); }).catch((e) => notify(e.message, 'error')), [call, notify]);
  useEffect(() => { cargar(); }, [cargar]);

  async function ejecutar(s, accion) {
    setConf(null);
    try {
      const r = await call(`/admin/suscripciones/${s.id}/accion`, { method: 'POST', body: { accion } });
      const res = r.resultado;
      notify(accion === 'cobrar' ? (res?.aprobados ? 'Cobro aprobado: el pedido quedó pagado en Pedidos.' : res?.sinStock ? 'No alcanza el stock: no se cobró.' : res?.rechazados ? 'La tarjeta rechazó el cobro.' : 'Revisa el detalle del cobro.') : 'Listo.', accion === 'cobrar' && !res?.aprobados ? 'error' : undefined);
      cargar();
    } catch (x) { notify(x.message, 'error'); }
  }
  async function procesar() {
    try { const r = await call('/admin/suscripciones/procesar', { method: 'POST', body: {} }); notify(r.ocupado ? 'Ya hay un proceso de cobro corriendo.' : `${r.revisadas} revisadas · ${r.aprobados} cobradas · ${r.rechazados} rechazadas · ${r.sinStock} sin stock`); cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  if (!d) return <p className="muted">Cargando…</p>;
  const rows = d.suscripciones.filter((s) => (filtro === 'vigentes' ? s.estado !== 'cancelada' : filtro === 'alertas' ? s.alerta || s.estado === 'pago-rechazado' : true));
  const pas = d.pasarela;
  return (
    <>
      <div className="kpis">
        <div className="kpi kpi-accent"><span>Suscripciones activas</span><strong>{d.kpis.activas}</strong><small>{d.kpis.pausadas} pausadas</small></div>
        <div className="kpi"><span>Ingreso mensual estimado</span><strong>{clp(d.kpis.mensualEstimado)}</strong><small>Según frecuencias activas</small></div>
        <div className="kpi"><span>Por cobrar próximos 7 días</span><strong>{clp(d.kpis.proximos7)}</strong><small>Cobro {d.config.diasCobroAntes} días antes de la entrega</small></div>
        <div className="kpi"><span>Requieren atención</span><strong className={d.kpis.alertas ? 'txt-warn' : ''}>{d.kpis.alertas}</strong><small><button className="link-btn small" onClick={() => setFiltro('alertas')}>Ver</button></small></div>
      </div>
      <section className="panel">
        <div className="panel-head"><h2>Cobro con tarjeta</h2><span className={'pill ' + (pas.ambiente === 'produccion' && pas.listo ? 'pill-ok' : 'pill-warn')}>{AMB[pas.ambiente]}</span></div>
        <p className="small muted">Webpay Oneclick Mall · comercio {pas.comercio || '—'} · tienda {pas.tienda || '—'}. La tarjeta se inscribe en Transbank; aquí solo quedan el tipo y los últimos 4 dígitos.
          {pas.ambiente !== 'produccion' && ' Para cobrar de verdad, contrata Oneclick Mall con Transbank y configura TBK_AMBIENTE=produccion con tus códigos y llave en el archivo .env.'}
          {pas.ambiente === 'produccion' && !pas.listo && ' Faltan TBK_COMERCIO, TBK_COMERCIO_TIENDA o TBK_API_KEY.'}</p>
        <p className="small">Entregas: {d.config.diasEntrega.map((x) => DIAS[x]).join(', ')} · frecuencias: {d.config.frecuencias.join(', ')} · descuento {d.config.descuentoPct}% · {d.config.cobroAutomatico ? 'cobro automático cada hora' : 'cobro automático apagado'} · nuevas suscripciones {d.config.activo ? 'abiertas' : 'cerradas'}</p>
        {puede && <div className="panel-actions">{user.role === 'admin' && <button className="btn btn-ghost btn-sm" onClick={() => setCfg(true)}>Configurar</button>}<button className="btn btn-ghost btn-sm" onClick={procesar}>Procesar cobros de hoy</button><a className="btn btn-ghost btn-sm" href="/suscripcion" target="_blank" rel="noopener noreferrer">Ver página pública</a></div>}
      </section>
      <div className="filters"><label>Mostrar<select value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="vigentes">Vigentes</option><option value="alertas">Requieren atención</option><option value="todas">Todas</option></select></label></div>
      <Table rows={rows} empty="Aún no hay suscripciones." columns={[
        { key: 'n', label: 'Suscripción', render: (s) => <button className="link-btn" onClick={() => setVer(s)}><strong>{s.numero}</strong><small className="muted block">{s.cliente.nombre} · {s.cliente.comuna}</small></button> },
        { key: 'p', label: 'Plan', render: (s) => <span className="small">{s.qty} × {s.producto}<small className="muted block">{s.frecuenciaTxt}</small></span> },
        { key: 'e', label: 'Estado', render: (s) => { const [t, c] = ESTADO[s.estado] || [s.estado, 'mute']; return <><span className={'pill pill-' + c}>{t}</span>{s.alerta && <small className="txt-warn block">{s.alerta}</small>}</>; } },
        { key: 'x', label: 'Próxima entrega', render: (s) => (s.estado === 'activa' ? <>{fecha(s.proximaEntrega)}<small className="muted block">cobro {fecha(s.proximoCobro)}</small></> : '—') },
        { key: 'm', label: 'Monto', className: 'num', render: (s) => <strong>{clp(s.monto)}</strong> },
        { key: 'a', label: '', className: 'acc', render: (s) => <button className="link-btn" onClick={() => setVer(s)}>Ver</button> },
      ]} />
      {ver && <Detalle s={ver} puede={puede} onClose={() => setVer(null)} onAccion={(s, a) => (['cancelar', 'cobrar'].includes(a) ? setConf({ s, a }) : ejecutar(s, a))} />}
      {cfg && <Config c={d.config} onClose={() => setCfg(false)} onOk={() => { setCfg(false); cargar(); }} />}
      {conf && <Confirm text={conf.a === 'cobrar' ? `Se cobrará ${clp(conf.s.monto)} a la tarjeta de ${conf.s.cliente.nombre} por la entrega del ${fecha(conf.s.proximaEntrega)} y se creará el pedido pagado. ¿Continuar?` : `Se cancela ${conf.s.numero} y se elimina la tarjeta inscrita en Transbank. ¿Continuar?`} yes={conf.a === 'cobrar' ? 'Cobrar' : 'Cancelar suscripción'} danger={conf.a === 'cancelar'} onYes={() => ejecutar(conf.s, conf.a)} onNo={() => setConf(null)} />}
    </>
  );
}
