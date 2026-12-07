// Ilustración del paisaje con la paleta del logo: cielo menta, sol, cerros coral, tierra verde azulado y lluvia (petrichor).
export default function Landscape({ className = '' }) {
  const rain = Array.from({ length: 22 }, (_, i) => ({ x: 40 + i * 52 + (i % 3) * 9, y: 30 + (i % 5) * 38, d: (i % 4) * 0.7 }));
  return (
    <svg className={className} viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E3F2EE" />
          <stop offset="1" stopColor="#AFDDD3" />
        </linearGradient>
      </defs>
      <rect width="1200" height="720" fill="url(#sky)" />
      <circle className="ls-sun" cx="880" cy="170" r="92" fill="#FFE550" />
      <g className="ls-rain" stroke="#007F82" strokeOpacity=".22" strokeWidth="2" strokeLinecap="round">
        {rain.map((r, i) => <line key={i} x1={r.x} y1={r.y} x2={r.x - 10} y2={r.y + 26} style={{ animationDelay: `${r.d}s` }} />)}
      </g>
      <path d="M0 430 L140 330 L230 372 L380 220 L500 330 L590 290 L720 380 L860 300 L1000 360 L1200 300 V520 H0 Z" fill="#F6A6A0" />
      <path d="M0 470 L120 410 L260 440 L420 360 L560 430 L700 390 L860 450 L1010 400 L1200 450 V560 H0 Z" fill="#F27D76" />
      <path d="M0 540 Q600 470 1200 540 V720 H0 Z" fill="#007F82" />
      <g stroke="#0E9497" strokeWidth="3" fill="none" opacity=".7">
        <path d="M0 590 Q600 530 1200 590" /><path d="M0 635 Q600 580 1200 635" /><path d="M0 680 Q600 630 1200 680" />
      </g>
      <g transform="translate(600 540)">
        <path d="M0 150 Q-4 70 0 0" stroke="#81AA40" strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d="M-2 70 Q-60 80 -110 20 Q-40 -2 -2 70 Z" fill="#DFE56B" />
        <path d="M0 30 Q10 -50 80 -90 Q86 -6 0 30 Z" fill="#DFE56B" />
        <path d="M0 30 Q46 -24 80 -90 Q86 -6 0 30 Z" fill="#81AA40" />
      </g>
    </svg>
  );
}
