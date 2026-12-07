import { useEffect, useState } from 'react';
import { FOTOS_CAMPO } from './FotosCampo.jsx';

// Fondo de la portada: las fotos del campo a pantalla completa, cambiando solas con un fundido, en bucle.
// En pantallas anchas usa recortes horizontales (/fotos/hero-*.webp); en celular, las fotos verticales.
const POS = { 'brocoli-huerto': '62% 50%', 'zanahorias-mano': '55% 50%' };

export default function HeroFondo({ fotos = FOTOS_CAMPO, intervalo = 6000 }) {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (pausa || reduce) return undefined;
    const t = setInterval(() => { if (!document.hidden) setI((x) => (x + 1) % fotos.length); }, intervalo);
    return () => clearInterval(t);
  }, [pausa, reduce, intervalo, fotos.length]);

  // Precarga la siguiente para que el fundido no muestre un hueco.
  useEffect(() => {
    const sig = fotos[(i + 1) % fotos.length];
    const im = new Image();
    im.src = window.matchMedia('(max-width: 760px)').matches ? sig.src : sig.src.replace('/fotos/', '/fotos/hero-');
  }, [i, fotos]);

  return (
    <>
      <div className="hero-fondo" aria-hidden="true">
        {fotos.map((f, k) => {
          const nombre = f.src.split('/').pop().replace('.webp', '');
          const cerca = k === i || k === (i + 1) % fotos.length || k === (i - 1 + fotos.length) % fotos.length;
          return (
            <picture key={f.src} className={'hf-slide' + (k === i ? ' on' : '')}>
              {cerca && <source media="(max-width: 760px)" srcSet={f.src} />}
              {cerca && <img src={`/fotos/hero-${nombre}.webp`} alt="" style={POS[nombre] ? { objectPosition: POS[nombre] } : undefined} decoding="async" fetchpriority={k === 0 ? 'high' : undefined} />}
            </picture>
          );
        })}
        <div className="hero-velo" />
      </div>
      {!reduce && (
        <button type="button" className="hf-pausa" onClick={() => setPausa(!pausa)} aria-pressed={pausa} aria-label={pausa ? 'Reanudar las fotos de fondo' : 'Pausar las fotos de fondo'}>
          {pausa
            ? <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor" /></svg>
            : <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" /></svg>}
        </button>
      )}
    </>
  );
}
