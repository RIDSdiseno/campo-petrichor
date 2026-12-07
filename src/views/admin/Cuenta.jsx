import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from './AdminApp.jsx';
import { Field } from '../../components/ui.jsx';
import { ROLES } from '../../lib/format.js';
import { api } from '../../lib/api.js';

export default function Cuenta({ forced }) {
  const { user, setUser, notify, salir } = useApp();
  const [f, setF] = useState({ actual: '', nueva: '', repetir: '' });
  const [err, setErr] = useState('');
  const nav = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setErr('');
    if (f.nueva !== f.repetir) return setErr('Las claves nuevas no coinciden.');
    try {
      const d = await api('/auth/password', { method: 'POST', body: { actual: f.actual, nueva: f.nueva } });
      setUser(d.user);
      setF({ actual: '', nueva: '', repetir: '' });
      notify('Clave actualizada.');
      if (forced) nav('/admin');
    } catch (x) { setErr(x.message); }
  }

  return (
    <div className="page narrow-page">
      <header className="page-head"><div><p className="eyebrow">{ROLES[user.role]}</p><h1>{forced ? 'Crea tu clave personal' : 'Mi cuenta'}</h1></div></header>
      {forced && <p className="note">Por seguridad, antes de continuar debes reemplazar la clave inicial.</p>}
      <section className="panel">
        <p><strong>{user.name}</strong> · usuario <code>{user.username}</code></p>
        <form className="form-grid one" onSubmit={guardar}>
          <Field label="Clave actual"><input type="password" value={f.actual} onChange={set('actual')} autoComplete="current-password" required /></Field>
          <Field label="Nueva clave" hint="Mínimo 10 caracteres, con letras y números."><input type="password" value={f.nueva} onChange={set('nueva')} autoComplete="new-password" required /></Field>
          <Field label="Repite la nueva clave"><input type="password" value={f.repetir} onChange={set('repetir')} autoComplete="new-password" required /></Field>
          {err && <p className="form-msg error">{err}</p>}
          <div className="form-actions"><button className="btn btn-primary">Cambiar clave</button>{forced && <button type="button" className="btn btn-ghost" onClick={salir}>Salir</button>}</div>
        </form>
      </section>
    </div>
  );
}
