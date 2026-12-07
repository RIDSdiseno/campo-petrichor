// Logo de Campo Petrichor (versión vectorial basada en el de Instagram).
export default function Logo({ size = 48, title = 'Campo Petrichor' }) {
  const id = 'lg' + size;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={title}>
      <defs><clipPath id={id}><circle cx="100" cy="100" r="92" /></clipPath></defs>
      <circle cx="100" cy="100" r="99" fill="#fff" />
      <g clipPath={`url(#${id})`}>
        <rect width="200" height="200" fill="#AFDDD3" />
        <ellipse cx="52" cy="40" rx="44" ry="15" fill="#D5ECE6" />
        <circle cx="126" cy="20" r="30" fill="#FFE550" />
        <polygon points="0,118 30,96 52,104 82,58 104,82 122,70 150,96 176,88 200,102 200,140 0,140" fill="#F27D76" />
        <path d="M0 128 Q100 112 200 128 V200 H0 Z" fill="#007F82" />
        <path d="M100 176 Q97 142 100 112" stroke="#81AA40" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M98 134 Q70 138 48 110 Q80 100 98 134 Z" fill="#DFE56B" />
        <path d="M100 116 Q104 82 134 64 Q136 100 100 116 Z" fill="#DFE56B" />
        <path d="M100 116 Q120 94 134 64 Q136 100 100 116 Z" fill="#81AA40" />
      </g>
    </svg>
  );
}
