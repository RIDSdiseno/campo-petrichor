import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { ROLES } from '../../lib/format.js';
import Logo from '../../components/Logo.jsx';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import Movimientos from './Movimientos.jsx';
import Sii from './Sii.jsx';
import Solicitudes from './Solicitudes.jsx';
import Usuarios from './Usuarios.jsx';
import Cuenta from './Cuenta.jsx';
import Menu from './Menu.jsx';
import TiendaAdmin from './TiendaAdmin.jsx';
import Inventario from './Inventario.jsx';
import Finanzas from './Finanzas.jsx';
import Privacidad from './Privacidad.jsx';
import Bitacora from './Bitacora.jsx';
import Facturacion from './Facturacion.jsx';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const I = {
  resumen: 'M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z',
  ventas: 'M4 17l5-5 4 4 7-8M15 8h5v5',
  compras: 'M5 5h2l2 10h9l2-7H8M10 20a1 1 0 1 0 0-.1M17 20a1 1 0 1 0 0-.1',
  sii: 'M6 3h9l4 4v14H6V3Zm9 0v4h4M9 12h7M9 16h7',
  solicitudes: 'M4 5h16v11H8l-4 4V5Z',
  usuarios: 'M9 11a4 4 0 1 0 0-.1M2 20c1-4 4-6 7-6s6 2 7 6M17 11a3 3 0 1 0 0-.1M18 14c2 .5 3.5 2.5 4 5',
  cuenta: 'M12 15a3 3 0 1 0 0-.1M19 12l2-1-2-4-2 .5-1.5-1L15 4h-6l-.5 2.5-1.5 1L5 7l-2 4 2 1v1l-2 1 2 4 2-.5 1.5 1L9 21h6l.5-2.5 1.5-1 2 .5 2-4-2-1v-1Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  tienda: 'M5 7h14l-1.5 12h-11L5 7Zm4 0a3 3 0 0 1 6 0',
  inventario: 'M3 8l9-5 9 5v8l-9 5-9-5V8Zm0 0l9 5 9-5M12 13v8',
  finanzas: 'M3 7h18v10H3V7Zm9 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6 10h.01M18 14h.01',
  privacidad: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3Zm-3 9l2 2 4-4',
  facturacion: 'M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4M10 11h4M10 14h2',
  bitacora: 'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 0v18M11 8h4M11 12h4',
};
export const Icon = ({ d, size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export default function AdminApp() {
  const [user, setUser] = useState(undefined);
  const [toast, setToast] = useState(null);
  const nav = useNavigate();

  const notify = useCallback((msg, tipo = 'ok') => {
    const id = Date.now() + Math.random();
    setToast({ msg, tipo, id });
    setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), 3600);
  }, []);

  useEffect(() => { api('/auth/me').then((d) => setUser(d.user)).catch(() => setUser(null)); }, []);
  useEffect(() => { document.title = 'Campo Petrichor · Gestión'; }, []);

  // Si la sesión expira en cualquier llamada, volver al login.
  const call = useCallback(async (...args) => {
    try { return await api(...args); } catch (e) {
      if (e.status === 401) { setUser(null); notify('Tu sesión expiró. Ingresa nuevamente.', 'error'); }
      if (e.data?.mustChange) nav('/admin/cuenta');
      throw e;
    }
  }, [nav, notify]);

  async function salir() {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* igual se cierra */ }
    setUser(null);
  }

  if (user === undefined) return <div className="admin-loading"><Logo size={64} /></div>;
  if (!user) return <Login onLogin={setUser} />;

  const isAdmin = user.role === 'admin';
  const gestion = user.role !== 'vendedor';
  const links = [
    gestion && ['/admin', 'Resumen', I.resumen, true],
    ['/admin/ventas', 'Ventas', I.ventas],
    gestion && ['/admin/compras', 'Compras', I.compras],
    ['/admin/tienda', 'Tienda', I.tienda],
    gestion && ['/admin/inventario', 'Inventario', I.inventario],
    gestion && ['/admin/facturacion', 'Facturación', I.facturacion],
    gestion && ['/admin/finanzas', 'Finanzas y cobranza', I.finanzas],
    ['/admin/bitacora', 'Bitácora', I.bitacora],
    isAdmin && !user.sinSii && ['/admin/sii', 'SII', I.sii],
    ['/admin/solicitudes', 'Solicitudes', I.solicitudes],
    isAdmin && ['/admin/usuarios', 'Usuarios', I.usuarios],
    isAdmin && ['/admin/privacidad', 'Datos personales', I.privacidad],
    ['/admin/cuenta', 'Mi cuenta', I.cuenta],
  ].filter(Boolean);
  const bottom = [
    gestion ? ['/admin', 'Resumen', I.resumen, true] : ['/admin/solicitudes', 'Solicitudes', I.solicitudes],
    ['/admin/ventas', 'Ventas', I.ventas],
    gestion ? ['/admin/finanzas', 'Finanzas', I.finanzas] : ['/admin/tienda', 'Tienda', I.tienda],
    gestion && ['/admin/tienda', 'Tienda', I.tienda],
    ['/admin/menu', 'Más', I.menu],
  ].filter(Boolean);

  return (
    <Ctx.Provider value={{ user, setUser, notify, call, salir }}>
      <div className="admin">
        <aside className="side">
          <div className="side-brand"><Logo size={40} /><div><strong>Campo Petrichor</strong><span>Ventas y compras</span></div></div>
          <nav>{links.map(([to, l, d, end]) => <NavLink key={to} to={to} end={end}><Icon d={d} />{l}</NavLink>)}</nav>
          <div className="side-user">
            <span>{user.name}</span><small>{ROLES[user.role]}</small>
            <button className="btn btn-ghost btn-sm" onClick={salir}>Cerrar sesión</button>
            <a className="side-credit" href="https://rids.cl" target="_blank" rel="noopener" aria-label="Sistema creado por RIDS"><span>Creado por</span><img src="/rids-blanco.webp" alt="RIDS" width="344" height="120" /></a>
          </div>
        </aside>
        <main className="admin-main">
          {user.mustChange ? (
            <Routes><Route path="*" element={<Cuenta forced />} /></Routes>
          ) : (
            <Routes>
              <Route index element={gestion ? <Dashboard /> : <Navigate to="/admin/ventas" replace />} />
              <Route path="ventas" element={<Movimientos key="v" tipo="venta" />} />
              {gestion && <Route path="compras" element={<Movimientos key="c" tipo="compra" />} />}
              {isAdmin && !user.sinSii && <Route path="sii" element={<Sii />} />}
              <Route path="tienda" element={<TiendaAdmin />} />
              {gestion && <Route path="inventario" element={<Inventario />} />}
              {gestion && <Route path="finanzas" element={<Finanzas />} />}
              {gestion && <Route path="facturacion" element={<Facturacion />} />}
              <Route path="bitacora" element={<Bitacora />} />
              {isAdmin && <Route path="privacidad" element={<Privacidad />} />}
              <Route path="solicitudes" element={<Solicitudes />} />
              {isAdmin && <Route path="usuarios" element={<Usuarios />} />}
              <Route path="cuenta" element={<Cuenta />} />
              <Route path="menu" element={<Menu links={links} />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          )}
        </main>
        {!user.mustChange && (
          <nav className="bottom-nav" aria-label="Navegación">
            {bottom.map(([to, l, d, end]) => <NavLink key={to} to={to} end={end}><Icon d={d} size={22} /><span>{l}</span></NavLink>)}
          </nav>
        )}
        {toast && <div key={toast.id} className={'toast ' + toast.tipo} role="status">{toast.msg}</div>}
      </div>
    </Ctx.Provider>
  );
}
