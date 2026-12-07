import Logo from './Logo.jsx';

// Marca como en sus piezas de Instagram: logo circular + "CAMPO / PETRICHOR" en sans geométrica.
export default function Wordmark({ size = 44, light = false }) {
  return (
    <span className={'wordmark' + (light ? ' wordmark-light' : '')}>
      <Logo size={size} />
      <span className="wordmark-text"><span>Campo</span><b>Petrichor</b></span>
    </span>
  );
}
