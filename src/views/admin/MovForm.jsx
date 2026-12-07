import { useMemo, useState } from 'react';
import { Modal, Field } from '../../components/ui.jsx';
import { DOC_TIPOS, calcMontos, clp, hoy, validRut, fmtRut } from '../../lib/format.js';

export const CATEGORIAS = {
  venta: ['Canastas', 'Cajas de vino', 'Tienda online', 'Canastas de hortalizas', 'Hortalizas', 'Vino', 'Experiencias', 'Salidas de colegio', 'Feria', 'Otros'],
  compra: ['Semillas y plantines', 'Compost e insumos', 'Botellas y corchos', 'Riego', 'Herramientas', 'Combustible', 'Transporte', 'Servicios', 'Sueldos y honorarios', 'Otros'],
};
const DOCS = { venta: [39, 33, 34, 41, 61, 56, 0], compra: [33, 34, 46, 61, 56, 39, 0] };
const CON_RUT = [33, 34, 46, 56, 61];
const MEDIOS = [['transferencia', 'Transferencia'], ['efectivo', 'Efectivo'], ['debito', 'Débito'], ['credito', 'Crédito'], ['otro', 'Otro']];

export default function MovForm({ tipo, mov, onClose, onSave }) {
  const [f, setF] = useState(() => mov ? { ...mov } : {
    tipo, fecha: hoy(), docTipo: tipo === 'venta' ? 39 : 33, folio: '', rut: '', razonSocial: '',
    categoria: CATEGORIAS[tipo][0], detalle: '', neto: '', exento: '', total: '', medioPago: 'transferencia', estadoPago: 'pagado',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const t = Number(f.docTipo);
  const usaNeto = [33, 46, 56, 61].includes(t);
  const usaExento = [33, 34, 41, 46, 56, 61].includes(t);
  const usaTotal = [39, 0].includes(t);
  const montos = useMemo(() => calcMontos(t, f), [t, f]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const rutMal = f.rut && !validRut(f.rut);
  const cats = CATEGORIAS[tipo].includes(f.categoria) ? CATEGORIAS[tipo] : [...CATEGORIAS[tipo], f.categoria];

  async function guardar(e) {
    e.preventDefault();
    setErr('');
    if (rutMal) return setErr('El RUT no es válido.');
    if (CON_RUT.includes(t) && !f.rut) return setErr('Este documento requiere RUT.');
    if (t !== 0 && !f.folio) return setErr('Indica el folio del documento.');
    if (montos.total <= 0) return setErr('Ingresa el monto.');
    setBusy(true);
    try {
      await onSave({
        tipo, fecha: f.fecha, docTipo: t, folio: String(f.folio || '').trim(), rut: f.rut ? fmtRut(f.rut) : '', razonSocial: f.razonSocial,
        categoria: f.categoria, detalle: f.detalle, neto: Number(f.neto) || 0, exento: Number(f.exento) || 0, total: Number(f.total) || 0,
        medioPago: f.medioPago, estadoPago: f.estadoPago,
      });
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  const nombre = tipo === 'venta' ? 'venta' : 'compra';
  return (
    <Modal title={(mov ? 'Editar ' : 'Nueva ') + nombre} onClose={onClose} wide footer={<>
      <div className="mf-total"><span>Total</span><strong>{clp(montos.total)}</strong></div>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
      <button className="btn btn-primary" form="movform" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
    </>}>
      <form id="movform" className="form-grid" onSubmit={guardar}>
        <Field label="Fecha"><input type="date" value={f.fecha} onChange={set('fecha')} required /></Field>
        <Field label="Documento">
          <select value={f.docTipo} onChange={set('docTipo')}>{DOCS[tipo].map((d) => <option key={d} value={d}>{DOC_TIPOS[d]}</option>)}</select>
        </Field>
        {t !== 0 && <Field label="Folio"><input value={f.folio} onChange={set('folio')} inputMode="numeric" maxLength={20} /></Field>}
        {(CON_RUT.includes(t) || f.rut) && (
          <Field label={tipo === 'venta' ? 'RUT cliente' : 'RUT proveedor'} error={rutMal ? 'RUT inválido' : ''}>
            <input value={f.rut} onChange={set('rut')} onBlur={() => f.rut && validRut(f.rut) && setF({ ...f, rut: fmtRut(f.rut) })} placeholder="76.123.456-7" maxLength={15} />
          </Field>
        )}
        {(CON_RUT.includes(t) || f.razonSocial) && <Field label="Razón social"><input value={f.razonSocial} onChange={set('razonSocial')} maxLength={120} /></Field>}
        <Field label="Categoría">
          <select value={f.categoria} onChange={set('categoria')}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        {usaNeto && <Field label="Monto neto" hint={`IVA 19 %: ${clp(montos.iva)}`}><input type="number" min="0" value={f.neto} onChange={set('neto')} inputMode="numeric" /></Field>}
        {usaExento && <Field label="Monto exento"><input type="number" min="0" value={f.exento} onChange={set('exento')} inputMode="numeric" /></Field>}
        {usaTotal && <Field label="Monto total" hint={t === 39 ? `Neto ${clp(montos.neto)} · IVA ${clp(montos.iva)}` : 'Venta o gasto sin documento tributario'}><input type="number" min="0" value={f.total} onChange={set('total')} inputMode="numeric" /></Field>}
        <Field label="Medio de pago"><select value={f.medioPago} onChange={set('medioPago')}>{MEDIOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Estado"><select value={f.estadoPago} onChange={set('estadoPago')}><option value="pagado">{tipo === 'venta' ? 'Cobrado' : 'Pagado'}</option><option value="pendiente">Pendiente</option></select></Field>
        <Field label="Detalle" full><textarea rows="2" value={f.detalle} onChange={set('detalle')} maxLength={500} /></Field>
        {err && <p className="form-msg error field-full" role="alert">{err}</p>}
      </form>
    </Modal>
  );
}
