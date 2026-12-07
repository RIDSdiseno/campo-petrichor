import { useEffect, useRef, useState } from 'react';
import HeroFondo from '../../components/HeroFondo.jsx';
import GiftCardArte from '../../components/GiftCardArte.jsx';
import { IconoIG } from './PublicLayout.jsx';
import { Link } from 'react-router-dom';
import { SITE } from '../../config/site.js';
import { OFERTA, PRINCIPIOS, INTERESES, GALERIA, VALORES_EXPERIENCIA } from '../../data/content.js';
import { api } from '../../lib/api.js';
import { Field } from '../../components/ui.jsx';

function ReservaForm() {
  const vacio = { nombre: '', telefono: '', correo: '', interes: 'cosecha-y-vino', personas: '', fecha: '', mensaje: '', consentimiento: false, marketing: false, web: '' };
  const [f, setF] = useState(vacio);
  const [estado, setEstado] = useState({ tipo: '', msg: '' });
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  useEffect(() => {
    const h = (e) => setF((x) => ({ ...x, interes: e.detail }));
    window.addEventListener('cp-interes', h);
    return () => window.removeEventListener('cp-interes', h);
  }, []);

  async function enviar(e) {
    e.preventDefault();
    if (!f.consentimiento) return setEstado({ tipo: 'error', msg: 'Para enviar, acepta la política de privacidad' });
    setEnviando(true);
    setEstado({ tipo: '', msg: '' });
    try {
      await api('/public/contact', { method: 'POST', body: { ...f, personas: f.personas ? Number(f.personas) : 0 } });
      setF(vacio);
      setEstado({ tipo: 'ok', msg: 'Recibimos tu solicitud. Te escribimos pronto para confirmar.' });
    } catch (err) {
      setEstado({ tipo: 'error', msg: err.message });
    } finally { setEnviando(false); }
  }

  return (
    <form className="form-grid" onSubmit={enviar} noValidate>
      <Field label="Nombre"><input value={f.nombre} onChange={set('nombre')} required autoComplete="name" maxLength={80} /></Field>
      <Field label="Teléfono"><input value={f.telefono} onChange={set('telefono')} required inputMode="tel" autoComplete="tel" placeholder="+56 9" maxLength={20} /></Field>
      <Field label="Correo (opcional)"><input type="email" value={f.correo} onChange={set('correo')} autoComplete="email" maxLength={120} /></Field>
      <Field label="Me interesa">
        <select value={f.interes} onChange={set('interes')}>{INTERESES.map((i) => <option key={i.v} value={i.v}>{i.l}</option>)}</select>
      </Field>
      <Field label="Personas (opcional)"><input type="number" min="1" max="200" value={f.personas} onChange={set('personas')} inputMode="numeric" /></Field>
      <Field label="Fecha preferida (opcional)"><input type="date" value={f.fecha} onChange={set('fecha')} /></Field>
      <Field label="Mensaje (opcional)" full><textarea rows="3" value={f.mensaje} onChange={set('mensaje')} maxLength={1000} /></Field>
      <input className="hp" tabIndex="-1" autoComplete="off" value={f.web} onChange={set('web')} aria-hidden="true" />
      <label className="check field-full">
        <input type="checkbox" checked={f.consentimiento} onChange={set('consentimiento')} />
        <span>Acepto que Campo Petrichor use mis datos solo para responder esta solicitud, según la <Link to="/privacidad">política de privacidad</Link></span>
      </label>
      <label className="check field-full">
        <input type="checkbox" checked={f.marketing} onChange={set('marketing')} />
        <span>Quiero recibir novedades de temporada (opcional)</span>
      </label>
      <div className="field-full form-actions">
        <button className="btn btn-primary btn-lg" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button>
        <a className="text-link" href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">o escríbenos por WhatsApp</a>
      </div>
      {estado.msg && <p className={'form-msg ' + estado.tipo} role="status">{estado.msg}</p>}
    </form>
  );
}

// Aparición suave al hacer scroll y un leve paralaje en el paisaje de la portada.
function useMovimiento(heroRef) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const els = document.querySelectorAll('.rv');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return undefined; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((e) => io.observe(e));
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { if (heroRef.current) heroRef.current.style.setProperty('--sy', String(Math.min(window.scrollY, 900))); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [heroRef]);
}

export default function Home() {
  const heroRef = useRef(null);
  useMovimiento(heroRef);
  const elegir = (interes) => {
    window.dispatchEvent(new CustomEvent('cp-interes', { detail: interes }));
    document.querySelector('#reservar')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section className="hero hero-con-fotos" ref={heroRef}>
        <HeroFondo />
        <div className="hero-inner">
          <div className="hero-text">
            <p className="kicker">Huerto y viña en {SITE.ubicacion}</p>
            <h1>Hortalizas que te dan vida</h1>
            <p className="hero-sub">{SITE.principios} Cultivamos, cosechamos y llevamos a tu casa frutas, verduras y vino.</p>
            <div className="hero-cta">
              <button className="btn btn-primary btn-lg" onClick={() => elegir('cosecha-y-vino')}>Reservar Cosecha y Vino</button>
              <Link className="btn btn-ghost btn-lg" to="/suscripcion#suscribirme">Quiero suscribirme</Link>
              <Link className="text-link" to="/tienda">Canastas y vino con despacho</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section nosotros" id="nosotros">
        <div className="wrap split rv">
          <div>
            <p className="kicker">Nosotros</p>
            <h2>Petrichor es el olor de la tierra cuando llega la lluvia</h2>
          </div>
          <div>
            <p className="lead">Somos un huerto orgánico, regenerativo y biointensivo, y una viña boutique de Cabernet Sauvignon con parras de más de 30 años, en el Fundo Valle Hermoso de Paine.</p>
            <p className="lead">Lo más importante para nosotros es trabajar con alegría y cuidar un suelo vivo.</p>
          </div>
        </div>
        <ul className="wrap principios">
          {PRINCIPIOS.map((p) => (
            <li key={p.t} className="rv"><h3>{p.t}</h3><p>{p.d}</p></li>
          ))}
        </ul>
      </section>

      <section className="section oferta" id="campo">
        <div className="wrap">
          <div className="section-head rv">
            <p className="kicker">Lo que hacemos</p>
            <h2>Del huerto y la viña a tu mesa</h2>
          </div>
          <div className="ofertas">
            {OFERTA.map((o) => (
              <article key={o.id} className="oferta-item rv">
                <img src={o.img} alt={o.titulo} loading="lazy" width="800" height="1000" />
                <div className="oferta-body">
                  <h3>{o.titulo}</h3>
                  <p>{o.texto}</p>
                  <p className="precio">{o.detalle}</p>
                  {o.tienda
                    ? <Link className="btn btn-primary btn-sm self-start" to="/tienda">Comprar con despacho</Link>
                    : <button className="text-link" onClick={() => elegir(o.interes)}>Consultar</button>}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="quote">
        <img className="quote-bg" src="/fotos/invernadero-ancho.webp" alt="" loading="lazy" />
        <div className="wrap narrow rv">
          <p>Si prefieres orgánico, si prefieres local, si prefieres bienestar</p>
          <p className="script">este es tu campo</p>
        </div>
      </section>

      <section className="section sus-home">
        <div className="wrap sus-home-grid rv">
          <img src="/fotos/canasta.webp" alt="Canasta de la semana" width="560" height="700" loading="lazy" />
          <div>
            <p className="kicker">Suscripción</p>
            <h2>Tu canasta cada semana, sin tener que pedirla</h2>
            <p className="lead">Semanal, cada 2 semanas o mensual, con cobro automático a tu tarjeta por Transbank. Sin compromiso de temporada: pausas, saltas o cancelas en línea cuando quieras.</p>
            <div className="hero-cta"><Link className="btn btn-primary btn-lg" to="/suscripcion#suscribirme">Quiero suscribirme</Link><Link className="text-link" to="/suscripcion">Cómo funciona</Link></div>
          </div>
        </div>
      </section>

      <section className="section regalo">
        <div className="wrap regalo-grid">
          <div className="regalo-arte rv"><GiftCardArte producto="Cosecha y Vino · 2 adultos" valor={20000} para="Alguien especial" mensaje="Una mañana de campo para compartir" /></div>
          <div className="rv">
            <p className="kicker">Gift cards</p>
            <h2>Regala un día de campo</h2>
            <p className="lead">La experiencia Cosecha y Vino o una canasta de la semana, en una gift card digital que enviamos por WhatsApp o correo con su código para canjear.</p>
            <div className="hero-cta"><Link className="btn btn-primary" to="/tienda#giftcards">Ver gift cards</Link></div>
          </div>
        </div>
      </section>

      <section className="section galeria">
        <div className="wrap">
          <div className="section-head rv">
            <p className="kicker">Vida de campo</p>
            <h2>Trabajamos con alegría</h2>
          </div>
          <div className="gal-grid">
            {GALERIA.map((g, i) => <figure key={g.src} className="rv" style={{ transitionDelay: `${(i % 3) * 90}ms` }}><img src={g.src} alt={g.alt} loading="lazy" width="800" height="1000" /></figure>)}
          </div>
          <p className="gal-more"><a className="text-link" href={SITE.instagram} target="_blank" rel="noopener noreferrer">Más fotos en {SITE.instagramUser}</a></p>
        </div>
      </section>

      <section className="section visit" id="visitanos">
        <div className="wrap visit-grid">
          <div>
            <h2 className="script-title">Cosecha y Vino</h2>
            <p className="lead">Conoce el huerto, cosecha con tus manos y disfruta una cata de nuestros vinos 2024 y 2025 guiada por sommelier. Tú vive la experiencia, que no te la cuenten.</p>
            <dl className="datos">
              <div><dt>Dónde</dt><dd>{SITE.ubicacion}, {SITE.region}</dd></div>
              <div><dt>Horario</dt><dd>{SITE.horarioExperiencia}</dd></div>
              <div><dt>Valores</dt><dd>{VALORES_EXPERIENCIA.map(([a, b]) => <span key={a} className="valor"><span>{a}</span><b>{b}</b></span>)}</dd></div>
              <div><dt>Reservas</dt><dd><a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">{SITE.telefonoReservas}</a> · cupos limitados</dd></div>
            </dl>
            <div className="hero-cta">
              <button className="btn btn-primary" onClick={() => elegir('cosecha-y-vino')}>Reservar</button>
              <a className="text-link" href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer">Cómo llegar</a>
            </div>
          </div>
          <figure className="visit-photo rv"><img src="/fotos/huerto-musica.webp" alt="Recorrido por el huerto de Campo Petrichor" loading="lazy" width="900" height="1200" /></figure>
        </div>
      </section>

      <section className="section siguenos">
        <div className="wrap siguenos-grid">
          <div className="rv">
            <p className="kicker">Instagram</p>
            <h2>Síguenos en Instagram</h2>
            <p className="lead">Lo que se cosecha cada semana, las fechas de Cosecha y Vino y la vida en el campo, contado por nosotros.</p>
            <a className="btn btn-primary btn-ig" href={SITE.instagram} target="_blank" rel="noopener noreferrer"><IconoIG size={18} /> Seguir a {SITE.instagramUser}</a>
          </div>
          <a className="ig-mosaico rv" href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label={`Ver fotos en Instagram ${SITE.instagramUser}`}>
            {['h-grupo-cordillera', 'h-canasta', 'h-huerto', 'h-invernadero'].map((f) => <img key={f} src={`/fotos/${f}.webp`} alt="" loading="lazy" width="540" height="750" />)}
          </a>
        </div>
      </section>

      <section className="section reservar" id="reservar">
        <div className="wrap narrow">
          <div className="section-head rv">
            <p className="kicker">Reservas y pedidos</p>
            <h2>Cuéntanos qué te gustaría</h2>
            <p className="muted">Te respondemos para confirmar disponibilidad, valor y fecha</p>
          </div>
          <ReservaForm />
        </div>
      </section>
    </>
  );
}
