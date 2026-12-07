import { useCallback, useEffect, useRef, useState } from 'react';

// Carrusel de la portada con fotos reales de @campopetrichor: cambio suave, avance automático,
// pausa al pasar el mouse o tocar, flechas, puntos y deslizar en celular.
export const FOTOS_PORTADA = [
  { src: '/fotos/h-caro-mick.webp', alt: 'Caro y Mick en el huerto de Campo Petrichor', txt: 'Caro y Mick en el huerto' },
  { src: '/fotos/h-grupo-cordillera.webp', alt: 'Amigos en el campo con la cordillera de fondo', txt: 'Con la cordillera de fondo' },
  { src: '/fotos/h-cata.webp', alt: 'Cata de Cabernet Sauvignon al aire libre', txt: 'Cata de Cabernet junto al huerto' },
  { src: '/fotos/h-canasta.webp', alt: 'Canasta con zapallo, pepino, betarragas y zanahorias', txt: 'Canasta Tierra & Viña' },
  { src: '/fotos/h-huerto.webp', alt: 'En el huerto, junto a los invernaderos', txt: 'Sin arar y sin tractor' },
  { src: '/fotos/h-invernadero.webp', alt: 'Visita guiada en el invernadero con flores amarillas', txt: 'Visitas al invernadero' },
  { src: '/fotos/h-vino.webp', alt: 'Botellas de Cabernet Sauvignon de Campo Petrichor', txt: 'Cabernet Sauvignon 2024 y 2025' },
  { src: '/fotos/h-amigos.webp', alt: 'Celebrando la cosecha en Campo Petrichor', txt: 'Compartiendo la cosecha' },
];

export default function Carrusel({ fotos = FOTOS_PORTADA, intervalo = 5000 }) {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const toque = useRef(null);
  const n = fotos.length;
  const ir = useCallback((k) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (pausa || reduce) return undefined;
    const t = setTimeout(() => ir(i + 1), intervalo);
    return () => clearTimeout(t);
  }, [i, pausa, intervalo, ir]);

  useEffect(() => { // pausa si la pestaña no está visible
    const v = () => setPausa(document.hidden);
    document.addEventListener('visibilitychange', v);
    return () => document.removeEventListener('visibilitychange', v);
  }, []);

  const onKey = (e) => { if (e.key === 'ArrowRight') ir(i + 1); if (e.key === 'ArrowLeft') ir(i - 1); };
  const start = (e) => { toque.current = e.touches[0].clientX; setPausa(true); };
  const end = (e) => {
    if (toque.current !== null) { const dx = e.changedTouches[0].clientX - toque.current; if (Math.abs(dx) > 40) ir(dx < 0 ? i + 1 : i - 1); }
    toque.current = null; setPausa(false);
  };

  return (
    <div className="carrusel" role="region" aria-roledescription="carrusel" aria-label="Fotos de Campo Petrichor" tabIndex="0"
      onKeyDown={onKey} onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)} onFocus={() => setPausa(true)} onBlur={() => setPausa(false)}
      onTouchStart={start} onTouchEnd={end}>
      <div className="car-marco">
        {fotos.map((f, k) => (
          <figure key={f.src} className={'car-slide' + (k === i ? ' on' : '')} aria-roledescription="foto" aria-label={`${k + 1} de ${n}`} aria-hidden={k !== i}>
            <img src={f.src} alt={f.alt} width="1080" height="1500" loading={k === 0 ? 'eager' : 'lazy'} fetchpriority={k === 0 ? 'high' : undefined} decoding="async" />
          </figure>
        ))}
        <p className="car-txt" aria-live="polite">{fotos[i].txt}</p>
        <button type="button" className="car-flecha izq" onClick={() => ir(i - 1)} aria-label="Foto anterior"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <button type="button" className="car-flecha der" onClick={() => ir(i + 1)} aria-label="Foto siguiente"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </div>
      <div className="car-puntos">
        {fotos.map((f, k) => (
          <button key={f.src} type="button" className={k === i ? 'on' : ''} onClick={() => ir(k)} aria-label={`Ver foto ${k + 1}: ${f.txt}`} aria-current={k === i}>
            {k === i && !pausa && <i style={{ animationDuration: `${intervalo}ms` }} />}
          </button>
        ))}
      </div>
    </div>
  );
}
