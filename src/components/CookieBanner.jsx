import { useState } from 'react';
import { Link } from 'react-router-dom';

const KEY = 'cp_cookies_v1';
const read = () => { try { return localStorage.getItem(KEY); } catch { return 'esenciales'; } };
const write = (v) => { try { localStorage.setItem(KEY, v); } catch { /* navegación privada */ } };

// El sitio solo usa almacenamiento esencial (sesión del equipo y esta preferencia). Sin analítica ni publicidad.
export default function CookieBanner() {
  const [estado, setEstado] = useState(read);
  const [config, setConfig] = useState(false);
  if (estado) return null;
  const elegir = (v) => { write(v); setEstado(v); };
  return (
    <div className="cookie" role="dialog" aria-label="Preferencias de cookies">
      <p>
        Usamos solo lo esencial para que el sitio funcione. No usamos cookies de analítica ni de publicidad.{' '}
        <Link to="/privacidad">Política de privacidad</Link>
      </p>
      {config && (
        <div className="cookie-config">
          <label><input type="checkbox" checked disabled /> Esenciales (siempre activas)</label>
          <label><input type="checkbox" disabled /> Analítica (no se usa)</label>
        </div>
      )}
      <div className="cookie-actions">
        <button className="btn btn-ghost" onClick={() => elegir('esenciales')}>Rechazar</button>
        <button className="btn btn-ghost" onClick={() => setConfig((c) => !c)}>Configurar</button>
        <button className="btn btn-primary" onClick={() => elegir('aceptadas')}>Aceptar</button>
      </div>
    </div>
  );
}
