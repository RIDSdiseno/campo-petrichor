import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useCart } from '../../lib/cart.jsx';
import { clp, validRut, fmtRut, hoy } from '../../lib/format.js';
import { Field } from '../../components/ui.jsx';
import { CartSummary } from './Tienda.jsx';
import { SITE } from '../../config/site.js';

export default function Checkout() {
  const cart = useCart();
  const nav = useNavigate();
  const [f, setF] = useState({ nombre: '', telefono: '', correo: '', rut: '', direccion: '', comuna: '', fechaEntrega: '', gcPara: '', gcDe: '', gcMensaje: '', pago: 'transferencia', nota: '', consentimiento: false, marketing: false, web: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  useEffect(() => { document.title = 'Tu pedido · Campo Petrichor'; }, []);

  async function enviar(e) {
    e.preventDefault();
    setErr('');
    if (!cart.items.length) return setErr('Tu carro está vacío');
    if (f.rut && !validRut(f.rut)) return setErr('El RUT no es válido');
    if (!f.consentimiento) return setErr('Para enviar, acepta la política de privacidad');
    setBusy(true);
    try {
      const r = await api('/public/tienda/orders', { method: 'POST', body: { ...f, rut: f.rut ? fmtRut(f.rut) : '', items: cart.items.map((x) => ({ id: x.id, qty: x.qty })) } });
      try { sessionStorage.setItem('cp_ultimo_pedido', JSON.stringify(r)); } catch { /* sin almacenamiento */ }
      cart.clear();
      nav('/tienda/confirmacion', { state: r });
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  if (!cart.items.length) {
    return <section className="section tienda"><div className="wrap narrow"><h1>Tu pedido</h1><p className="muted">Tu carro está vacío.</p><Link className="btn btn-primary" to="/tienda">Ir a la tienda</Link></div></section>;
  }

  return (
    <section className="section tienda">
      <div className="wrap tienda-grid">
        <form className="checkout" onSubmit={enviar} noValidate>
          <p className="kicker"><Link to="/tienda">Tienda</Link> · {cart.hasFisico ? 'Datos de despacho' : 'Datos del regalo'}</p>
          <h1>Tu pedido</h1>
          <div className="form-grid">
            <Field label="Nombre"><input value={f.nombre} onChange={set('nombre')} required autoComplete="name" maxLength={80} /></Field>
            <Field label="Teléfono (WhatsApp)"><input value={f.telefono} onChange={set('telefono')} required inputMode="tel" autoComplete="tel" placeholder="+56 9" maxLength={20} /></Field>
            <Field label="Correo (opcional)"><input type="email" value={f.correo} onChange={set('correo')} autoComplete="email" maxLength={120} /></Field>
            <Field label="RUT (opcional, si necesitas factura)"><input value={f.rut} onChange={set('rut')} onBlur={() => f.rut && validRut(f.rut) && setF({ ...f, rut: fmtRut(f.rut) })} maxLength={15} /></Field>
            {cart.hasFisico && <>
              <Field label="Dirección de despacho" full><input value={f.direccion} onChange={set('direccion')} required autoComplete="street-address" maxLength={160} placeholder="Calle, número, depto" /></Field>
              <Field label="Comuna"><input value={f.comuna} onChange={set('comuna')} required autoComplete="address-level2" maxLength={60} /></Field>
              <Field label="Día preferido (opcional)" hint="Lo confirmamos por WhatsApp"><input type="date" min={hoy()} value={f.fechaEntrega} onChange={set('fechaEntrega')} /></Field>
            </>}
            {cart.hasGift && <>
              <p className="field-full subform">Datos de la gift card</p>
              <Field label="Para"><input value={f.gcPara} onChange={set('gcPara')} required maxLength={60} placeholder="Nombre de quien la recibe" /></Field>
              <Field label="De (opcional)"><input value={f.gcDe} onChange={set('gcDe')} maxLength={60} placeholder={f.nombre || 'Tu nombre'} /></Field>
              <Field label="Mensaje (opcional)" full><textarea rows="2" value={f.gcMensaje} onChange={set('gcMensaje')} maxLength={240} /></Field>
            </>}
            <fieldset className="pago field-full">
              <legend className="field-label">Forma de pago</legend>
              <label className={'pago-op' + (f.pago === 'transferencia' ? ' on' : '')}>
                <input type="radio" name="pago" value="transferencia" checked={f.pago === 'transferencia'} onChange={set('pago')} />
                <span><b>Transferencia bancaria</b><small>Te mostramos los datos al confirmar el pedido</small></span>
              </label>
              <label className={'pago-op' + (f.pago === 'whatsapp' ? ' on' : '')}>
                <input type="radio" name="pago" value="whatsapp" checked={f.pago === 'whatsapp'} onChange={set('pago')} />
                <span><b>Coordinar por WhatsApp</b><small>Te escribimos al {f.telefono || 'teléfono indicado'}</small></span>
              </label>
            </fieldset>
            <Field label="Nota (opcional)" full><textarea rows="2" value={f.nota} onChange={set('nota')} maxLength={500} placeholder="Indicaciones para el despacho" /></Field>
            <input className="hp" tabIndex="-1" autoComplete="off" value={f.web} onChange={set('web')} aria-hidden="true" />
            <label className="check field-full">
              <input type="checkbox" checked={f.consentimiento} onChange={set('consentimiento')} />
              <span>Acepto que Campo Petrichor use mis datos para preparar, cobrar y entregar este pedido, según la <Link to="/privacidad">política de privacidad</Link></span>
            </label>
            <label className="check field-full">
              <input type="checkbox" checked={f.marketing} onChange={set('marketing')} />
              <span>Quiero recibir novedades de temporada (opcional)</span>
            </label>
          </div>
          {err && <p className="form-msg error" role="alert">{err}</p>}
          <div className="form-actions">
            <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Enviando…' : `Confirmar pedido · ${clp(cart.total)}`}</button>
            <a className="text-link" href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">Prefiero escribir por WhatsApp</a>
          </div>
        </form>
        <aside className="cart-panel" aria-label="Resumen">
          <h2>Resumen</h2>
          <CartSummary />
          <p className="small muted">{cart.hasFisico ? 'El despacho está incluido en el valor de las canastas y cajas de vino.' : 'Las gift cards son digitales: no tienen despacho.'}</p>
        </aside>
      </div>
    </section>
  );
}
