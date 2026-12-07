import { useEffect, useRef, useState } from 'react';

// Carrusel de fotos del campo (fotos propias de Campo Petrichor). Tira deslizable que muestra cada foto
// completa (verticales y horizontales), con flechas, avance automático suave y pausa al pasar el mouse o tocar.
export const FOTOS_CAMPO = [
  { src: '/fotos/zanahorias-colores.webp', w: 1200, h: 1600, alt: 'Atados de zanahorias de colores: naranjas, amarillas, rojas y moradas', txt: 'Zanahorias de colores' },
  { src: '/fotos/zapallos-cosecha.webp', w: 1600, h: 900, alt: 'Cosecha de zapallos de distintas variedades sobre la tierra', txt: 'Cosecha de zapallos' },
  { src: '/fotos/brocoli-huerto.webp', w: 1600, h: 1200, alt: 'En el huerto, mostrando un brócoli recién cosechado', txt: 'Brócoli recién cosechado' },
  { src: '/fotos/patipan-blanco.webp', w: 900, h: 1600, alt: 'Zapallos patty pan blancos sobre el mulch del huerto', txt: 'Zapallitos patty pan' },
  { src: '/fotos/zanahorias-mano.webp', w: 1200, h: 1600, alt: 'Zanahorias con formas curiosas en la mano, con el huerto de fondo', txt: 'Sin calibre: tal como salen de la tierra' },
  { src: '/fotos/zapallos-variedades.webp', w: 900, h: 1600, alt: 'Zapallos butternut, de guarda y blancos', txt: 'Zapallos de guarda' },
  { src: '/fotos/zanahorias-mesa.webp', w: 1200, h: 1600, alt: 'Atados de zanahorias sobre una mesa de madera', txt: 'Lista para las canastas' },
  { src: '/fotos/zapallos-camote.webp', w: 900, h: 1600, alt: 'Zapallos camote y de guarda en tonos naranjos y grises', txt: 'Zapallo camote' },
];

// Movimiento continuo e infinito: la lista se dibuja dos veces y, al llegar a la mitad, la posición vuelve
// atrás exactamente un largo de lista, sin que se note el salto. Flechas y deslizar siguen funcionando.
export default function FotosCampo({ fotos = FOTOS_CAMPO, velocidad = 40 /* px por segundo */ }) {
  const pista = useRef(null);
  const pos = useRef(0);
  const espera = useRef(0); // hasta cuándo se detiene tras una acción manual
  const [enPausa, setEnPausa] = useState(false);
  const [visible, setVisible] = useState(true);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const auto = !enPausa && !reduce && visible;

  const mitad = () => (pista.current ? pista.current.scrollWidth / 2 : 0);
  const envolver = (x) => { const m = mitad(); if (!m) return x; return ((x % m) + m) % m; };

  useEffect(() => { // solo se mueve cuando está en pantalla y la pestaña está visible
    const el = pista.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return undefined;
    let id, antes = performance.now();
    const paso = (ahora) => {
      const dt = Math.min(64, ahora - antes); antes = ahora;
      const el = pista.current;
      if (el && !document.hidden && ahora > espera.current) {
        pos.current = envolver(pos.current + (velocidad * dt) / 1000);
        el.scrollLeft = pos.current;
      }
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [auto, velocidad]);

  // Si la persona desliza o usa la rueda, se respeta su posición y el movimiento sigue desde ahí.
  const alDesplazar = () => {
    const el = pista.current;
    if (!el) return;
    if (Math.abs(el.scrollLeft - pos.current) > 2) {
      pos.current = envolver(el.scrollLeft);
      if (pos.current !== el.scrollLeft) el.scrollLeft = pos.current;
    }
  };
  const tomarControl = (ms = 2500) => { espera.current = performance.now() + ms; };

  const mover = (dir) => {
    const el = pista.current;
    if (!el) return;
    const ancho = (el.children[0]?.offsetWidth || 300) + 16;
    tomarControl(1600);
    const destino = envolver(pos.current + dir * ancho);
    pos.current = destino;
    el.scrollTo({ left: destino, behavior: reduce ? 'auto' : 'smooth' });
  };

  const lista = [...fotos, ...fotos];
  return (
    <div className="fotos-campo" role="region" aria-roledescription="carrusel" aria-label="Fotos del campo"
      onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); } }}>
      <ul className="fc-pista" ref={pista} onScroll={alDesplazar} tabIndex="0"
        onTouchStart={() => tomarControl(60_000)} onTouchEnd={() => tomarControl(2500)} onWheel={() => tomarControl(2500)}>
        {lista.map((f, k) => (
          <li key={`${f.src}-${k}`} className="fc-slide" style={{ aspectRatio: `${f.w} / ${f.h}` }} aria-hidden={k >= fotos.length} aria-label={k < fotos.length ? `${k + 1} de ${fotos.length}` : undefined}>
            <img src={f.src} alt={k < fotos.length ? f.alt : ''} width={f.w} height={f.h} loading="lazy" decoding="async" />
            <span className="fc-txt">{f.txt}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="fc-flecha izq" onClick={() => mover(-1)} aria-label="Fotos anteriores"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      <button type="button" className="fc-flecha der" onClick={() => mover(1)} aria-label="Fotos siguientes"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      {!reduce && <button type="button" className="fc-pausa" onClick={() => setEnPausa(!enPausa)} aria-pressed={enPausa} aria-label={enPausa ? 'Reanudar el movimiento de las fotos' : 'Pausar el movimiento de las fotos'}>
        {enPausa
          ? <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor" /></svg>
          : <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" /></svg>}
      </button>}
    </div>
  );
}
