import Logo from './Logo.jsx';
import { clp } from '../lib/format.js';

// Diseño de la gift card: paisaje del logo, firma manuscrita y datos del regalo.
export default function GiftCardArte({ producto, valor, para, de, mensaje, codigo, compacta = false }) {
  return (
    <div className={'gc' + (compacta ? ' gc-compacta' : '')}>
      <svg className="gc-paisaje" viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="320" cy="58" r="34" fill="#FFE550" />
        <path d="M0 120 L60 84 L100 100 L160 52 L210 92 L250 74 L310 110 L360 86 L400 100 V160 H0 Z" fill="#F6A6A0" />
        <path d="M0 140 L80 112 L150 132 L230 104 L300 130 L400 116 V160 H0 Z" fill="#F27D76" />
        <path d="M0 150 Q200 136 400 150 V160 H0 Z" fill="#007F82" />
      </svg>
      <div className="gc-top">
        <Logo size={compacta ? 34 : 44} />
        <span className="gc-marca"><span>Campo</span><b>Petrichor</b></span>
      </div>
      <p className="gc-script">Gift card</p>
      <p className="gc-producto">{producto}</p>
      {!compacta && (
        <div className="gc-datos">
          {para && <p><span>Para</span>{para}</p>}
          {de && <p><span>De</span>{de}</p>}
          {mensaje && <p className="gc-msg">“{mensaje}”</p>}
        </div>
      )}
      <div className="gc-pie">
        <strong>{clp(valor)}</strong>
        {codigo && <code>{codigo}</code>}
      </div>
    </div>
  );
}
