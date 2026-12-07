import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table, Modal, Field, Confirm } from '../../components/ui.jsx';
import { fechaHora, ROLES } from '../../lib/format.js';

function UserForm({ u, onClose, onSave }) {
  const [f, setF] = useState(u ? { ...u, password: '' } : { username: '', name: '', role: 'vendedor', password: '', active: true });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function guardar(e) {
    e.preventDefault();
    try { await onSave(f); } catch (x) { setErr(x.message); }
  }
  return (
    <Modal title={u ? `Editar ${u.username}` : 'Nuevo usuario'} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
      <button className="btn btn-primary" form="uform">Guardar</button>
    </>}>
      <form id="uform" className="form-grid" onSubmit={guardar}>
        {!u && <Field label="Usuario" hint="Minúsculas, sin espacios"><input value={f.username} onChange={set('username')} autoCapitalize="none" required /></Field>}
        <Field label="Nombre"><input value={f.name} onChange={set('name')} required /></Field>
        <Field label="Perfil">
          <select value={f.role} onChange={set('role')}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </Field>
        <Field label={u ? 'Nueva clave (opcional)' : 'Clave inicial'} hint="Mín. 10 caracteres con letras y números. Se pedirá cambiarla al entrar.">
          <input type="text" value={f.password} onChange={set('password')} autoComplete="new-password" required={!u} />
        </Field>
        {u && <label className="check field-full"><input type="checkbox" checked={f.active} onChange={set('active')} /><span>Usuario activo</span></label>}
        {u && f.role === 'admin' && <label className="check field-full"><input type="checkbox" checked={!!f.sinSii} onChange={set('sinSii')} /><span>Sin acceso al SII (no ve ni puede usar la conexión, la descarga ni la cuadratura)</span></label>}
        <p className="note field-full">Administrador: todo. Contador: ventas, compras, SII y resumen. Ventas: registra ventas y ve solicitudes.</p>
        {err && <p className="form-msg error field-full">{err}</p>}
      </form>
    </Modal>
  );
}

export default function Usuarios() {
  const { call, notify } = useApp();
  const [users, setUsers] = useState([]);
  const [audit, setAudit] = useState([]);
  const [form, setForm] = useState(null);
  const [demo, setDemo] = useState(false);
  const cargar = useCallback(() => {
    call('/admin/users').then(setUsers).catch((e) => notify(e.message, 'error'));
    call('/admin/audit').then(setAudit).catch(() => {});
  }, [call, notify]);
  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(f) {
    if (form.id) await call(`/admin/users/${form.id}`, { method: 'PUT', body: { name: f.name, role: f.role, active: f.active, sinSii: !!f.sinSii, password: f.password } });
    else await call('/admin/users', { method: 'POST', body: { username: f.username, name: f.name, role: f.role, password: f.password } });
    setForm(null); notify('Usuario guardado.'); cargar();
  }
  async function borrarDemo() {
    try { const r = await call('/admin/demo/clear', { method: 'POST' }); notify(`${r.borrados} movimientos de ejemplo eliminados.`); cargar(); }
    catch (e) { notify(e.message, 'error'); }
    setDemo(false);
  }

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="eyebrow">Administración</p><h1>Usuarios</h1></div>
        <button className="btn btn-primary" onClick={() => setForm({})}>+ Nuevo usuario</button>
      </header>
      <Table rows={users} columns={[
        { key: 'u', label: 'Usuario', render: (u) => <><strong>{u.username}</strong><small className="muted block">{u.name}</small></> },
        { key: 'r', label: 'Perfil', render: (u) => <>{ROLES[u.role]}{u.sinSii && <small className="muted block">Sin acceso al SII</small>}</> },
        { key: 'a', label: 'Estado', render: (u) => <span className={'pill ' + (u.active ? 'pill-ok' : 'pill-warn')}>{u.active ? 'Activo' : 'Inactivo'}</span> },
        { key: 'l', label: 'Último ingreso', render: (u) => fechaHora(u.lastLogin) || '—' },
        { key: 'e', label: '', className: 'acc', render: (u) => <button className="link-btn" onClick={() => setForm(u)}>Editar</button> },
      ]} />

      <section className="panel">
        <h2>Datos de ejemplo</h2>
        <p className="muted">El sistema parte con ventas y compras ficticias para mostrar cómo funciona. Bórralas antes de cargar datos reales.</p>
        <div className="panel-actions"><button className="btn btn-danger btn-sm" onClick={() => setDemo(true)}>Borrar datos de ejemplo</button></div>
      </section>

      <h2 className="sub-title">Auditoría (últimos 400 eventos)</h2>
      <Table rows={audit} columns={[
        { key: 'f', label: 'Fecha', render: (a) => fechaHora(a.at) },
        { key: 'u', label: 'Usuario', render: (a) => a.user },
        { key: 'a', label: 'Acción', render: (a) => a.action.replace(/_/g, ' ') },
        { key: 'd', label: 'Detalle', render: (a) => <span className="small">{a.detail}</span> },
      ]} />
      {form && <UserForm u={form.id ? form : null} onClose={() => setForm(null)} onSave={guardar} />}
      {demo && <Confirm text="Se eliminarán todos los movimientos marcados como ejemplo. Los que registraste tú no se tocan." yes="Borrar" onYes={borrarDemo} onNo={() => setDemo(false)} />}
    </div>
  );
}
