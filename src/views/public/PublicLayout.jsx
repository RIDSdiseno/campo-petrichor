import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import Wordmark from '../../components/Wordmark.jsx';
import CookieBanner from '../../components/CookieBanner.jsx';
import { Flores } from '../../components/Campo.jsx';
import Flori from '../../components/Flori.jsx';
import { SITE } from '../../config/site.js';
import { CartProvider, useCart } from '../../lib/cart.jsx';

const IG_PATH = 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5h.01';
// Flor (con tallo y hoja) para el acceso del equipo al sistema interno.
const IconoFlor = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 12.5V22" stroke="#5E9A55" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    <path d="M12 18.2c-2.7 0-4.4-1.5-4.9-3.8 2.4 0 4.3 1.3 4.9 3.8Z" fill="#7DB36F" />
    <path d="M12 16.4c2.4 0 3.9-1.3 4.3-3.3-2.1 0-3.8 1.1-4.3 3.3Z" fill="#7DB36F" />
    {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="12" cy="4.4" rx="2.3" ry="3" transform={`rotate(${r} 12 8.3)`} fill="#F27D76" stroke="#C9564F" strokeWidth=".6" />)}
    <circle cx="12" cy="8.3" r="2.1" fill="#FFE550" stroke="#D9A400" strokeWidth=".6" />
  </svg>
);

export const IconoIG = ({ size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IG_PATH} /></svg>;
export const IconoWA = ({ size = 26 }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.4.4 0 0 0 0-.4c0-.1-.6-1.4-.8-1.9s-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3Z" /></svg>;

function CartLink() {
  const { count } = useCart();
  return <Link to="/tienda" className="cart-link" aria-label={`Carro, ${count} productos`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7h14l-1.5 12h-11L5 7Zm4 0a3 3 0 0 1 6 0" /></svg>{count > 0 && <span>{count}</span>}</Link>;
}

export default function PublicLayout() {
  return <CartProvider><Layout /></CartProvider>;
}

function Layout() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    setOpen(false);
    if (/^#[\w-]+$/.test(hash)) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 50);
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  const links = [['#nosotros', 'Nosotros'], ['#campo', 'Lo que hacemos'], ['#visitanos', 'Visítanos']];
  const solid = scrolled || pathname !== '/';
  const { count } = useCart();
  return (
    <div className="site">
      <header className={'nav' + (solid ? ' nav-solid' : '')}>
        <Link to="/" className="brand" aria-label="Campo Petrichor, inicio"><Wordmark size={44} /></Link>
        <nav className={'nav-links' + (open ? ' open' : '')} aria-label="Principal">
          {links.map(([h, l]) => <Link key={h} to={'/' + h}>{l}</Link>)}
          <Link to="/tienda">Tienda</Link>
          <Link to="/suscripcion#suscribirme" className="btn btn-ghost btn-sm">Quiero suscribirme</Link>
          <Link to="/#reservar" className="btn btn-primary btn-sm">Reservar</Link>
        </nav>
        <a className="ig-link" href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label="Síguenos en Instagram"><IconoIG /></a>
        <CartLink />
        <Link to="/admin" className="equipo-link" aria-label="Acceso equipo" data-tip="Acceso equipo"><IconoFlor /></Link>
        <button className="nav-toggle" aria-label="Menú" aria-expanded={open} onClick={() => setOpen((o) => !o)}><span /><span /></button>
      </header>

      <main><Outlet /></main>

      <Flores className="pie-flores" suelo="#1E4B46" semilla={23} densidad={52} />
      <footer className="footer">
        <div className="footer-grid">
          <div>
            <Wordmark size={56} light />
            <p className="footer-script">Tierra · Cultivo · Vino</p>
            <p className="footer-muted">{SITE.principios}<br />{SITE.ubicacion}, {SITE.region}</p>
          </div>
          <div>
            <h4>Contacto</h4>
            <p><a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp {SITE.telefonoReservas}</a></p>
            <p><a href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram {SITE.instagramUser}</a></p>
            <p><a href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer">Cómo llegar</a></p>
          </div>
          <div>
            <h4>Información</h4>
            <p><Link to="/privacidad">Política de privacidad</Link></p>
            <p><Link to="/tienda">Tienda online</Link></p>
            <p><Link to="/suscripcion">Suscripción semanal o mensual</Link></p>
            <p><Link to="/suscripcion/gestion">Mi suscripción</Link></p>
            <p><Link to="/derechos">Ejercer mis derechos</Link></p>
          </div>
        </div>
        <div className="footer-legal">
          <span>© {new Date().getFullYear()} {SITE.nombre} · Paine, Chile</span>
          <a className="credit" href="https://rids.cl" target="_blank" rel="noopener" aria-label="Sitio creado por RIDS, soluciones tecnológicas e informáticas"><span>Sitio creado por</span><img src="/rids-blanco.webp" alt="RIDS" width="344" height="120" /></a>
        </div>
      </footer>

      <div className="mobile-bar">
        <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        {pathname.startsWith('/tienda') && count > 0 && pathname !== '/tienda/pedido' ? <Link to="/tienda/pedido" className="mb-main">Ver mi pedido</Link> : <Link to={pathname.startsWith('/tienda') ? '/suscripcion#suscribirme' : '/tienda'} className="mb-main">{pathname.startsWith('/tienda') ? 'Quiero suscribirme' : 'Tienda'}</Link>}
        <a href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer">Cómo llegar</a>
      </div>
      <a className="wa-flotante" href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp"><IconoWA /><span>Escríbenos</span></a>
      <Flori />
      <CookieBanner />
    </div>
  );
}
