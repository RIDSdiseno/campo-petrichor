import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { clp, fecha, validRut, fmtRut } from '../../lib/format.js';
import { Field } from '../../components/ui.jsx';
import { SITE } from '../../config/site.js';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const largo = (s) => { const d = new Date(s + 'T12:00:00'); return `${DIAS[d.getDay()]} ${d.getDate()} de ${d.toLocaleString('es-CL', { month: 'long' })}`; };
const unidades = (c) => `${c.cantidad.toLocaleString('es-CL')} ${c.unidad === 'unidad' ? '' : c.unidad + ' de '}${c.nombre.toLowerCase()}`;

// Envía al formulario de Transbank (o a la simulación local) con el token de inscripción.
export function irATransbank(url, token) {
  const f = document.createElement('form');
  f.method = 'POST';
  f.action = url;
  const i = document.createElement('input');
  i.type = 'hidden'; i.name = 'TBK_TOKEN'; i.value = token;
  f.appendChild(i);
  document.body.appendChild(f);
  f.submit();
}

function fechasPosibles(desde, dias, n = 8) {
  const out = [];
  const d = new Date(desde + 'T12:00:00');
  for (let i = 0; out.length < n && i < 60; i++) {
    if (dias.includes(d.getDay())) out.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

const PREGUNTAS = [
  ['¿Cuándo se cobra?', (p) => `${p.diasCobroAntes} días antes de cada entrega, así cosechamos solo lo que se va a despachar. Recibes la canasta ${p.diasEntrega.join(' o ')}.`],
  ['¿Puedo pausar, saltar una semana o cancelar?', () => 'Sí, cuando quieras y sin costo, desde tu enlace privado de suscripción. No hay compromiso de temporada ni permanencia mínima. Lo que ya se cobró y está en preparación se entrega.'],
  ['¿Ustedes ven mi tarjeta?', () => 'No. La inscribes en el formulario de Transbank (Webpay Oneclick). Nosotros solo vemos el tipo de tarjeta y sus últimos 4 dígitos. Al cancelar, borramos la inscripción en Transbank.'],
  ['¿Qué pasa si no hay cosecha suficiente?', () => 'Los suscriptores tienen prioridad: revisamos el stock antes de cobrar. Si algo no alcanza, no cobramos esa entrega y te escribimos para ver cómo seguir.'],
  ['¿Y si la tarjeta rechaza el cobro?', () => 'Reintentamos al día siguiente hasta 3 veces. Si sigue rechazando, la suscripción queda detenida y puedes inscribir otra tarjeta desde tu enlace.'],
  ['¿Puedo cambiar la canasta, la frecuencia o la dirección?', () => 'Sí, desde tu enlace privado. Los cambios aplican desde la próxima entrega que aún no se haya cobrado.'],
];

export default function Suscripcion() {
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ productId: '', qty: 1, frecuencia: 'semanal', primeraEntrega: '', nombre: '', telefono: '', correo: '', rut: '', direccion: '', comuna: '', nota: '', consentimiento: false, autorizaCobro: false, marketing: false, web: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  useEffect(() => {
    document.title = 'Suscripción · Campo Petrichor';
    api('/public/suscripciones/planes').then((d) => {
      setP(d);
      const q = new URLSearchParams(window.location.search).get('p');
      const inicial = d.productos.find((x) => x.id === q) || d.productos[0];
      setF((v) => ({ ...v, productId: inicial?.id || '', frecuencia: d.frecuencias[0]?.id || 'semanal', primeraEntrega: d.primeraEntrega }));
    }).catch((e) => setErr(e.message));
  }, []);
  const fechas = useMemo(() => (p ? fechasPosibles(p.primeraEntrega, p.diasEntregaNum) : []), [p]);
  const prod = p?.productos.find((x) => x.id === f.productId);
  const monto = prod ? prod.precioSuscripcion * f.qty : 0;

  async function enviar(e) {
    e.preventDefault();
    setErr('');
    if (f.rut && !validRut(f.rut)) return setErr('El RUT no es válido');
    if (!f.consentimiento) return setErr('Para continuar, acepta la política de privacidad');
    if (!f.autorizaCobro) return setErr('Para suscribirte, autoriza el cobro automático');
    setBusy(true);
    try {
      const r = await api('/public/suscripciones', { method: 'POST', body: { ...f, qty: Number(f.qty), rut: f.rut ? fmtRut(f.rut) : '' } });
      irATransbank(r.url, r.token);
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  return (
    <>
      <section className="section sus-hero">
        <div className="wrap sus-hero-grid">
          <div>
            <p className="kicker">Suscripción</p>
            <h1>La cosecha de Paine en tu mesa, sin tener que pedirla</h1>
            <p className="lead">Eliges tu canasta o caja y cada cuánto la quieres. Cobramos automáticamente a tu tarjeta antes de cada entrega y tú solo la recibes. Pausas, saltas o cancelas en línea cuando quieras.</p>
            <ul className="sus-puntos">
              <li><strong>Sin compromiso de temporada</strong> ni permanencia mínima</li>
              <li><strong>Prioridad de cosecha</strong> para suscriptores</li>
              <li><strong>Sabes lo que llega:</strong> el contenido de la semana está a la vista</li>
              <li><strong>Pago seguro con Transbank:</strong> nunca vemos tu tarjeta</li>
            </ul>
            <div className="hero-cta"><a className="btn btn-primary btn-lg" href="#suscribirme" onClick={(e) => { e.preventDefault(); document.getElementById('suscribirme')?.scrollIntoView({ behavior: 'smooth' }); }}>Quiero suscribirme</a></div>
          </div>
          <img src="/fotos/h-canasta.webp" alt="Canasta de la cosecha de Campo Petrichor" width="720" height="900" className="sus-hero-img" />
        </div>
      </section>

      <section className="section sus-pasos-wrap">
        <div className="wrap">
          <ol className="sus-pasos">
            <li><span>1</span><strong>Elige</strong><p>Canasta o caja, cantidad y frecuencia.</p></li>
            <li><span>2</span><strong>Inscribe tu tarjeta</strong><p>En el formulario de Transbank, una sola vez.</p></li>
            <li><span>3</span><strong>Cosechamos</strong><p>{p ? `${p.diasCobroAntes} días antes cobramos y cosechamos a pedido.` : 'Cobramos y cosechamos a pedido.'}</p></li>
            <li><span>4</span><strong>Recibes</strong><p>{p ? `Cada ${p.diasEntrega.join(' o ')}, con despacho incluido.` : 'Con despacho incluido.'}</p></li>
          </ol>
        </div>
      </section>

      <section className="section tienda" id="suscribirme">
        <div className="wrap tienda-grid">
          <form className="checkout" onSubmit={enviar} noValidate>
            <h2>Quiero suscribirme</h2>
            {err && <p className="form-msg error" role="alert">{err}</p>}
            {!p && !err && <p className="muted">Cargando…</p>}
            {p && !p.activo && <p className="form-msg">Las suscripciones no están abiertas por ahora. <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a>.</p>}
            {p?.activo && <>
              {p.pruebas && <p className="note">{p.simulado ? 'Modo simulación: no se usa Transbank ni se cobra nada.' : 'Ambiente de pruebas de Transbank: usa una tarjeta de prueba; no se cobra dinero real.'}</p>}
              <fieldset className="sus-planes">
                <legend className="field-label">Qué quieres recibir</legend>
                {p.productos.map((x) => (
                  <label key={x.id} className={'sus-plan' + (f.productId === x.id ? ' on' : '')}>
                    <input type="radio" name="plan" value={x.id} checked={f.productId === x.id} onChange={set('productId')} />
                    <img src={x.img} alt="" width="96" height="120" />
                    <span className="sus-plan-txt"><strong>{x.nombre}</strong><small>{x.detalle}</small></span>
                    <span className="sus-plan-precio">{x.precioSuscripcion < x.precio && <s>{clp(x.precio)}</s>}<strong>{clp(x.precioSuscripcion)}</strong><small>por entrega</small></span>
                  </label>
                ))}
              </fieldset>
              {prod?.contenido?.length > 0 && <p className="small muted sus-trae">Esta semana trae: {prod.contenido.map(unidades).join(', ')}.</p>}
              <div className="form-grid">
                <Field label="Frecuencia">
                  <div className="seg" role="radiogroup" aria-label="Frecuencia">
                    {p.frecuencias.map((x) => <button type="button" key={x.id} role="radio" aria-checked={f.frecuencia === x.id} className={f.frecuencia === x.id ? 'on' : ''} onClick={() => setF({ ...f, frecuencia: x.id })}>{x.nombre}</button>)}
                  </div>
                </Field>
                <Field label="Cantidad por entrega">
                  <select value={f.qty} onChange={set('qty')}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
                </Field>
                <Field label="Primera entrega" full>
                  <select value={f.primeraEntrega} onChange={set('primeraEntrega')}>{fechas.map((d) => <option key={d} value={d}>{largo(d)}</option>)}</select>
                </Field>
                <Field label="Nombre"><input value={f.nombre} onChange={set('nombre')} required autoComplete="name" maxLength={80} /></Field>
                <Field label="Teléfono (WhatsApp)"><input value={f.telefono} onChange={set('telefono')} required inputMode="tel" autoComplete="tel" placeholder="+56 9" maxLength={20} /></Field>
                <Field label="Correo" hint="Para la inscripción en Transbank"><input type="email" value={f.correo} onChange={set('correo')} required autoComplete="email" maxLength={120} /></Field>
                <Field label="RUT (opcional, si necesitas factura)"><input value={f.rut} onChange={set('rut')} onBlur={() => f.rut && validRut(f.rut) && setF({ ...f, rut: fmtRut(f.rut) })} maxLength={15} /></Field>
                <Field label="Dirección de despacho" full><input value={f.direccion} onChange={set('direccion')} required autoComplete="street-address" maxLength={160} placeholder="Calle, número, depto" /></Field>
                <Field label="Comuna" hint={p.comunas ? `Despachamos en: ${p.comunas}` : ''}><input value={f.comuna} onChange={set('comuna')} required autoComplete="address-level2" maxLength={60} /></Field>
                <Field label="Indicaciones (opcional)"><input value={f.nota} onChange={set('nota')} maxLength={400} placeholder="Conserjería, horario, alergias…" /></Field>
              </div>
              <input className="hp" tabIndex={-1} autoComplete="off" value={f.web} onChange={set('web')} aria-hidden="true" />
              <label className="check"><input type="checkbox" checked={f.autorizaCobro} onChange={set('autorizaCobro')} /><span>Autorizo a Campo Petrichor a cobrar <strong>{clp(monto)}</strong> a mi tarjeta {p.frecuencias.find((x) => x.id === f.frecuencia)?.nombre.toLowerCase()}, {p.diasCobroAntes} días antes de cada entrega, hasta que pause o cancele la suscripción.</span></label>
              <label className="check"><input type="checkbox" checked={f.consentimiento} onChange={set('consentimiento')} /><span>Acepto la <Link to="/privacidad" target="_blank">política de privacidad</Link> y el uso de mis datos para gestionar la suscripción y los despachos.</span></label>
              <label className="check"><input type="checkbox" checked={f.marketing} onChange={set('marketing')} /><span>Quiero recibir novedades de la cosecha (opcional)</span></label>
              <div className="form-actions"><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Abriendo Transbank…' : 'Inscribir tarjeta y suscribirme'}</button></div>
              <p className="small muted">Te llevamos al formulario seguro de Transbank. No se cobra nada al inscribir: el primer cobro es el {f.primeraEntrega ? fecha(new Date(new Date(f.primeraEntrega + 'T12:00:00').getTime() - p.diasCobroAntes * 864e5).toISOString().slice(0, 10)) : '—'}.</p>
            </>}
          </form>
          <aside className="cart-panel">
            <h2>Tu suscripción</h2>
            {prod ? <>
              <div className="cart-row simple"><span>{f.qty} × {prod.nombre}</span><strong>{clp(monto)}</strong></div>
              <div className="cart-row simple"><span>Frecuencia</span><span>{p.frecuencias.find((x) => x.id === f.frecuencia)?.nombre}</span></div>
              <div className="cart-row simple"><span>Despacho</span><span>Incluido</span></div>
              {f.primeraEntrega && <div className="cart-row simple"><span>Primera entrega</span><span>{largo(f.primeraEntrega)}</span></div>}
              <div className="cart-total"><span>Por entrega</span><strong>{clp(monto)}</strong></div>
              {p.descuentoPct > 0 && <p className="small txt-ok">Incluye {p.descuentoPct}% de descuento por suscribirte.</p>}
            </> : <p className="muted">Elige una canasta o caja.</p>}
            <p className="small muted">Pausa, salta o cancela en línea cuando quieras.</p>
          </aside>
        </div>
      </section>

      {p && (
        <section className="section">
          <div className="wrap narrow faq">
            <h2>Preguntas frecuentes</h2>
            {PREGUNTAS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a(p)}</p></details>)}
          </div>
        </section>
      )}
    </>
  );
}

const leerHash = () => Object.fromEntries(new URLSearchParams(window.location.hash.slice(1)));

export function SuscripcionListo() {
  const h = useMemo(leerHash, []);
  const [copiado, setCopiado] = useState(false);
  const enlace = h.k ? `${window.location.origin}/suscripcion/gestion#k=${h.k}` : '';
  useEffect(() => {
    document.title = 'Suscripción · Campo Petrichor';
    if (h.k) { try { localStorage.setItem('cp_sus', h.k); } catch { /* sin almacenamiento */ } history.replaceState(null, '', window.location.pathname); }
  }, [h.k]);
  const ok = h.e === 'ok';
  return (
    <section className="section tienda">
      <div className="wrap narrow">
        <p className="kicker">{ok ? 'Suscripción activa' : 'Suscripción'}</p>
        <h1>{ok ? `Listo, tu suscripción es la ${h.n}` : h.e === 'rechazada' ? 'No se completó la inscripción de la tarjeta' : 'No encontramos la inscripción'}</h1>
        {ok ? <>
          <p className="lead">Tu tarjeta quedó inscrita en Transbank. Te escribiremos por WhatsApp antes de la primera entrega.</p>
          <div className="panel-store">
            <h2>Guarda tu enlace privado</h2>
            <p className="small">Con él ves tus entregas y puedes pausar, saltar, cambiar o cancelar. No lo compartas: quien lo tenga puede gestionar tu suscripción.</p>
            <input className="enlace" value={enlace} readOnly onFocus={(e) => e.target.select()} aria-label="Enlace privado" />
            <div className="form-actions">
              <button className="btn btn-ghost" type="button" onClick={() => navigator.clipboard?.writeText(enlace).then(() => setCopiado(true))}>{copiado ? 'Copiado' : 'Copiar enlace'}</button>
              <a className="btn btn-primary" href={enlace}>Ver mi suscripción</a>
            </div>
          </div>
        </> : <>
          <p className="lead">{h.e === 'rechazada' ? 'Transbank no completó la inscripción (se anuló o la tarjeta no fue aceptada). No se hizo ningún cobro.' : 'Puede que el enlace haya expirado. No se hizo ningún cobro.'}</p>
          <div className="form-actions">
            {h.k ? <a className="btn btn-primary" href={enlace}>Intentar con otra tarjeta</a> : <Link className="btn btn-primary" to="/suscripcion#suscribirme">Intentar de nuevo</Link>}
            <a className="btn btn-ghost" href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">Escríbenos</a>
          </div>
        </>}
      </div>
    </section>
  );
}

const ESTADO = { activa: ['Activa', 'ok'], pausada: ['Pausada', 'mute'], 'pago-rechazado': ['Pago rechazado', 'warn'], cancelada: ['Cancelada', 'mute'], 'pendiente-tarjeta': ['Falta inscribir tarjeta', 'warn'] };
const COBRO = { aprobado: 'Pagado', rechazado: 'Rechazado', 'sin-stock': 'Sin cosecha: no se cobró', 'en-curso': 'En proceso', error: 'Error' };

async function gestion(path, k, opts = {}) {
  const res = await fetch('/api/public/suscripciones' + path, { method: opts.method || 'GET', headers: { 'X-Requested-With': 'fetch', 'X-Gestion': k, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error || 'Error');
  return j;
}

export function SuscripcionGestion() {
  const [k] = useState(() => { const h = leerHash().k; if (h) { try { localStorage.setItem('cp_sus', h); } catch { /* */ } return h; } try { return localStorage.getItem('cp_sus') || ''; } catch { return ''; } });
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [editar, setEditar] = useState(null);
  const [conf, setConf] = useState('');
  useEffect(() => {
    document.title = 'Mi suscripción · Campo Petrichor';
    if (window.location.hash) history.replaceState(null, '', window.location.pathname);
    if (!k) { setErr('Abre el enlace privado que recibiste al suscribirte.'); return; }
    gestion('/gestion', k).then(setS).catch((e) => setErr(e.message));
  }, [k]);
  async function accion(a) {
    setConf(''); setMsg(''); setErr('');
    try { const r = await gestion('/gestion/accion', k, { method: 'POST', body: { accion: a } }); setS({ ...s, ...r }); setMsg({ pausar: 'Suscripción pausada. No se harán cobros hasta que la reanudes.', reanudar: 'Suscripción reanudada.', saltar: 'Listo, saltamos esa entrega.', cancelar: 'Suscripción cancelada y tarjeta eliminada de Transbank.' }[a]); }
    catch (e) { setErr(e.message); }
  }
  async function guardar(e) {
    e.preventDefault();
    try { const r = await gestion('/gestion', k, { method: 'PUT', body: { ...editar, qty: Number(editar.qty) } }); setS({ ...s, ...r }); setEditar(null); setMsg('Cambios guardados.'); } catch (x) { setErr(x.message); }
  }
  async function tarjeta() {
    try { const r = await gestion('/gestion/tarjeta', k, { method: 'POST', body: {} }); irATransbank(r.url, r.token); } catch (e) { setErr(e.message); }
  }
  if (!s) return <section className="section tienda"><div className="wrap narrow"><h1>Mi suscripción</h1>{err ? <p className="form-msg error">{err}</p> : <p className="muted">Cargando…</p>}</div></section>;
  const [et, ec] = ESTADO[s.estado] || [s.estado, 'mute'];
  return (
    <section className="section tienda">
      <div className="wrap narrow">
        <p className="kicker">Mi suscripción · {s.numero}</p>
        <h1>{s.qty} × {s.producto}</h1>
        <p className="lead"><span className={'pill pill-' + ec}>{et}</span> {s.frecuenciaTxt} · {clp(s.monto)} por entrega</p>
        {msg && <p className="form-msg ok" role="status">{msg}</p>}
        {err && <p className="form-msg error" role="alert">{err}</p>}
        <div className="panel-store">
          <dl className="datos compact">
            {s.estado === 'activa' && <div><dt>Próxima entrega</dt><dd>{largo(s.proximaEntrega)}</dd></div>}
            {s.estado === 'activa' && <div><dt>Próximo cobro</dt><dd>{fecha(s.proximoCobro)}</dd></div>}
            <div><dt>Tarjeta</dt><dd>{s.tarjeta || '—'}</dd></div>
            <div><dt>Despacho</dt><dd>{s.cliente.direccion}, {s.cliente.comuna}</dd></div>
          </dl>
          {s.contenido?.length > 0 && <p className="small muted">Esta semana trae: {s.contenido.map(unidades).join(', ')}.</p>}
        </div>
        {s.estado !== 'cancelada' && (
          <div className="form-actions wrap-actions">
            {s.estado === 'activa' && <button className="btn btn-ghost" onClick={() => setConf('saltar')}>Saltar próxima entrega</button>}
            {s.estado === 'activa' && <button className="btn btn-ghost" onClick={() => accion('pausar')}>Pausar</button>}
            {s.estado === 'pausada' && <button className="btn btn-primary" onClick={() => accion('reanudar')}>Reanudar</button>}
            <button className="btn btn-ghost" onClick={() => setEditar({ qty: s.qty, frecuencia: s.frecuencia, direccion: s.cliente.direccion, comuna: s.cliente.comuna, telefono: '', nota: '' })}>Cambiar canasta o dirección</button>
            <button className={'btn ' + (s.estado === 'pago-rechazado' ? 'btn-primary' : 'btn-ghost')} onClick={tarjeta}>Cambiar tarjeta</button>
            <button className="btn btn-danger" onClick={() => setConf('cancelar')}>Cancelar suscripción</button>
          </div>
        )}
        {conf && (
          <div className="panel-store confirm-box" role="alertdialog">
            <p>{conf === 'cancelar' ? 'Se cancela la suscripción y se elimina tu tarjeta en Transbank. Lo ya cobrado y en preparación se entrega igual. ¿Continuar?' : `Saltamos la entrega del ${largo(s.proximaEntrega)} y no se cobra. ¿Continuar?`}</p>
            <div className="form-actions"><button className="btn btn-ghost" onClick={() => setConf('')}>Volver</button><button className={'btn ' + (conf === 'cancelar' ? 'btn-danger' : 'btn-primary')} onClick={() => accion(conf)}>{conf === 'cancelar' ? 'Sí, cancelar' : 'Sí, saltar'}</button></div>
          </div>
        )}
        {editar && (
          <form className="panel-store" onSubmit={guardar}>
            <h2>Cambiar suscripción</h2>
            <div className="form-grid">
              <Field label="Cantidad"><select value={editar.qty} onChange={(e) => setEditar({ ...editar, qty: e.target.value })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></Field>
              <Field label="Frecuencia"><select value={editar.frecuencia} onChange={(e) => setEditar({ ...editar, frecuencia: e.target.value })}>{s.frecuencias.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></Field>
              <Field label="Dirección" full><input value={editar.direccion} onChange={(e) => setEditar({ ...editar, direccion: e.target.value })} maxLength={160} required /></Field>
              <Field label="Comuna"><input value={editar.comuna} onChange={(e) => setEditar({ ...editar, comuna: e.target.value })} maxLength={60} required /></Field>
              <Field label="Teléfono (WhatsApp)"><input value={editar.telefono} onChange={(e) => setEditar({ ...editar, telefono: e.target.value })} maxLength={20} placeholder="Vacío = no cambia" /></Field>
              <Field label="Indicaciones" full><input value={editar.nota} onChange={(e) => setEditar({ ...editar, nota: e.target.value })} maxLength={400} /></Field>
            </div>
            <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setEditar(null)}>Cancelar</button><button className="btn btn-primary">Guardar</button></div>
          </form>
        )}
        {s.cobros.length > 0 && <>
          <h2 className="h-sub">Últimos cobros</h2>
          {s.cobros.map((c, i) => <div key={i} className="cart-row simple"><span>{fecha(c.fecha)} · entrega {fecha(c.entrega)}{c.pedido ? ` · ${c.pedido}` : ''}</span><span>{COBRO[c.estado] || c.estado} · <strong>{clp(c.monto)}</strong></span></div>)}
        </>}
        <p className="small muted">¿Dudas? <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a>.</p>
      </div>
    </section>
  );
}
