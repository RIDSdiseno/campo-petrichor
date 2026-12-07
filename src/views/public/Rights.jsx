import { useState } from 'react';
import { api } from '../../lib/api.js';
import { Field } from '../../components/ui.jsx';

const TIPOS = [['acceso', 'Acceso'], ['rectificacion', 'Rectificación'], ['supresion', 'Supresión'], ['oposicion', 'Oposición'], ['portabilidad', 'Portabilidad'], ['bloqueo', 'Bloqueo']];

export default function Rights() {
  const [f, setF] = useState({ tipo: 'acceso', nombre: '', correo: '', detalle: '', web: '' });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function enviar(e) {
    e.preventDefault();
    setErr('');
    try { setRes(await api('/public/rights', { method: 'POST', body: f })); } catch (x) { setErr(x.message); }
  }
  return (
    <section className="section legal">
      <div className="wrap narrow">
        <h1>Ejercer mis derechos</h1>
        <p className="muted">Solicita acceso, rectificación, supresión, oposición, portabilidad o bloqueo de tus datos personales.</p>
        {res ? (
          <p className="form-msg ok">Solicitud recibida. Tu número de seguimiento es <strong>{res.ticket}</strong>. Te responderemos al correo indicado.</p>
        ) : (
          <form className="form-grid" onSubmit={enviar}>
            <Field label="Tipo de solicitud"><select value={f.tipo} onChange={set('tipo')}>{TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Nombre"><input value={f.nombre} onChange={set('nombre')} required maxLength={80} /></Field>
            <Field label="Correo" full><input type="email" value={f.correo} onChange={set('correo')} required maxLength={120} /></Field>
            <Field label="Detalle" full><textarea rows="4" value={f.detalle} onChange={set('detalle')} maxLength={1500} /></Field>
            <input className="hp" tabIndex="-1" autoComplete="off" value={f.web} onChange={set('web')} aria-hidden="true" />
            <div className="field-full"><button className="btn btn-primary">Enviar solicitud</button></div>
            {err && <p className="form-msg error">{err}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
