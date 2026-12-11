import { useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Confirm } from '../../components/ui.jsx';
import { download } from '../../lib/api.js';

// Registro de actividades de tratamiento (borrador para revisión legal).
const TRATAMIENTOS = [
  ['Reservas y consultas del sitio', 'Nombre, teléfono, correo, interés, mensaje', 'Consentimiento', '12 meses (purga automática)', 'Admin, contador y ventas'],
  ['Pedidos de la tienda y gift cards', 'Nombre, teléfono, correo, RUT (factura), dirección y comuna; para gift cards, destinatario y mensaje', 'Ejecución del contrato de compra', 'Plazo de conservación tributaria', 'Admin, contador y ventas'],
  ['Ventas, compras y SII', 'RUT y razón social de clientes y proveedores, documentos tributarios', 'Obligación legal tributaria', 'Plazo de conservación tributaria', 'Admin y contador'],
  ['Suscripciones con cobro automático', 'Nombre, teléfono, correo, dirección, plan y cobros; de la tarjeta solo el tipo, los últimos 4 dígitos y el token de Transbank', 'Ejecución del contrato y autorización expresa de cobro', 'Mientras esté vigente; luego según plazo tributario', 'Admin, contador y ventas (sin ver el token)'],
  ['Cobranza', 'Contacto (nombre, teléfono, correo), saldos, gestiones y compromisos de pago', 'Interés legítimo / ejecución del contrato', 'Mientras exista deuda y luego según plazo tributario', 'Admin y contador'],
  ['Banco y conciliación', 'Movimientos de la cartola (puede incluir nombres y RUT de quien paga)', 'Obligación legal y contable', 'Plazo de conservación tributaria', 'Admin y contador'],
  ['Certificado digital SII', 'Certificado y clave del titular', 'Obligación legal (consulta del RCV)', 'Mientras esté configurado; se elimina desde el SII', 'Solo admin (cifrado)'],
  ['Usuarios del sistema y auditoría', 'Usuario, nombre, accesos y acciones', 'Interés legítimo (seguridad)', '5.000 eventos más recientes', 'Admin'],
];

export default function Privacidad() {
  const { call, notify } = useApp();
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [conf, setConf] = useState(false);
  async function buscar(e) {
    e?.preventDefault();
    try { setRes(await call(`/admin/privacidad/buscar?q=${encodeURIComponent(q)}`)); } catch (x) { notify(x.message, 'error'); }
  }
  async function suprimir() {
    setConf(false);
    try { const r = await call('/admin/privacidad/suprimir', { method: 'POST', body: { q, confirmar: true } }); notify(`Supresión realizada: ${r.solicitudesEliminadas} solicitudes, ${r.contactosEliminados} contactos, ${r.gestionesEliminadas} gestiones, ${r.pedidosAnonimizados} pedidos anonimizados${r.suscripcionesActivas ? `. Ojo: ${r.suscripcionesActivas} suscripción(es) vigente(s): cancélalas antes en Tienda → Suscripciones` : ''}.`); buscar(); } catch (x) { notify(x.message, 'error'); }
  }
  const N = { solicitudes: 'Solicitudes del sitio', pedidos: 'Pedidos', contactosCobranza: 'Contactos de cobranza', gestiones: 'Gestiones de cobranza', derechos: 'Solicitudes de derechos', ventas: 'Documentos tributarios', suscripciones: 'Suscripciones', clientesFacturacion: 'Clientes de facturación', correosCobranza: 'Correos de cobranza', documentosFacturacion: 'Facturas y boletas' };
  return (
    <div className="page">
      <header className="page-head"><div><p className="eyebrow">Ley 19.628 modificada por Ley 21.719</p><h1>Datos personales</h1></div></header>
      <section className="panel">
        <h2>Responder una solicitud de derechos</h2>
        <p className="muted small">Busca por correo, teléfono, nombre o RUT para ver qué datos guardamos de una persona, exportarlos (acceso y portabilidad) o suprimirlos. Los documentos tributarios se conservan por obligación legal.</p>
        <form className="import-form" onSubmit={buscar}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="correo@ejemplo.cl, +56 9…, nombre o RUT" className="grow-input" />
          <button className="btn btn-primary">Buscar</button>
        </form>
        {res && (
          <>
            <div className="sum-row">{Object.entries(res.resumen).map(([k, v]) => <div key={k}><span>{N[k]}</span><strong>{v}</strong></div>)}</div>
            <div className="panel-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => download(`/admin/privacidad/exportar?q=${encodeURIComponent(q)}`, 'datos-titular.json').catch((x) => notify(x.message, 'error'))}>Exportar datos (JSON)</button>
              <button className="btn btn-danger btn-sm" onClick={() => setConf(true)}>Suprimir datos</button>
            </div>
          </>
        )}
      </section>
      <section className="panel">
        <h2>Registro de actividades de tratamiento</h2>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Actividad</th><th>Datos</th><th>Base de licitud</th><th>Conservación</th><th>Acceso</th></tr></thead>
          <tbody>{TRATAMIENTOS.map((t) => <tr key={t[0]}>{t.map((c, i) => <td key={i} data-label={['Actividad', 'Datos', 'Base', 'Conservación', 'Acceso'][i]}><div className="cell small">{c}</div></td>)}</tr>)}</tbody>
        </table></div>
        <p className="note">Medidas de seguridad: base de datos y certificado cifrados (AES-256-GCM), acceso con usuario y perfil, bloqueo por intentos, auditoría de consultas, exportaciones y cambios, y purga automática de solicitudes. Borrador para revisión legal: Campo Petrichor está preparado para la Ley 21.719, que rige desde el 15-10-2027.</p>
      </section>
      {conf && <Confirm text={`Se eliminarán las solicitudes, contactos y gestiones de cobranza que coinciden con "${q}", y se anonimizarán sus pedidos entregados o cancelados. Los documentos tributarios se conservan. ¿Continuar?`} yes="Suprimir" onYes={suprimir} onNo={() => setConf(false)} />}
    </div>
  );
}
