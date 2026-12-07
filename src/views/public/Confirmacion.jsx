import { useLocation, Link } from 'react-router-dom';
import { clp, fecha } from '../../lib/format.js';
import { SITE } from '../../config/site.js';

export default function Confirmacion() {
  const { state } = useLocation();
  let r = state;
  if (!r) { try { r = JSON.parse(sessionStorage.getItem('cp_ultimo_pedido')); } catch { r = null; } }
  if (!r) return <section className="section tienda"><div className="wrap narrow"><h1>Pedido</h1><p className="muted">No encontramos un pedido reciente en este navegador.</p><Link className="btn btn-primary" to="/tienda">Ir a la tienda</Link></div></section>;
  const t = r.transferencia;
  const tieneBanco = t && t.numeroCuenta;
  const wa = `${SITE.whatsapp}?text=${encodeURIComponent(`Hola, hice el pedido ${r.numero} por ${clp(r.total)} en la tienda.`)}`;
  return (
    <section className="section tienda">
      <div className="wrap narrow">
        <p className="kicker">Pedido recibido</p>
        <h1>Gracias, tu pedido es el {r.numero}</h1>
        <p className="lead">{r.entrega === 'despacho' ? <>Te escribiremos por WhatsApp para confirmar el día de despacho{r.fechaEntrega ? ` (pediste el ${fecha(r.fechaEntrega)})` : ''}.</> : null}{r.conGift ? ' Cuando confirmemos el pago te enviaremos la gift card con su código por WhatsApp o correo.' : ''}</p>
        <div className="panel-store">
          {r.items.map((x) => <div key={x.nombre} className="cart-row simple"><span>{x.qty} × {x.nombre}</span><strong>{clp(x.subtotal)}</strong></div>)}
          <div className="cart-total"><span>{r.entrega === 'despacho' ? 'Total con despacho' : 'Total'}</span><strong>{clp(r.total)}</strong></div>
        </div>
        {r.pago === 'transferencia' && (
          <div className="panel-store">
            <h2>Datos para transferir</h2>
            {tieneBanco ? (
              <dl className="datos compact">
                <div><dt>Banco</dt><dd>{t.banco}</dd></div>
                <div><dt>Tipo de cuenta</dt><dd>{t.tipoCuenta}</dd></div>
                <div><dt>Número</dt><dd>{t.numeroCuenta}</dd></div>
                <div><dt>Titular</dt><dd>{t.titular}</dd></div>
                <div><dt>RUT</dt><dd>{t.rut}</dd></div>
                {t.correo && <div><dt>Correo</dt><dd>{t.correo}</dd></div>}
                <div><dt>Asunto</dt><dd>{r.numero}</dd></div>
              </dl>
            ) : <p className="muted">Te enviaremos los datos de transferencia por WhatsApp.</p>}
          </div>
        )}
        <div className="form-actions">
          <a className="btn btn-primary" href={wa} target="_blank" rel="noopener noreferrer">Enviar comprobante por WhatsApp</a>
          <Link className="text-link" to="/">Volver al inicio</Link>
        </div>
      </div>
    </section>
  );
}
