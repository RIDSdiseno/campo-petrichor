// Ilustraciones animadas con la paleta y el estilo plano del logo: sol, nubes y una franja de flores que se mecen.
const C = { amarillo: '#FFE550', coral: '#F27D76', coralClaro: '#F6A6A0', blanco: '#FFFDF6', tallo: '#81AA40', hoja: '#9CBF4E', lima: '#DFE56B' };

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function Flor({ x, alto, tipo, escala, delay, dur }) {
  const top = -alto;
  let cabeza;
  if (tipo === 'margarita' || tipo === 'coral') {
    const pet = tipo === 'margarita' ? C.blanco : C.coral;
    cabeza = (
      <g transform={`translate(0 ${top})`}>
        {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy="-7" rx="3.6" ry="7" fill={pet} transform={`rotate(${a})`} />)}
        <circle r="4.2" fill={tipo === 'margarita' ? C.amarillo : '#FFD34D'} />
      </g>
    );
  } else if (tipo === 'mostaza') {
    cabeza = (
      <g transform={`translate(0 ${top})`} fill={C.amarillo}>
        <circle cx="0" cy="-4" r="3.4" /><circle cx="-5" cy="1" r="3" /><circle cx="5" cy="1" r="3" />
        <circle cx="-2.5" cy="-9" r="2.6" /><circle cx="3.5" cy="-8" r="2.6" /><circle cx="0" cy="4" r="2.6" />
      </g>
    );
  } else {
    cabeza = (
      <g transform={`translate(0 ${top})`}>
        <path d="M-7 -2 Q-8 -14 -3 -16 L0 -10 L3 -16 Q8 -14 7 -2 Q0 4 -7 -2 Z" fill={C.coral} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} 0) scale(${escala})`}>
      <g className="flor" style={{ animationDelay: `${delay}s`, animationDuration: `${dur}s` }}>
        <path d={`M0 0 Q${alto * 0.08} ${top / 2} 0 ${top}`} stroke={C.tallo} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <ellipse cx="-6" cy={top * 0.35} rx="7" ry="2.8" fill={C.hoja} transform={`rotate(-28 -6 ${top * 0.35})`} />
        {alto > 50 && <ellipse cx="6" cy={top * 0.6} rx="6" ry="2.4" fill={C.hoja} transform={`rotate(24 6 ${top * 0.6})`} />}
        {cabeza}
      </g>
    </g>
  );
}

// Franja de flores. `suelo` es el color de la sección siguiente, para que las flores "nazcan" de ella.
export function Flores({ suelo = '#FCF8F0', semilla = 7, densidad = 46, className = '' }) {
  const r = rnd(semilla);
  const tipos = ['margarita', 'mostaza', 'coral', 'mostaza', 'tulipa', 'margarita', 'mostaza'];
  const flores = Array.from({ length: densidad }, (_, i) => ({
    x: (i + 0.2 + r() * 0.6) * (1440 / densidad),
    alto: 34 + r() * 62,
    tipo: tipos[Math.floor(r() * tipos.length)],
    escala: 0.8 + r() * 0.45,
    delay: -r() * 6,
    dur: 4 + r() * 3,
  })).sort((a, b) => a.escala - b.escala);
  return (
    <div className={'flores ' + className} aria-hidden="true">
      <svg viewBox="0 0 1440 150" preserveAspectRatio="xMidYMax slice">
        <g transform="translate(0 132)">
          {flores.map((f, i) => <Flor key={i} {...f} />)}
        </g>
        <path d="M0 128 Q360 112 720 124 T1440 120 V150 H0 Z" fill={suelo} />
      </svg>
    </div>
  );
}

export function Sol({ className = '' }) {
  return (
    <svg className={'sol ' + className} viewBox="0 0 200 200" aria-hidden="true">
      <g className="sol-rayos" stroke={C.amarillo} strokeWidth="4" strokeLinecap="round" opacity=".55">
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1="100" y1="12" x2="100" y2="30" transform={`rotate(${i * 30} 100 100)`} />)}
      </g>
      <circle cx="100" cy="100" r="56" fill={C.amarillo} />
    </svg>
  );
}

export function Nube({ className = '', ancho = 180 }) {
  return (
    <svg className={'nube ' + className} width={ancho} viewBox="0 0 180 60" aria-hidden="true">
      <path d="M20 52 Q2 52 6 38 Q10 26 26 30 Q30 10 54 14 Q66 0 88 10 Q110 2 120 22 Q146 16 152 34 Q176 34 172 48 Q170 54 158 54 Z" fill="#FFFFFF" opacity=".9" />
    </svg>
  );
}

// Cordillera en capas: al fondo los Andes con nieve, adelante los cerros coral del logo.
export function Montanas({ className = '' }) {
  return (
    <div className={'montanas ' + className} aria-hidden="true">
      <svg className="capa capa-1" viewBox="0 0 1440 320" preserveAspectRatio="none">
        <path d="M0 210 L120 150 L210 176 L330 92 L430 150 L520 118 L640 168 L760 70 L880 142 L980 104 L1100 150 L1220 84 L1340 136 L1440 112 V320 H0 Z" fill="#CFE3DD" />
        <path d="M330 92 L300 110 L318 112 L332 104 L346 114 L362 110 Z M760 70 L726 92 L746 94 L762 84 L778 96 L796 92 Z M1220 84 L1192 102 L1210 104 L1222 96 L1236 106 L1250 102 Z" fill="#FFFFFF" />
      </svg>
      <svg className="capa capa-2" viewBox="0 0 1440 320" preserveAspectRatio="none">
        <path d="M0 250 L150 196 L260 222 L400 160 L520 214 L660 178 L820 228 L980 170 L1120 212 L1280 176 L1440 210 V320 H0 Z" fill="#F6A6A0" />
      </svg>
      <svg className="capa capa-3" viewBox="0 0 1440 320" preserveAspectRatio="none">
        <path d="M0 284 L180 240 L330 266 L500 222 L640 262 L820 236 L1000 272 L1180 234 L1320 258 L1440 244 V320 H0 Z" fill="#F27D76" />
      </svg>
    </div>
  );
}
