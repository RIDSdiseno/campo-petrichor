import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Modal, Field, Confirm } from '../../components/ui.jsx';

const hoy = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fechaLarga = (s) => new Date(s + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const mesTitulo = (s) => { const t = new Date(s + '-15T12:00:00').toLocaleDateString('es-CL', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };

function EntradaModal({ entrada, encargados, onClose, onOk }) {
  const { call, notify, user } = useApp();
  const [f, setF] = useState(entrada || { fecha: hoy(), encargado: user.name || '', actividades: '' });
  async function ok(e) {
    e.preventDefault();
    const body = { fecha: f.fecha, encargado: f.encargado, actividades: f.actividades };
    try { await call(entrada ? `/bitacora/${entrada.id}` : '/bitacora', { method: entrada ? 'PUT' : 'POST', body }); notify('Bitácora guardada.'); onOk(); }
    catch (x) { notify(x.message, 'error'); }
  }
  return (
    <Modal title={entrada ? 'Editar entrada' : 'Nueva entrada de bitácora'} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" form="fbit">Guardar</button></>}>
      <form id="fbit" className="form-grid" onSubmit={ok}>
        <Field label="Fecha"><input type="date" value={f.fecha} max={hoy()} onChange={(e) => setF({ ...f, fecha: e.target.value })} required /></Field>
        <Field label="Encargado(a)"><input value={f.encargado} list="bit-encargados" maxLength={80} onChange={(e) => setF({ ...f, encargado: e.target.value })} placeholder="Quién estuvo a cargo" /></Field>
        <datalist id="bit-encargados">{encargados.map((n) => <option key={n} value={n} />)}</datalist>
        <Field label="Actividades" full hint="Cosechas, siembras, aplicaciones, riego, clima… lo que se hizo en el día.">
          <textarea rows={7} value={f.actividades} maxLength={4000} onChange={(e) => setF({ ...f, actividades: e.target.value })} required placeholder="Ej: Cosecha y armado de canastas (25). Aplicación de bioestimulantes en invernadero 2." />
        </Field>
      </form>
    </Modal>
  );
}

function ImportarModal({ onClose, onOk }) {
  const { call, notify } = useApp();
  const input = useRef(null);
  const [leido, setLeido] = useState(null);
  const [arreglos, setArreglos] = useState({});
  const [cargando, setCargando] = useState(false);
  async function elegir(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setCargando(true);
    try {
      const { leerBitacora } = await import('../../lib/cuaderno.js');
      setLeido({ nombre: archivo.name, ...(await leerBitacora(archivo)) });
      setArreglos({});
    } catch (x) { notify(x.message || 'No se pudo leer el archivo. Usa el Cuaderno de Campo en formato .xlsx.', 'error'); }
    setCargando(false);
  }
  async function importar() {
    const extra = leido.errores.filter((x) => arreglos[x.fila]).map((x) => ({ fecha: arreglos[x.fila], encargado: '', actividades: x.textoCompleto || x.texto, fila: x.fila }));
    setCargando(true);
    try {
      const r = await call('/bitacora/importar', { method: 'POST', body: { filas: [...leido.filas, ...extra] } });
      notify(`Importadas ${r.nuevas} entradas${r.repetidas ? ` (${r.repetidas} ya estaban)` : ''}.`);
      onOk();
    } catch (x) { notify(x.message, 'error'); setCargando(false); }
  }
  return (
    <Modal title="Importar desde el Cuaderno de Campo" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button>{leido && <button className="btn btn-primary" disabled={cargando || !leido.filas.length} onClick={importar}>{cargando ? 'Importando…' : `Importar ${leido.filas.length + Object.values(arreglos).filter(Boolean).length} entradas`}</button>}</>}>
      <p className="muted small">Elige el archivo <strong>CUADERNO DE CAMPO</strong> (.xlsx). Se lee la hoja <strong>BITACORA</strong> aquí mismo en tu equipo y solo se envían las fechas, encargados y actividades. Si importas el mismo archivo otra vez, las entradas que ya están no se duplican.</p>
      <input ref={input} type="file" accept=".xlsx" onChange={elegir} hidden />
      <button className="btn btn-ghost" onClick={() => input.current?.click()} disabled={cargando}>{cargando && !leido ? 'Leyendo…' : leido ? 'Elegir otro archivo' : 'Elegir archivo .xlsx'}</button>
      {leido && (
        <div style={{ marginTop: '1rem' }}>
          <p className="note">{leido.nombre}: <strong>{leido.filas.length} entradas</strong> listas{leido.filas.length ? `, del ${leido.filas.map((x) => x.fecha).sort()[0].split('-').reverse().join('-')} al ${leido.filas.map((x) => x.fecha).sort().at(-1).split('-').reverse().join('-')}` : ''}.</p>
          {leido.errores.length > 0 && (
            <>
              <p className="small" style={{ marginTop: '1rem' }}><strong>{leido.errores.length} fila(s) con la fecha ilegible.</strong> Escribe la fecha correcta para incluirlas, o déjalas en blanco para saltarlas:</p>
              {leido.errores.map((x) => (
                <div key={x.fila} className="bit-error">
                  <span className="small">Fila {x.fila}: «{x.fecha}» — {x.texto}</span>
                  <input type="date" value={arreglos[x.fila] || ''} onChange={(e) => setArreglos({ ...arreglos, [x.fila]: e.target.value })} aria-label={`Fecha correcta de la fila ${x.fila}`} />
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function Bitacora() {
  const { call, notify, user } = useApp();
  const [anio, setAnio] = useState('');
  const [q, setQ] = useState('');
  const [d, setD] = useState(null);
  const [form, setForm] = useState(null);
  const [imp, setImp] = useState(false);
  const [borrar, setBorrar] = useState(null);
  const gestion = user.role === 'admin' || user.role === 'contador';

  const cargar = useCallback(() => call(`/bitacora?anio=${anio}&q=${encodeURIComponent(q)}`).then(setD).catch((e) => notify(e.message, 'error')), [anio, q, call, notify]);
  useEffect(() => { const t = setTimeout(cargar, 200); return () => clearTimeout(t); }, [cargar]);
  async function eliminar() {
    try { await call(`/bitacora/${borrar.id}`, { method: 'DELETE' }); notify('Entrada eliminada.'); cargar(); }
    catch (e) { notify(e.message, 'error'); }
    setBorrar(null);
  }
  if (!d) return <p className="muted">Cargando…</p>;

  const meses = [];
  for (const e of d.items) {
    const m = e.fecha.slice(0, 7);
    if (meses.at(-1)?.mes !== m) meses.push({ mes: m, items: [] });
    meses.at(-1).items.push(e);
  }

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="eyebrow">Huerta</p><h1>Bitácora</h1></div>
        <div className="row-actions">
          {gestion && <button className="btn btn-ghost" onClick={() => setImp(true)}>Importar cuaderno</button>}
          <button className="btn btn-primary" onClick={() => setForm({})}>+ Nueva entrada</button>
        </div>
      </header>
      <div className="filters">
        <label>Año<select value={anio} onChange={(e) => setAnio(e.target.value)}><option value="">Todos</option>{d.anios.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label className="grow">Buscar<input type="search" placeholder="Cosecha, tomates, invernadero 2, Enrique…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      <div className="sum-row">
        <div><span>Entradas</span><strong>{d.total}</strong></div>
        <div><span>Último registro</span><strong>{d.items[0] ? d.items[0].fecha.split('-').reverse().join('-') : '—'}</strong></div>
      </div>
      {!d.items.length && <p className="empty">{q || anio ? 'No hay entradas con ese filtro.' : gestion ? 'Todavía no hay entradas. Agrega la primera o importa el Cuaderno de Campo.' : 'Todavía no hay entradas. Agrega la primera.'}</p>}
      {meses.map((m) => (
        <section key={m.mes} className="bit-mes">
          <h2>{mesTitulo(m.mes)} <small className="muted">{m.items.length}</small></h2>
          <ul className="bit-lista">
            {m.items.map((e) => (
              <li key={e.id} className="bit-item">
                <div className="bit-cab">
                  <strong>{fechaLarga(e.fecha)}</strong>
                  {e.encargado && <span className="pill pill-ok">{e.encargado}</span>}
                  {e.editable && <span className="row-actions bit-acc"><button className="link-btn" onClick={() => setForm(e)}>Editar</button><button className="link-btn danger" onClick={() => setBorrar(e)}>Eliminar</button></span>}
                </div>
                <p className="bit-texto">{e.actividades}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {form && <EntradaModal entrada={form.id ? form : null} encargados={d.encargados} onClose={() => setForm(null)} onOk={() => { setForm(null); cargar(); }} />}
      {imp && <ImportarModal onClose={() => setImp(false)} onOk={() => { setImp(false); cargar(); }} />}
      {borrar && <Confirm text={`¿Eliminar la entrada del ${borrar.fecha.split('-').reverse().join('-')}? Quedará registrado en la auditoría.`} yes="Eliminar" onYes={eliminar} onNo={() => setBorrar(null)} />}
    </div>
  );
}
