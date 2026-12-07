import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Logo from '../../components/Logo.jsx';

export default function Login({ onLogin }) {
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(null);
  const [cuenta, setCuenta] = useState('');
  useEffect(() => { api('/auth/demo').then((d) => { if (d.activo) { setDemo(d); setCuenta('admin'); } }).catch(() => {}); }, []);
  async function login(body) {
    setErr(''); setBusy(true);
    try { const d = await api('/auth/login', { method: 'POST', body }); onLogin(d.user); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  const entrar = (e) => { e.preventDefault(); if (cuenta) rapido(cuenta); else login(f); };
  const elegir = (v) => { setCuenta(v); setF(v ? { username: v, password: '' } : { username: '', password: '' }); };
  async function rapido(cuenta) {
    setErr(''); setBusy(true);
    try { const d = await api('/auth/demo-login', { method: 'POST', body: { cuenta } }); onLogin(d.user); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <div className="login">
      <img className="login-art" src="/fotos/invernadero-ancho.webp" alt="" />
      <form className="login-card" onSubmit={entrar}>
        <Logo size={84} />
        <h1>Campo Petrichor</h1>
        <p className="muted">Control de ventas y compras</p>
        {demo && (
          <label className="field demo-sel"><span className="field-label">Cuenta para pruebas</span>
            <select value={cuenta} onChange={(e) => elegir(e.target.value)}>
              <option value="">Escribir usuario y clave</option>
              <option value="admin">Administrador (admin)</option>
              <option value="demo">Prueba (demo)</option>
            </select>
          </label>
        )}
        {!cuenta && <>
        <label className="field"><span className="field-label">Usuario</span>
          <input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="username" autoCapitalize="none" required />
        </label>
        <label className="field"><span className="field-label">Clave</span>
          <input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" required />
        </label>
        </>}
        {cuenta && <p className="demo-nota">Ingresarás como <strong>{cuenta === 'admin' ? 'Administrador' : 'Prueba'}</strong> sin escribir la clave</p>}
        {err && <p className="form-msg error" role="alert">{err}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Ingresando…' : cuenta ? `Ingresar como ${cuenta === 'admin' ? 'admin' : 'prueba'}` : 'Ingresar'}</button>
        <Link to="/" className="muted small">Volver al sitio</Link>
      </form>
      <a className="login-credit" href="https://rids.cl" target="_blank" rel="noopener" aria-label="Sistema creado por RIDS"><span>Sistema creado por</span><img src="/rids-blanco.webp" alt="RIDS" width="344" height="120" /></a>
    </div>
  );
}
