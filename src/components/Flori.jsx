import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useCart } from '../lib/cart.jsx';
import { clp } from '../lib/format.js';
import { SITE, FLORI } from '../config/site.js';

// Flori: la flor ayudante. Recomienda según personas, días y lo que buscan. Funciona con reglas simples (sin IA externa).
export function FloriCara({ size = 56, feliz = true }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="flori-cara">
      <g className="flori-petalos">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <ellipse key={a} cx="50" cy="22" rx="12" ry="20" fill={a % 90 === 0 ? '#F27D76' : '#F6A6A0'} transform={`rotate(${a} 50 50)`} />)}
      </g>
      <circle cx="50" cy="50" r="22" fill="#FFE550" />
      <circle cx="42" cy="47" r="3" fill="#1E4B46" className="flori-ojo" />
      <circle cx="58" cy="47" r="3" fill="#1E4B46" className="flori-ojo" />
      <circle cx="36" cy="55" r="3.5" fill="#F6A6A0" opacity=".8" />
      <circle cx="64" cy="55" r="3.5" fill="#F6A6A0" opacity=".8" />
      <path d={feliz ? 'M42 57 Q50 64 58 57' : 'M43 59 Q50 61 57 59'} stroke="#1E4B46" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const OPCIONES_PERSONAS = [1, 2, 3, 4, 5, 6, 8, 10];
const OPCIONES_DIAS = [[3, '3 días'], [7, '1 semana'], [14, '2 semanas'], [30, '1 mes']];

function recomendar(r, porSlug) {
  const items = [];
  const add = (slug, qty) => { const p = porSlug[slug]; if (p && qty > 0 && !p.agotado) items.push({ p, qty }); };
  const pd = r.personas * r.dias;
  if (r.busca === 'verduras') {
    const canastas = Math.max(1, Math.ceil(pd / FLORI.personasDiasPorCanasta));
    if (r.vino) { add('canasta-tierra-vina-cabernet', 1); add('canasta-tierra-vina', canastas - 1); }
    else add('canasta-tierra-vina', canastas);
    return { items, nota: `Calculé ${canastas} canasta${canastas > 1 ? 's' : ''} para ${r.personas} persona${r.personas > 1 ? 's' : ''} durante ${r.dias} días, considerando que una canasta rinde para unas ${FLORI.personasDiasPorCanasta} porciones diarias. Si son de buen diente, súmale una.` };
  }
  if (r.busca === 'vino') {
    const botellas = Math.max(1, Math.ceil(pd / FLORI.personasDiasPorBotella));
    if (botellas <= 2) { add('canasta-tierra-vina-cabernet', botellas); return { items, nota: `Para ${botellas} botella${botellas > 1 ? 's' : ''} te conviene la canasta con Cabernet: viene la cosecha de la semana más el vino.` }; }
    const cajas = Math.ceil(botellas / 6);
    add('caja-cabernet-6', cajas);
    return { items, nota: `Calculé unas ${botellas} botellas (una cada ${FLORI.personasDiasPorBotella} porciones diarias), así que te sugiero ${cajas} caja${cajas > 1 ? 's' : ''} de 6 con 2024 y 2025 para comparar.` };
  }
  if (r.busca === 'regalo') {
    if (r.regalo === 'experiencia') {
      add('giftcard-cosecha-y-vino-2', Math.floor(r.personas / 2));
      add('giftcard-cosecha-y-vino-1', r.personas % 2);
      return { items, nota: `Gift cards de Cosecha y Vino para ${r.personas} adulto${r.personas > 1 ? 's' : ''}. Se canjean agendando por WhatsApp.` };
    }
    add(r.regalo === 'canasta-vino' ? 'giftcard-canasta-cabernet' : 'giftcard-canasta', 1);
    return { items, nota: 'La gift card se envía por WhatsApp o correo con un código, y el despacho va incluido al canjearla.' };
  }
  return { items, nota: '' };
}

export default function Flori() {
  const [abierto, setAbierto] = useState(false);
  const [aviso, setAviso] = useState(false);
  const [paseo, setPaseo] = useState(false);
  const [saludo, setSaludo] = useState(0);
  const [paso, setPaso] = useState('inicio');
  const [r, setR] = useState({ busca: '', personas: 2, dias: 7, vino: false, regalo: '', adultos: 2, ninos: 0, bebes: 0 });
  const [productos, setProductos] = useState(null);
  const [listo, setListo] = useState(false);
  const cart = useCart();
  const nav = useNavigate();
  const fin = useRef(null);

  useEffect(() => {
    let visto = false;
    try { visto = sessionStorage.getItem('flori_visto') === '1'; } catch { /* */ }
    if (visto) return undefined;
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Flori entra caminando por la pantalla y, al llegar a su esquina, ofrece ayuda.
    const t = setTimeout(() => (quieto ? setAviso(true) : setPaseo(true)), 3500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (abierto && !productos) api('/public/tienda/products').then((d) => setProductos(d.productos)).catch(() => setProductos([])); }, [abierto, productos]);
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [paso]);

  // Mientras el ofrecimiento está visible, Flori saluda de vez en cuando (máximo 3 veces).
  useEffect(() => {
    if (!aviso || saludo >= 3) return undefined;
    const t = setTimeout(() => setSaludo((n) => n + 1), 9000);
    return () => clearTimeout(t);
  }, [aviso, saludo]);
  // Mientras Flori habla, el botón de WhatsApp se aparta para no taparse.
  useEffect(() => { document.body.classList.toggle('flori-hablando', aviso && !abierto); return () => document.body.classList.remove('flori-hablando'); }, [aviso, abierto]);
  const suscribirme = () => { setAviso(false); setAbierto(false); try { sessionStorage.setItem('flori_visto', '1'); } catch { /* */ } nav('/suscripcion#suscribirme'); };
  const ahoraNo = () => { setAviso(false); try { sessionStorage.setItem('flori_visto', '1'); } catch { /* */ } };
  const abrir = () => { setAbierto(true); setAviso(false); setPaseo(false); try { sessionStorage.setItem('flori_visto', '1'); } catch { /* */ } };
  const reiniciar = () => { setPaso('inicio'); setListo(false); setR({ busca: '', personas: 2, dias: 7, vino: false, regalo: '', adultos: 2, ninos: 0, bebes: 0 }); };
  const porSlug = Object.fromEntries((productos || []).map((p) => [p.slug, p]));
  const rec = paso === 'resultado' ? recomendar(r, porSlug) : null;
  const total = rec ? rec.items.reduce((a, x) => a + x.p.precio * x.qty, 0) : 0;
  const totalExp = r.adultos * FLORI.precioAdulto + r.ninos * FLORI.precioNino;

  function agregar() {
    rec.items.forEach(({ p, qty }) => cart.add(p, qty));
    setListo(true);
  }

  const Num = ({ k, min = 0, max = 30 }) => (
    <div className="flori-num">
      <button type="button" onClick={() => setR({ ...r, [k]: Math.max(min, r[k] - 1) })} aria-label="Menos">−</button>
      <strong>{r[k]}</strong>
      <button type="button" onClick={() => setR({ ...r, [k]: Math.min(max, r[k] + 1) })} aria-label="Más">+</button>
    </div>
  );
  const Chips = ({ ops, on }) => <div className="flori-chips">{ops.map(([v, l]) => <button type="button" key={l} onClick={() => on(v)}>{l}</button>)}</div>;
  const Msg = ({ children }) => <div className="flori-msg">{children}</div>;
  const Yo = ({ children }) => <div className="flori-yo">{children}</div>;

  const BUSCA = { verduras: 'Verduras para la casa', vino: 'Vino', regalo: 'Un regalo', visita: 'Visitar el campo', suscripcion: 'Quiero suscribirme' };

  return (
    <>
      {!abierto && (
        <div className="flori-flot">
          {aviso && (
            <div className="flori-aviso" role="status">
              <p><strong>¡Hola! Soy Flori.</strong> ¿Te ayudo a elegir tu canasta, el vino o un regalo?</p>
              <div className="flori-aviso-acc">
                <button type="button" className="btn btn-primary btn-sm" onClick={abrir}>Sí, ayúdame</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={suscribirme}>Quiero suscribirme</button>
                <button type="button" className="link-btn small" onClick={ahoraNo}>Ahora no</button>
              </div>
            </div>
          )}
          <button type="button" key={saludo} className={'flori-btn' + (paseo ? ' paseando' : '') + (aviso && saludo ? ' saluda' : '')} onClick={abrir} aria-label="Abrir a Flori, la ayudante para elegir"
            onAnimationEnd={(e) => { if (e.animationName === 'floriPaseo') { setPaseo(false); setAviso(true); } }}>
            <FloriCara size={62} />
          </button>
        </div>
      )}
      {abierto && (
        <div className="flori-panel" role="dialog" aria-label="Flori, ayudante para elegir">
          <header className="flori-head">
            <FloriCara size={44} />
            <div><strong>Flori</strong><span>Te ayudo a elegir qué pedir</span></div>
            <button type="button" className="icon-btn" onClick={() => setAbierto(false)} aria-label="Cerrar">✕</button>
          </header>
          <div className="flori-cuerpo">
            <Msg>Hola, soy Flori, la flor ayudante de Campo Petrichor. Cuéntame qué buscas y te digo cuánto pedir.</Msg>
            {paso === 'inicio' && <Chips ops={Object.entries(BUSCA)} on={(v) => { if (v === 'suscripcion') return suscribirme(); setR({ ...r, busca: v }); setPaso(v === 'regalo' ? 'regalo' : v === 'visita' ? 'visita' : 'personas'); }} />}

            {r.busca && <Yo>{BUSCA[r.busca]}</Yo>}

            {r.busca === 'regalo' && paso !== 'inicio' && <>
              <Msg>¡Qué lindo! ¿Qué te gustaría regalar?</Msg>
              {paso === 'regalo' && <Chips ops={[['experiencia', 'La experiencia Cosecha y Vino'], ['canasta', 'Una canasta'], ['canasta-vino', 'Canasta con vino']]} on={(v) => { setR({ ...r, regalo: v }); setPaso(v === 'experiencia' ? 'personas' : 'resultado'); }} />}
              {r.regalo && <Yo>{{ experiencia: 'La experiencia', canasta: 'Una canasta', 'canasta-vino': 'Canasta con vino' }[r.regalo]}</Yo>}
            </>}

            {(r.busca === 'verduras' || r.busca === 'vino' || r.regalo === 'experiencia') && paso !== 'inicio' && <>
              <Msg>{r.regalo === 'experiencia' ? '¿Para cuántos adultos?' : '¿Cuántas personas son en casa?'}</Msg>
              {paso === 'personas' ? <>
                <div className="flori-chips">{OPCIONES_PERSONAS.map((n) => <button type="button" key={n} className={r.personas === n ? 'on' : ''} onClick={() => setR({ ...r, personas: n })}>{n}</button>)}</div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setPaso(r.regalo === 'experiencia' ? 'resultado' : 'dias')}>Listo</button>
              </> : <Yo>{r.personas} {r.personas > 1 ? 'personas' : 'persona'}</Yo>}
            </>}

            {(r.busca === 'verduras' || r.busca === 'vino') && ['dias', 'vino', 'resultado'].includes(paso) && <>
              <Msg>¿Para cuántos días quieres abastecerte?</Msg>
              {paso === 'dias' ? <Chips ops={OPCIONES_DIAS} on={(v) => { setR({ ...r, dias: v }); setPaso(r.busca === 'verduras' ? 'vino' : 'resultado'); }} /> : <Yo>{OPCIONES_DIAS.find((x) => x[0] === r.dias)?.[1]}</Yo>}
            </>}

            {r.busca === 'verduras' && ['vino', 'resultado'].includes(paso) && <>
              <Msg>¿Le sumamos una botella de nuestro Cabernet?</Msg>
              {paso === 'vino' ? <Chips ops={[[true, 'Sí, con vino'], [false, 'Solo verduras']]} on={(v) => { setR({ ...r, vino: v }); setPaso('resultado'); }} /> : <Yo>{r.vino ? 'Sí, con vino' : 'Solo verduras'}</Yo>}
            </>}

            {r.busca === 'visita' && <>
              <Msg>¡Te esperamos en Paine! Cosecha y Vino es de {SITE.horarioExperiencia}. ¿Quiénes vienen?</Msg>
              <div className="flori-visita">
                <label><span>Adultos</span><Num k="adultos" /></label>
                <label><span>3 a 17 años</span><Num k="ninos" /></label>
                <label><span>0 a 3 años</span><Num k="bebes" /></label>
              </div>
              <Msg>Valor estimado: <strong>{clp(totalExp)}</strong> (adultos {clp(FLORI.precioAdulto)}, 3 a 17 años {clp(FLORI.precioNino)}, menores de 3 gratis). Los cupos son limitados.</Msg>
              <div className="flori-acc">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => { setAbierto(false); nav('/#reservar'); setTimeout(() => window.dispatchEvent(new CustomEvent('cp-interes', { detail: 'cosecha-y-vino' })), 300); }}>Reservar</button>
                <a className="btn btn-ghost btn-sm" href={`${SITE.whatsapp}?text=${encodeURIComponent(`Hola, quiero reservar Cosecha y Vino para ${r.adultos} adultos${r.ninos ? `, ${r.ninos} de 3 a 17 años` : ''}${r.bebes ? ` y ${r.bebes} menores de 3` : ''}.`)}`} target="_blank" rel="noopener noreferrer">Por WhatsApp</a>
              </div>
            </>}

            {paso === 'resultado' && rec && <>
              {!productos ? <Msg>Revisando la tienda…</Msg> : rec.items.length ? <>
                <Msg>Te recomiendo:</Msg>
                <div className="flori-rec">
                  {rec.items.map(({ p, qty }) => <div key={p.id}><span>{qty} × {p.nombre}</span><strong>{clp(p.precio * qty)}</strong></div>)}
                  <div className="flori-total"><span>Total</span><strong>{clp(total)}</strong></div>
                </div>
                {rec.nota && <p className="flori-nota">{rec.nota}</p>}
                {rec.items.some(({ p }) => p.contenido?.length) && (() => { const p = rec.items.find((x) => x.p.contenido?.length).p; return (
                  <div className="flori-msg">Esta semana cada {p.categoria === 'Cajas de vino' ? 'caja' : 'canasta'} trae: {p.contenido.map((c) => `${c.cantidad.toLocaleString('es-CL')} ${c.unidad === 'unidad' ? '' : c.unidad + ' de '}${c.nombre.toLowerCase()}`).join(', ')}.</div>
                ); })()}
                {rec.items.filter(({ p, qty }) => p.disponibles !== null && p.disponibles < qty).map(({ p }) => <p key={p.id} className="flori-nota txt-warn">Ojo: de {p.nombre} quedan {p.disponibles} esta semana. Escríbenos y vemos cómo completar tu pedido.</p>)}
                <div className="flori-acc">
                  {!listo
                    ? <button type="button" className="btn btn-primary btn-sm" onClick={agregar}>Agregar al carro</button>
                    : <button type="button" className="btn btn-primary btn-sm" onClick={() => { setAbierto(false); nav('/tienda/pedido'); }}>Ir a pagar</button>}
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAbierto(false); nav('/tienda'); }}>Ver la tienda</button>
                </div>
                {listo && <p className="flori-nota">Listo, quedó en tu carro.</p>}
                {rec.items.some(({ p }) => p.categoria === 'Canastas') && <p className="flori-nota">¿La quieres cada semana? <button type="button" className="link-btn" onClick={() => { setAbierto(false); nav('/suscripcion?p=' + rec.items.find(({ p }) => p.categoria === 'Canastas').p.id); }}>Suscríbete</button> y la recibes sin pedirla.</p>}
              </> : <Msg>Esta semana no tengo ese producto disponible en la tienda. Escríbenos por <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a> y te ayudamos.</Msg>}
            </>}

            {paso !== 'inicio' && <button type="button" className="link-btn small flori-otra" onClick={reiniciar}>Empezar de nuevo</button>}
            <div ref={fin} />
          </div>
        </div>
      )}
    </>
  );
}
