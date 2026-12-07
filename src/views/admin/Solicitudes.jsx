import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table } from '../../components/ui.jsx';
import { fecha, fechaHora } from '../../lib/format.js';
import { INTERESES } from '../../data/content.js';

const INT = Object.fromEntries(INTERESES.map((i) => [i.v, i.l]));

export default function Solicitudes() {
  const { call, notify, user } = useApp();
  const [items, setItems] = useState([]);
  const [rights, setRights] = useState([]);
  const cargar = useCallback(() => {
    call('/admin/contacts').then(setItems).catch((e) => notify(e.message, 'error'));
    if (user.role === 'admin') call('/admin/rights').then(setRights).catch(() => {});
  }, [call, notify, user.role]);
  useEffect(() => { cargar(); }, [cargar]);

  const estado = (url, id) => async (e) => {
    try { await call(`${url}/${id}`, { method: 'PUT', body: { estado: e.target.value } }); notify('Estado actualizado.'); cargar(); }
    catch (x) { notify(x.message, 'error'); }
  };

  return (
    <div className="page">
      <header className="page-head"><div><p className="eyebrow">Sitio web</p><h1>Solicitudes y reservas</h1></div></header>
      <Table rows={items} empty="Aún no llegan solicitudes desde el sitio." columns={[
        { key: 'r', label: 'Recibida', render: (c) => fechaHora(c.createdAt) },
        { key: 'n', label: 'Contacto', render: (c) => <><strong>{c.nombre}</strong><small className="block"><a href={`https://wa.me/${c.telefono.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">{c.telefono}</a>{c.correo && <> · <a href={`mailto:${c.correo}`}>{c.correo}</a></>}</small></> },
        { key: 'i', label: 'Interés', render: (c) => <>{INT[c.interes] || c.interes}<small className="muted block">{[c.personas ? `${c.personas} personas` : '', c.fecha ? `para el ${fecha(c.fecha)}` : ''].filter(Boolean).join(' · ')}</small></> },
        { key: 'm', label: 'Mensaje', render: (c) => <span className="small">{c.mensaje || '—'}{c.marketing && <small className="muted block">Acepta novedades</small>}</span> },
        { key: 'e', label: 'Estado', render: (c) => <select value={c.estado} onChange={estado('/admin/contacts', c.id)} aria-label="Estado"><option value="nuevo">Nuevo</option><option value="contactado">Contactado</option><option value="reservado">Reservado</option><option value="cerrado">Cerrado</option></select> },
      ]} />
      {user.role === 'admin' && <>
        <h2 className="sub-title">Solicitudes de derechos (datos personales)</h2>
        <Table rows={rights} empty="Sin solicitudes de derechos." columns={[
          { key: 't', label: 'Ticket', render: (x) => <strong>{x.ticket}</strong> },
          { key: 'f', label: 'Recibida', render: (x) => fechaHora(x.createdAt) },
          { key: 'k', label: 'Tipo', render: (x) => x.tipo },
          { key: 'n', label: 'Titular', render: (x) => <>{x.nombre}<small className="block"><a href={`mailto:${x.correo}`}>{x.correo}</a></small></> },
          { key: 'd', label: 'Detalle', render: (x) => <span className="small">{x.detalle || '—'}</span> },
          { key: 'e', label: 'Estado', render: (x) => <select value={x.estado} onChange={estado('/admin/rights', x.id)} aria-label="Estado"><option value="recibida">Recibida</option><option value="en_proceso">En proceso</option><option value="respondida">Respondida</option><option value="cerrado">Cerrada</option></select> },
        ]} />
      </>}
    </div>
  );
}
