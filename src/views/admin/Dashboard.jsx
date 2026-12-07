import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from './AdminApp.jsx';
import { clp, MESES } from '../../lib/format.js';

function Chart({ meses }) {
  const max = Math.max(1, ...meses.flatMap((m) => [m.ventas, m.compras]));
  const W = 720, H = 240, bw = 18, step = W / 12;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H + 28}`} role="img" aria-label="Ventas y compras por mes">
      {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1="0" x2={W} y1={H - g * H} y2={H - g * H} className="grid" />)}
      {meses.map((m, i) => {
        const x = i * step + step / 2;
        const hv = (Math.max(0, m.ventas) / max) * H, hc = (Math.max(0, m.compras) / max) * H;
        return (
          <g key={m.mes}>
            <rect x={x - bw - 1} y={H - hv} width={bw} height={hv} rx="3" className="bar-v"><title>{`${MESES[i]} ventas ${clp(m.ventas)}`}</title></rect>
            <rect x={x + 1} y={H - hc} width={bw} height={hc} rx="3" className="bar-c"><title>{`${MESES[i]} compras ${clp(m.compras)}`}</title></rect>
            <text x={x} y={H + 20} textAnchor="middle" className="axis">{MESES[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Dashboard() {
  const { call, notify, user } = useApp();
  const [anio, setAnio] = useState(String(new Date().getFullYear()));
  const [d, setD] = useState(null);
  useEffect(() => { call(`/dashboard?anio=${anio}`).then(setD).catch((e) => notify(e.message, 'error')); }, [anio, call, notify]);
  if (!d) return <p className="muted">Cargando…</p>;

  const mesIdx = String(new Date().getFullYear()) === d.anio ? new Date().getMonth() : 11;
  const m = d.meses[mesIdx];
  const tot = d.meses.reduce((a, x) => ({ v: a.v + x.ventas, c: a.c + x.compras, nv: a.nv + x.netoVentas, nc: a.nc + x.netoCompras, deb: a.deb + x.ivaDebito, cre: a.cre + x.ivaCredito }), { v: 0, c: 0, nv: 0, nc: 0, deb: 0, cre: 0 });
  const maxCat = Math.max(1, ...d.categorias.map((c) => c.total));

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Resumen</h1></div>
        <select value={anio} onChange={(e) => setAnio(e.target.value)} aria-label="Año">{d.anios.map((a) => <option key={a}>{a}</option>)}</select>
      </header>

      <div className="kpis">
        <div className="kpi"><span>Ventas del mes</span><strong>{clp(m.ventas)}</strong><small>Neto {clp(m.netoVentas)}</small></div>
        <div className="kpi"><span>Compras del mes</span><strong>{clp(m.compras)}</strong><small>Neto {clp(m.netoCompras)}</small></div>
        <div className="kpi kpi-accent"><span>Margen neto del mes</span><strong>{clp(m.netoVentas - m.netoCompras)}</strong><small>Ventas netas − compras netas</small></div>
        <div className="kpi"><span>IVA estimado del mes</span><strong>{clp(m.ivaDebito - m.ivaCredito)}</strong><small>Débito {clp(m.ivaDebito)} · Crédito {clp(m.ivaCredito)}</small></div>
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Ventas y compras {d.anio}</h2><div className="legend"><i className="lg-v" />Ventas <i className="lg-c" />Compras</div></div>
        <Chart meses={d.meses} />
        <div className="year-tot">
          <div><span>Ventas año</span><strong>{clp(tot.v)}</strong></div>
          <div><span>Compras año</span><strong>{clp(tot.c)}</strong></div>
          <div><span>Margen neto año</span><strong>{clp(tot.nv - tot.nc)}</strong></div>
          <div><span>IVA estimado año</span><strong>{clp(tot.deb - tot.cre)}</strong></div>
        </div>
      </section>

      <div className="grid-2">
        <section className="panel">
          <h2>Ventas por categoría</h2>
          {d.categorias.length ? d.categorias.map((c) => (
            <div key={c.nombre} className="catbar"><span>{c.nombre}</span><div><i style={{ width: `${(Math.max(0, c.total) / maxCat) * 100}%` }} /></div><strong>{clp(c.total)}</strong></div>
          )) : <p className="empty">Sin ventas este año.</p>}
        </section>
        <section className="panel">
          <h2>Pendientes</h2>
          <div className="pend"><span>Por cobrar (ventas)</span><strong>{clp(d.pendCobrar)}</strong></div>
          <div className="pend"><span>Por pagar (compras)</span><strong>{clp(d.pendPagar)}</strong></div>
          <div className="pend"><span>Solicitudes nuevas del sitio</span><strong>{d.solicitudesNuevas}</strong></div>
          <div className="panel-actions">
            {user?.role === 'admin' && !user.sinSii && <Link className="btn btn-primary btn-sm" to="/admin/sii">Cuadrar con SII</Link>}
            <Link className="btn btn-ghost btn-sm" to="/admin/solicitudes">Ver solicitudes</Link>
          </div>
        </section>
      </div>
      <p className="note">El IVA mostrado es una estimación (débito de ventas − crédito de compras registradas). La declaración oficial (F29) se hace en sii.cl.</p>
    </div>
  );
}
