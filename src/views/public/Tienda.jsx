import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useCart } from '../../lib/cart.jsx';
import { clp } from '../../lib/format.js';
import GiftCardArte from '../../components/GiftCardArte.jsx';

const GRUPOS = [
  { cat: 'Canastas', id: 'canastas', titulo: 'Canastas con despacho' },
  { cat: 'Cajas de vino', id: 'vinos', titulo: 'Cajas de vino con despacho' },
  { cat: 'Vinos', id: 'botellas', titulo: 'Botellas' },
  { cat: 'Gift cards', id: 'giftcards', titulo: 'Gift cards para regalar', sub: 'Digitales: las enviamos por WhatsApp o correo con un código para canjear' },
];

export function Qty({ value, onChange, label }) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Quitar uno">−</button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Agregar uno">+</button>
    </div>
  );
}

export function CartSummary({ editable = true }) {
  const cart = useCart();
  if (!cart.items.length) return <p className="muted">Tu carro está vacío</p>;
  return (
    <div className="cart-list">
      {cart.items.map((x) => (
        <div key={x.id} className="cart-row">
          {x.tipo === 'giftcard' ? <span className="cart-gc" aria-hidden="true">GC</span> : <img src={x.img} alt="" width="64" height="80" />}
          <div>
            <p className="cart-name">{x.nombre}</p>
            {editable ? <Qty value={x.qty} onChange={(q) => cart.setQty(x.id, q)} label={`Cantidad de ${x.nombre}`} /> : <p className="muted small">{x.qty} × {clp(x.precio)}</p>}
          </div>
          <strong>{clp(x.qty * x.precio)}</strong>
        </div>
      ))}
      <div className="cart-total"><span>{cart.hasFisico ? 'Total con despacho' : 'Total'}</span><strong>{clp(cart.total)}</strong></div>
    </div>
  );
}

export default function Tienda() {
  const cart = useCart();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [agregado, setAgregado] = useState('');

  useEffect(() => {
    document.title = 'Tienda · Campo Petrichor';
    api('/public/tienda/products').then((d) => { setData(d); cart.sync(d.productos); if (window.location.hash) setTimeout(() => document.querySelector(window.location.hash)?.scrollIntoView({ behavior: 'smooth' }), 80); }).catch((e) => setErr(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function agregar(p) {
    cart.add(p);
    setAgregado(p.id);
    setTimeout(() => setAgregado((a) => (a === p.id ? '' : a)), 1600);
  }

  return (
    <section className="section tienda">
      <div className="wrap tienda-grid">
        <div>
          <div className="section-head">
            <p className="kicker">Tienda</p>
            <h1>Canastas, vino y gift cards</h1>
            <p className="lead">La cosecha de la semana de nuestro huerto y nuestro Cabernet Sauvignon, directo a tu casa. Elige, nosotros preparamos el pedido y coordinamos contigo el día de entrega.</p>
          </div>
          {err && <p className="form-msg error">{err}</p>}
          {!data && !err && <p className="muted">Cargando productos…</p>}
          {data && GRUPOS.map((g) => {
            const ps = data.productos.filter((p) => p.categoria === g.cat);
            if (!ps.length) return null;
            return (
              <div key={g.id} id={g.id} className="grupo">
                <h2 className="grupo-tit">{g.titulo}</h2>
                {g.sub && <p className="muted grupo-sub">{g.sub}</p>}
                {g.id === 'canastas' && <Link to="/suscripcion" className="sus-banner"><span><strong>¿La quieres cada semana?</strong> Suscríbete con cobro automático a tu tarjeta. Pausa, salta o cancela en línea.</span><span className="sus-banner-cta">Ver suscripción →</span></Link>}
                <div className="productos">
                  {ps.map((p) => (
                    <article key={p.id} className={'producto' + (p.tipo === 'giftcard' ? ' producto-gc' : '')}>
                      {p.tipo === 'giftcard'
                        ? <div className="producto-gc-arte"><GiftCardArte producto={p.nombre.replace(/^Gift card /, '')} valor={p.precio} compacta /></div>
                        : <img src={p.img} alt={p.nombre} width="800" height="1000" loading="lazy" />}
                      <div className="producto-body">
                        <h3>{p.nombre}</h3>
                        <p>{p.descripcion}</p>
                        {p.contenido?.length > 0 && (
                          <details className="contenido">
                            <summary>Qué trae esta semana</summary>
                            <ul>{p.contenido.map((c) => <li key={c.nombre}>{c.cantidad.toLocaleString('es-CL')} {c.unidad === 'unidad' ? (c.cantidad > 1 ? 'unidades' : 'unidad') : c.unidad} de {c.nombre.toLowerCase()}</li>)}</ul>
                          </details>
                        )}
                        {p.disponibles !== null && p.disponibles > 0 && p.disponibles <= 5 && <p className="quedan">Quedan {p.disponibles} esta semana</p>}
                        <div className="producto-foot">
                          <div><strong className="precio-grande">{clp(p.precio)}</strong><span className="muted small">{p.detalle}</span></div>
                          {p.agotado
                            ? <span className="pill pill-warn">Agotado esta semana</span>
                            : <div className="producto-acc">
                              <button className="btn btn-primary" onClick={() => agregar(p)}>{agregado === p.id ? 'Agregado al carro' : 'Agregar al carro'}</button>
                              {['Canastas', 'Cajas de vino'].includes(p.categoria) && <Link className="text-link small" to={`/suscripcion?p=${p.id}#suscribirme`}>Quiero suscribirme</Link>}
                            </div>}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            );
          })}
          {data?.notaDespacho && <p className="note-store">{data.notaDespacho}</p>}
        </div>

        <aside className="cart-panel" aria-label="Tu carro">
          <h2>Tu carro</h2>
          <CartSummary />
          {cart.items.length > 0 && <button className="btn btn-primary btn-lg btn-block" onClick={() => nav('/tienda/pedido')}>Continuar con el pedido</button>}
          <p className="small muted">¿Dudas? <Link to="/#reservar">Escríbenos</Link></p>
        </aside>
      </div>
    </section>
  );
}
