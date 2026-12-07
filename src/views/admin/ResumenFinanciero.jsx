// Resumen financiero (inspirado en el tablero de la intranet RIDS): tarjetas, antigüedad de la deuda,
// documentos por mes de emisión (pagado / por vencer / vencido), proyección y documentos abiertos.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from './AdminApp.jsx';
import { Table } from '../../components/ui.jsx';
import { clp, fecha, fechaHora, MESES, DOC_CORTO } from '../../lib/format.js';

const TRAMOS = { alDia: 'Dentro de plazo', d1_30: '1–30 días', d31_60: '31–60 días', d61_90: '61–90 días', d90: 'Más de 90 días' };
const mesCorto = (ym) => `${MESES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`;
const compacto = (n) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toLocaleString('es-CL', { maximumFractionDigits: 1 })} M` : Math.abs(n) >= 1e3 ? `${Math.round(n / 1e3)} mil` : String(Math.round(n)));

function Barras({ datos, series, alto = 220 }) {
  const W = 760, H = alto, top = 14, izq = 56, step = (W - izq) / datos.length, bw = Math.min(34, step * 0.62);
  const suma = Math.max(0, ...datos.map((d) => series.reduce((a, s) => a + Math.max(0, d[s.k]), 0)));
  if (!suma) return <p className="empty">Sin montos en este período.</p>;
  const max = suma;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg className="chart" viewBox={`0 ${-top} ${W} ${H + 30 + top}`} role="img" aria-label="Montos por mes">
      {ticks.map((g) => <g key={g}><line x1={izq} x2={W} y1={H - g * H} y2={H - g * H} className="grid" strokeDasharray={g ? '3 4' : undefined} /><text x={izq - 8} y={H - g * H + 4} textAnchor="end" className="axis">{compacto(g * max)}</text></g>)}
      {datos.map((d, i) => {
        const x = izq + i * step + (step - bw) / 2;
        let y = H;
        return (
          <g key={d.mes}>
            {series.map((s) => { const h = (Math.max(0, d[s.k]) / max) * H; y -= h; return h > 0 ? <rect key={s.k} x={x} y={y} width={bw} height={h} className={s.cls}><title>{`${mesCorto(d.mes)} · ${s.l}: ${clp(d[s.k])}`}</title></rect> : null; })}
            <text x={x + bw / 2} y={H + 20} textAnchor="middle" className="axis">{mesCorto(d.mes)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function ResumenFinanciero() {
  const { call, notify } = useApp();
  const [tipo, setTipo] = useState('venta');
  const [d, setD] = useState(null);
  const [vista, setVista] = useState('documentos');
  const [tramo, setTramo] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const cargar = useCallback((recalcular = false) => {
    setBusy(true);
    return call(`/finanzas/tablero?tipo=${tipo}${recalcular ? '&recalcular=1' : ''}`).then(setD).catch((e) => notify(e.message, 'error')).finally(() => setBusy(false));
  }, [call, notify, tipo]);
  useEffect(() => { setTramo(''); cargar(); }, [cargar]);

  const docs = useMemo(() => {
    if (!d) return [];
    const s = q.trim().toLowerCase();
    return d.documentos.filter((x) => {
      if (tramo) { const dias = x.diasVencido; const t = dias <= 0 ? 'alDia' : dias <= 30 ? 'd1_30' : dias <= 60 ? 'd31_60' : dias <= 90 ? 'd61_90' : 'd90'; if (t !== tramo) return false; }
      return !s || [x.folio, x.rut, x.razonSocial, x.detalle].join(' ').toLowerCase().includes(s);
    });
  }, [d, q, tramo]);

  if (!d) return <p className="muted">Calculando…</p>;
  const v = tipo === 'venta';
  const k = d.kpis;
  const quien = v ? 'Cliente' : 'Proveedor';
  return (
    <div className="tablero">
      <section className="panel tab-head">
        <div>
          <h2>Resumen financiero</h2>
          <p className="small muted">Facturación, vencimientos, pagos y lo pendiente {v ? 'por cobrar' : 'por pagar'}, con notas de crédito descontadas.</p>
          <p className="small tab-meta">
            {d.meta.ultimaSyncSii ? <>Última descarga del SII: <strong>{fechaHora(d.meta.ultimaSyncSii)}</strong> · </> : <>Sin descargas del SII · </>}
            Meses con datos este año: <strong>{d.meta.mesesConDatos}</strong> · Gestiones de cobranza: <strong>{d.meta.gestiones}</strong>
          </p>
        </div>
        <div className="tab-acc">
          <div className="seg" role="radiogroup" aria-label="Ver">
            <button type="button" role="radio" aria-checked={v} className={v ? 'on' : ''} onClick={() => setTipo('venta')}>Por cobrar</button>
            <button type="button" role="radio" aria-checked={!v} className={!v ? 'on' : ''} onClick={() => setTipo('compra')}>Por pagar</button>
          </div>
          <span className="small muted">Calculado {new Date(d.calculado).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}{d.cache ? ' (caché)' : ''}</span>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => cargar(true)}>{busy ? 'Calculando…' : 'Recalcular'}</button>
        </div>
      </section>

      <div className="kpis">
        <div className="kpi kpi-ok"><span>{v ? 'Cobrado este mes' : 'Pagado este mes'}</span><strong>{clp(k.pagosMes)}</strong><small>{k.pagosMesDocs} documentos</small></div>
        <div className="kpi kpi-sun"><span>Por vencer</span><strong>{clp(k.porVencer)}</strong><small>{k.porVencerDocs} documentos</small></div>
        <div className="kpi kpi-alerta"><span>Vencido</span><strong>{clp(k.vencido)}</strong><small>{k.vencidoDocs} documentos</small></div>
        <div className="kpi kpi-accent"><span>Total {v ? 'por cobrar' : 'por pagar'}</span><strong>{clp(k.total)}</strong><small>{k.totalDocs} documentos abiertos</small></div>
      </div>

      <div className="grid-2 tab-grid">
        <section className="panel">
          <div className="panel-head"><h2>Antigüedad de la deuda</h2></div>
          <p className="small muted">Pulsa un tramo para ver sus documentos.</p>
          <div className="tramos">
            {d.tramos.map((t) => (
              <button key={t.clave} type="button" className={`tramo t-${t.clave}${tramo === t.clave ? ' on' : ''}`} aria-pressed={tramo === t.clave} onClick={() => setTramo(tramo === t.clave ? '' : t.clave)}>
                <span className="tramo-top"><strong>{TRAMOS[t.clave]}</strong><span>{t.docs} doc. · <b>{clp(t.monto)}</b> {t.pct}%</span></span>
                <span className="tramo-bar">{t.monto > 0 && <i style={{ width: `${Math.max(t.pct, 1)}%` }} />}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>{vista === 'documentos' ? 'Documentos por mes de emisión' : 'Proyección de vencimientos'}</h2>
            <div className="seg seg-sm" role="radiogroup" aria-label="Gráfico">
              <button type="button" role="radio" aria-checked={vista === 'documentos'} className={vista === 'documentos' ? 'on' : ''} onClick={() => setVista('documentos')}>Documentos</button>
              <button type="button" role="radio" aria-checked={vista === 'proyeccion'} className={vista === 'proyeccion' ? 'on' : ''} onClick={() => setVista('proyeccion')}>Proyección</button>
            </div>
          </div>
          {vista === 'documentos' ? <>
            <p className="small muted">Últimos 12 meses: monto {v ? 'cobrado' : 'pagado'}, por vencer y vencido según el mes de emisión.</p>
            <Barras datos={d.serie} series={[{ k: 'pagado', l: v ? 'Cobrado' : 'Pagado', cls: 'b-ok' }, { k: 'porVencer', l: 'Por vencer', cls: 'b-sun' }, { k: 'vencido', l: 'Vencido', cls: 'b-alerta' }]} />
            <p className="legend"><i className="lg-ok" />{v ? 'Cobrado' : 'Pagado'}<i className="lg-sun" />Por vencer<i className="lg-alerta" />Vencido</p>
          </> : <>
            <p className="small muted">Lo que vence en los próximos 6 meses. Ya vencido: <strong className="txt-warn">{clp(d.proyeccion.vencido)}</strong>.</p>
            <Barras datos={d.proyeccion.meses} series={[{ k: 'monto', l: 'Vence', cls: 'b-sun' }]} />
          </>}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div><h2>Todos los documentos {v ? 'por cobrar' : 'por pagar'}</h2><p className="small muted">{docs.length} documentos · {clp(docs.reduce((a, x) => a + x.saldo, 0))}{tramo && <> · tramo <strong>{TRAMOS[tramo]}</strong> <button className="link-btn small" onClick={() => setTramo('')}>quitar filtro</button></>}</p></div>
          <input type="search" className="tab-buscar" placeholder={`Buscar ${quien.toLowerCase()}, RUT o folio`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar documentos" />
        </div>
        <Table rows={docs} empty={tramo || q ? 'Ningún documento coincide.' : `No hay documentos ${v ? 'por cobrar' : 'por pagar'}.`} columns={[
          { key: 'doc', label: 'Documento', render: (x) => <strong>{`${DOC_CORTO[x.docTipo] || x.docTipo}-${x.folio || 's/n'}`}</strong> },
          { key: 'q', label: quien, render: (x) => <><div>{x.razonSocial || (v ? 'Clientes con boleta' : 'Sin RUT')}</div><small className="muted">{x.rut}</small></> },
          { key: 'e', label: 'Emisión', render: (x) => fecha(x.fecha) },
          { key: 'vn', label: 'Vencimiento', render: (x) => fecha(x.vence) },
          { key: 'd', label: 'Días', className: 'num', render: (x) => (x.diasVencido > 0 ? <span className="pill pill-alerta">{x.diasVencido} vencido</span> : <span className="pill pill-ok">al día</span>) },
          { key: 's', label: 'Saldo', className: 'num', render: (x) => <strong>{clp(x.saldo)}</strong> },
        ]} />
      </section>
    </div>
  );
}
