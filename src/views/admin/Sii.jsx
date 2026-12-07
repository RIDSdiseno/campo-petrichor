import { useCallback, useEffect, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table } from '../../components/ui.jsx';
import { clp, fecha, fechaHora, mesActual, DOC_CORTO, DOC_TIPOS, signo } from '../../lib/format.js';

function leerArchivo(file) {
  const read = (enc) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsText(file, enc); });
  return read('utf-8').then((t) => (t.includes('�') ? read('windows-1252') : t));
}

function Bloque({ titulo, d, tipo, periodo, onIncorporado }) {
  const { call, notify } = useApp();
  const [sel, setSel] = useState(new Set());
  const [tab, setTab] = useState(d.soloSii.length ? 'soloSii' : d.diferencia.length ? 'diferencia' : 'soloSistema');
  useEffect(() => setSel(new Set()), [d]);
  const resSii = (d.resumenes || []).reduce((a, x) => a + x.total, 0);
  const resSis = (d.resumenes || []).reduce((a, x) => a + x.totalSistema, 0);
  const totSii = d.totalSii + resSii, totSis = d.totalSistema + resSis;
  const dif = totSii - totSis;
  const quien = tipo === 'venta' ? 'Cliente' : 'Proveedor';

  async function incorporar() {
    try {
      const r = await call('/sii/incorporar', { method: 'POST', body: { periodo, keys: [...sel] } });
      notify(`${r.incorporados} documento(s) incorporados a ${titulo.toLowerCase()}. Revisa su categoría.`);
      onIncorporado();
    } catch (e) { notify(e.message, 'error'); }
  }

  const docCol = (x) => `${DOC_CORTO[x.docTipo]} ${x.folio}`;
  const tabs = [
    ['soloSii', `Faltan en el sistema (${d.soloSii.length})`],
    ['diferencia', `Montos distintos (${d.diferencia.length})`],
    ['soloSistema', `No están en el SII (${d.soloSistema.length})`],
    ['sinDocumento', `Sin documento (${d.sinDocumento.length})`],
    ...(d.boletas.length ? [['boletas', `Boletas (${d.boletas.length})`]] : []),
    ...(d.resumenes?.length ? [['resumenes', `Resumen del mes (${d.resumenes.length})`]] : []),
    ['ok', `Coinciden (${d.ok.length})`],
  ];

  return (
    <section className="panel">
      <div className="panel-head"><h2>{titulo}</h2>{!d.importado && <span className="pill pill-warn">Sin RCV importado</span>}</div>
      <div className="cuadre">
        <div><span>Registrado en sistema</span><strong>{clp(totSis)}</strong>{resSis ? <small className="muted">incl. {clp(resSis)} de resumen</small> : null}</div>
        <div><span>Según SII (RCV)</span><strong>{clp(totSii)}</strong>{resSii ? <small className="muted">incl. {clp(resSii)} de resumen</small> : null}</div>
        <div className={dif === 0 ? 'ok' : 'warn'}><span>Diferencia</span><strong>{clp(dif)}</strong></div>
        <div><span>{d.boletas.length ? 'Boletas · sin documento' : 'Sin documento'}</span><strong>{d.boletas.length ? `${clp(d.totalBoletas)} · ${clp(d.totalSinDocumento)}` : clp(d.totalSinDocumento)}</strong></div>
      </div>
      <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'soloSii' && <>
        <Table rowKey={(x) => x.key} rows={d.soloSii} empty="Todo lo informado al SII está registrado. ✔" columns={[
          { key: 's', label: '', className: 'acc', render: (x) => <input type="checkbox" aria-label="Seleccionar" checked={sel.has(x.key)} onChange={(e) => { const n = new Set(sel); e.target.checked ? n.add(x.key) : n.delete(x.key); setSel(n); }} /> },
          { key: 'f', label: 'Fecha', render: (x) => fecha(x.fecha) },
          { key: 'd', label: 'Documento', render: docCol },
          { key: 'r', label: quien, render: (x) => <>{x.razonSocial}<small className="muted block">{x.rut}</small></> },
          { key: 't', label: 'Total', className: 'num', render: (x) => clp(signo(x.docTipo) * x.total) },
        ]} />
        {d.soloSii.length > 0 && <div className="panel-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setSel(new Set(d.soloSii.map((x) => x.key)))}>Seleccionar todos</button>
          <button className="btn btn-primary btn-sm" disabled={!sel.size} onClick={incorporar}>Incorporar {sel.size || ''} al sistema</button>
        </div>}
      </>}
      {tab === 'diferencia' && <Table rowKey={(x) => x.key} rows={d.diferencia} empty="Sin diferencias de monto." columns={[
        { key: 'd', label: 'Documento', render: (x) => docCol(x.sii) },
        { key: 'r', label: quien, render: (x) => x.sii.razonSocial || x.sii.rut },
        { key: 'a', label: 'Sistema', className: 'num', render: (x) => clp(x.sistema.total) },
        { key: 'b', label: 'SII', className: 'num', render: (x) => clp(x.sii.total) },
        { key: 'c', label: 'Diferencia', className: 'num', render: (x) => <strong>{clp(x.sii.total - x.sistema.total)}</strong> },
      ]} />}
      {tab === 'soloSistema' && <Table rows={d.soloSistema} empty="Todo lo registrado aparece en el SII." columns={[
        { key: 'f', label: 'Fecha', render: (x) => fecha(x.fecha) },
        { key: 'd', label: 'Documento', render: docCol },
        { key: 'r', label: quien, render: (x) => x.razonSocial || x.rut || '—' },
        { key: 't', label: 'Total', className: 'num', render: (x) => clp(signo(x.docTipo) * x.total) },
      ]} />}
      {tab === 'sinDocumento' && <>
        <p className="note">Movimientos registrados sin documento tributario. {tipo === 'venta' ? 'Revisa si corresponde emitir boleta o factura.' : 'No dan derecho a crédito fiscal.'}</p>
        <Table rows={d.sinDocumento} empty="No hay movimientos sin documento." columns={[
          { key: 'f', label: 'Fecha', render: (x) => fecha(x.fecha) },
          { key: 'c', label: 'Categoría', render: (x) => <>{x.categoria}<small className="muted block">{x.detalle}</small></> },
          { key: 't', label: 'Total', className: 'num', render: (x) => clp(x.total) },
        ]} />
      </>}
      {tab === 'boletas' && <>
        <p className="note">El detalle del RCV de ventas no trae las boletas una a una, por eso se comparan por total: compara {clp(d.totalBoletas)} con el total de boletas del período que muestra el resumen del RCV en sii.cl.</p>
        <Table rows={d.boletas} columns={[
          { key: 'f', label: 'Fecha', render: (x) => fecha(x.fecha) },
          { key: 'd', label: 'Documento', render: docCol },
          { key: 'c', label: 'Categoría', render: (x) => x.categoria },
          { key: 't', label: 'Total', className: 'num', render: (x) => clp(x.total) },
        ]} />
      </>}
      {tab === 'resumenes' && <>
        <p className="note">El SII informa estos documentos solo como total del mes (por ejemplo, ventas con tarjeta). El sistema los registra como una venta agregada y pagada al cierre del mes.</p>
        <Table rowKey={(x) => String(x.docTipo)} rows={d.resumenes} columns={[
          { key: 't', label: 'Tipo', render: (x) => `${DOC_TIPOS[x.docTipo] || 'Tipo'} (${x.docTipo})` },
          { key: 'n', label: 'Documentos', className: 'num', render: (x) => x.cantidad.toLocaleString('es-CL') },
          { key: 's', label: 'Según SII', className: 'num', render: (x) => clp(x.total) },
          { key: 'm', label: 'En sistema', className: 'num', render: (x) => <span className={x.totalSistema === x.total ? 'txt-ok' : 'txt-warn'}>{clp(x.totalSistema)}</span> },
        ]} />
      </>}
      {tab === 'ok' && <Table rowKey={(x) => x.key} rows={d.ok} empty="Aún no hay documentos cuadrados." columns={[
        { key: 'd', label: 'Documento', render: (x) => docCol(x.sii) },
        { key: 'r', label: quien, render: (x) => x.sii.razonSocial || x.sii.rut },
        { key: 't', label: 'Total', className: 'num', render: (x) => clp(signo(x.sii.docTipo) * x.sii.total) },
      ]} />}
    </section>
  );
}

const mesDe = (delta = 0) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + delta); return d.toISOString().slice(0, 7); };
const RANGOS = [['anio', 'Este año'], ['12', 'Últimos 12 meses'], ['mes', 'Solo este mes'], ['otro', 'Elegir meses']];

function Directo({ onDescargado }) {
  const { call, notify, user } = useApp();
  const esAdmin = user.role === 'admin';
  const [c, setC] = useState(null);
  const [editar, setEditar] = useState(false);
  const [f, setF] = useState({ metodo: 'clave', rutEmpresa: '', rutUsuario: '', clave: '', ambiente: 1, auto: true, pagadosAntiguos: true });
  const [pfx, setPfx] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rango, setRango] = useState('anio');
  const [desde, setDesde] = useState(mesDe(-11));
  const [hasta, setHasta] = useState(mesDe(0));
  const [forzar, setForzar] = useState(false);
  const cargar = useCallback(() => call('/sii/directo').then((r) => { setC(r); return r; }), [call]);
  useEffect(() => { cargar().catch(() => {}); }, [cargar]);
  // Mientras sincroniza, consulta el avance cada 2 segundos.
  useEffect(() => {
    if (c?.sync?.estado !== 'corriendo') return undefined;
    const t = setInterval(() => cargar().then((r) => { if (r.sync?.estado !== 'corriendo') { onDescargado(); notify(r.sync.estado === 'listo' ? `Listo: ${r.sync.ventas} ventas y ${r.sync.compras} compras del SII; ${r.sync.incorporados} nuevas en el sistema${r.sync.omitidos ? `; ${r.sync.omitidos} meses ya estaban guardados` : ''}.` : `No se pudo traer desde el SII: ${r.sync.errores[0] || ''}`, r.sync.estado === 'listo' ? undefined : 'error'); } }), 2000);
    return () => clearInterval(t);
  }, [c?.sync?.estado, cargar, onDescargado, notify]);

  async function conectar(e) {
    e.preventDefault();
    setBusy(true);
    let pfxBase64 = '';
    if (f.metodo === 'certificado' && pfx) pfxBase64 = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(pfx); });
    try { await call('/sii/directo', { method: 'PUT', body: { ...f, pfxBase64 } }); setF({ ...f, clave: '' }); setEditar(false); notify('Conectado con el SII.'); await cargar(); } catch (x) { notify(x.message, 'error'); }
    setBusy(false);
  }
  async function traer() {
    const ahora = mesDe(0);
    const [d, h] = rango === 'anio' ? [`${ahora.slice(0, 4)}-01`, ahora] : rango === '12' ? [mesDe(-11), ahora] : rango === 'mes' ? [ahora, ahora] : [desde, hasta];
    try { await call('/sii/directo/sincronizar', { method: 'POST', body: { desde: d, hasta: h, forzar } }); await cargar(); } catch (x) { notify(x.message, 'error'); }
  }
  if (!c) return null;
  const s = c.sync;
  const corriendo = s?.estado === 'corriendo';
  const formulario = (
    <form className="form-grid compact" onSubmit={conectar}>
      <div className="field field-full">
        <span className="field-label">Cómo entrar al SII</span>
        <div className="seg" role="radiogroup" aria-label="Cómo entrar al SII">
          <button type="button" role="radio" aria-checked={f.metodo === 'clave'} className={f.metodo === 'clave' ? 'on' : ''} onClick={() => setF({ ...f, metodo: 'clave' })}>Con clave tributaria</button>
          <button type="button" role="radio" aria-checked={f.metodo === 'certificado'} className={f.metodo === 'certificado' ? 'on' : ''} onClick={() => setF({ ...f, metodo: 'certificado' })}>Con certificado digital</button>
        </div>
      </div>
      <label className="field"><span className="field-label">RUT de la empresa</span><input value={f.rutEmpresa} onChange={(e) => setF({ ...f, rutEmpresa: e.target.value })} placeholder="77.123.456-7" required /></label>
      <label className="field"><span className="field-label">{f.metodo === 'clave' ? 'RUT con que entras al SII' : 'RUT del titular del certificado'}</span><input value={f.rutUsuario} onChange={(e) => setF({ ...f, rutUsuario: e.target.value })} placeholder={f.metodo === 'clave' ? 'Vacío = el de la empresa' : '12.345.678-9'} /></label>
      {f.metodo === 'certificado' && <label className="file field-full"><input type="file" accept=".pfx,.p12" onChange={(e) => setPfx(e.target.files[0] || null)} /><span>{pfx ? pfx.name : 'Certificado .pfx o .p12…'}</span></label>}
      <label className="field"><span className="field-label">{f.metodo === 'clave' ? 'Clave tributaria' : 'Clave del certificado'}</span><input type="password" value={f.clave} onChange={(e) => setF({ ...f, clave: e.target.value })} autoComplete="off" required={!c.configurado} /></label>
      <label className="check field-full"><input type="checkbox" checked={f.auto} onChange={(e) => setF({ ...f, auto: e.target.checked })} /><span>Traer automáticamente cada día a las 12:00 (mes actual y anterior)</span></label>
      <label className="check field-full"><input type="checkbox" checked={f.pagadosAntiguos} onChange={(e) => setF({ ...f, pagadosAntiguos: e.target.checked })} /><span>Documentos de hace más de 60 días: marcarlos como pagados (los recientes quedan por cobrar o por pagar)</span></label>
      <p className="small muted field-full">{f.metodo === 'clave' ? 'Si entras con tu RUT personal, debes ser representante de la empresa en el SII. Probamos la clave una sola vez al conectar: varios intentos fallidos bloquean la clave en el SII.' : 'El certificado y su clave quedan cifrados en este computador.'} Nunca se muestran ni se comparten.</p>
      <div className="field-full panel-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Conectando…' : 'Conectar con el SII'}</button>{c.configurado && <button type="button" className="btn btn-ghost" onClick={() => setEditar(false)}>Cancelar</button>}</div>
    </form>
  );
  return (
    <section className="panel sii-conexion">
      <div className="panel-head"><h2>Conexión con el SII</h2>{c.configurado && <span className="pill pill-ok">Conectado</span>}</div>
      {!c.configurado && (esAdmin ? <><p className="muted small">Conecta una vez y el sistema trae solo tus compras y ventas del Registro de Compras y Ventas.</p>{formulario}</> : <p className="note">El administrador debe conectar el sistema con el SII.</p>)}
      {c.configurado && !editar && <>
        <p className="small">Vía <strong>{c.proveedor === 'baseapi' && c.metodo === 'clave' ? 'BaseAPI' : 'conexión directa al SII'}</strong> · Empresa <strong>{c.rutEmpresa}</strong> · entra con {c.metodo === 'clave' ? 'clave tributaria' : 'certificado digital'} de {c.rutUsuario}{c.titular ? ` (${c.titular})` : ''} · {c.auto ? 'se actualiza cada día a las 12:00' : 'actualización manual'}{c.ultimaSync ? ` · última vez ${fechaHora(c.ultimaSync)}` : ''}</p>
        <div className="sii-traer">
          <div className="seg" role="radiogroup" aria-label="Qué meses traer">{RANGOS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={rango === k} className={rango === k ? 'on' : ''} onClick={() => setRango(k)}>{l}</button>)}</div>
          {rango === 'otro' && <div className="sii-meses"><label className="inline">Desde<input type="month" value={desde} onChange={(e) => setDesde(e.target.value)} /></label><label className="inline">Hasta<input type="month" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label></div>}
          <label className="check small"><input type="checkbox" checked={forzar} onChange={(e) => setForzar(e.target.checked)} /><span>Volver a descargar meses ya guardados</span></label>
          <button className="btn btn-primary btn-lg" disabled={corriendo} onClick={traer}>{corriendo ? 'Trayendo…' : 'Traer compras y ventas'}</button>
        </div>
        {s && (
          <div className="sii-avance" aria-live="polite">
            {corriendo && <><div className="barra"><i style={{ width: `${Math.round((s.hechos / s.total) * 100)}%` }} /></div><p className="small muted">Trayendo {s.actual || '…'} ({s.hechos} de {s.total})</p></>}
            {!corriendo && <p className={'small ' + (s.estado === 'error' ? 'txt-warn' : 'txt-ok')}>{s.estado === 'listo' ? `Última sincronización (${s.desde} a ${s.hasta}${s.proveedor === 'baseapi' ? ', vía BaseAPI' : ''}): ${s.ventas} ventas y ${s.compras} compras; ${s.incorporados} documentos nuevos quedaron en Ventas y Compras como "Sin clasificar"${s.resumenes ? `; ${s.resumenes} resúmenes del mes (ventas con tarjeta o boletas)` : ''}${s.omitidos ? `; ${s.omitidos} meses ya estaban guardados y no se volvieron a pedir` : ''}.` : 'No se pudo traer desde el SII.'}</p>}
            {s.errores?.length > 0 && <ul className="small txt-warn">{s.errores.slice(0, 5).map((e) => <li key={e}>{e}</li>)}</ul>}
            {s.avisos?.length > 0 && <ul className="small muted">{s.avisos.slice(0, 3).map((e) => <li key={e}>{e}</li>)}</ul>}
          </div>
        )}
        {esAdmin && <button className="link-btn small" onClick={() => { setF({ ...f, metodo: c.metodo, rutEmpresa: c.rutEmpresa, rutUsuario: c.rutUsuario, auto: c.auto, pagadosAntiguos: c.pagadosAntiguos, clave: '' }); setEditar(true); }}>Cambiar conexión</button>}
      </>}
      {c.configurado && editar && formulario}
    </section>
  );
}

export default function Sii() {
  const { call, notify } = useApp();
  const [periodo, setPeriodo] = useState(mesActual());
  const [tipo, setTipo] = useState('auto');
  const [archivo, setArchivo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [imports, setImports] = useState([]);
  const [cuadre, setCuadre] = useState(null);

  const cargar = useCallback(() => {
    call('/sii/periodos').then(setImports).catch(() => {});
    call(`/sii/cuadratura?periodo=${periodo}`).then(setCuadre).catch((e) => notify(e.message, 'error'));
  }, [periodo, call, notify]);
  useEffect(() => { cargar(); }, [cargar]);

  async function importar(e) {
    e.preventDefault();
    if (!archivo) return notify('Selecciona el archivo CSV del RCV.', 'error');
    setBusy(true);
    try {
      const csv = await leerArchivo(archivo);
      const r = await call('/sii/import', { method: 'POST', body: { periodo, tipo, csv, archivo: archivo.name } });
      notify(`RCV de ${r.tipo}s ${r.periodo} importado: ${r.filas} documentos por ${clp(r.total)}.`);
      setArchivo(null);
      e.target.reset();
      cargar();
    } catch (x) { notify(x.message, 'error'); }
    setBusy(false);
  }

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="eyebrow">Servicio de Impuestos Internos</p><h1>Cuadratura con el SII</h1></div>
        <label className="inline">Período<input type="month" value={periodo} onChange={(e) => setPeriodo(e.target.value)} /></label>
      </header>

      <Directo onDescargado={cargar} />

      <section className="panel">
        <h2>1 · O importa el archivo del RCV (alternativa manual)</h2>
        <ol className="steps">
          <li>Entra a <strong>sii.cl</strong> con el RUT de la empresa y abre el <strong>Registro de Compras y Ventas</strong>.</li>
          <li>Elige el período <strong>{periodo}</strong> y la pestaña Compras o Ventas.</li>
          <li>Descarga el <strong>detalle</strong> en CSV y súbelo aquí (uno para compras y otro para ventas).</li>
        </ol>
        <form className="import-form" onSubmit={importar}>
          <label className="file"><input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => setArchivo(e.target.files[0] || null)} /><span>{archivo ? archivo.name : 'Elegir archivo CSV…'}</span></label>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo"><option value="auto">Detectar compras/ventas</option><option value="venta">Ventas</option><option value="compra">Compras</option></select>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Importando…' : 'Importar'}</button>
        </form>
        {imports.length > 0 && (
          <details className="imports">
            <summary>Períodos importados ({imports.length})</summary>
            <Table rowKey={(x) => x.periodo + x.tipo} rows={imports} columns={[
              { key: 'p', label: 'Período', render: (x) => x.periodo },
              { key: 't', label: 'Tipo', render: (x) => (x.tipo === 'venta' ? 'Ventas' : 'Compras') },
              { key: 'f', label: 'Documentos', className: 'num', render: (x) => (x.filas + (x.docsResumen || 0)).toLocaleString('es-CL') },
              { key: 'm', label: 'Total', className: 'num', render: (x) => <>{clp(x.totalSii ?? x.total)}{x.totalResumen ? <small className="muted block">{clp(x.total)} detalle + {clp(x.totalResumen)} resumen</small> : null}</> },
              { key: 'a', label: 'Importado', render: (x) => <>{fechaHora(x.at)}<small className="muted block">{x.por}</small></> },
            ]} />
          </details>
        )}
      </section>

      <h2 className="sub-title">2 · Cuadratura {periodo}</h2>
      {cuadre ? <>
        <Bloque titulo="Ventas" tipo="venta" d={cuadre.ventas} periodo={periodo} onIncorporado={cargar} />
        <Bloque titulo="Compras" tipo="compra" d={cuadre.compras} periodo={periodo} onIncorporado={cargar} />
      </> : <p className="muted">Cargando…</p>}
      <p className="note">Se cruzan los documentos por tipo, folio y RUT. Tipos: {Object.entries(DOC_TIPOS).filter(([k]) => k !== '0').map(([k, v]) => `${k} ${v}`).join(' · ')}. En compras, el RCV agrupa por período de recepción, que puede diferir de la fecha del documento.</p>
    </div>
  );
}
