import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import GiftCardArte from '../../components/GiftCardArte.jsx';
import { SITE } from '../../config/site.js';

// Página pública de una gift card (se comparte con su enlace). Se puede imprimir o guardar como PDF.
export default function GiftCardVer() {
  const { codigo } = useParams();
  const [g, setG] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { document.title = 'Gift card · Campo Petrichor'; api(`/public/tienda/giftcard/${encodeURIComponent(codigo)}`).then(setG).catch((e) => setErr(e.message)); }, [codigo]);
  const wa = g ? `${SITE.whatsapp}?text=${encodeURIComponent(`Hola, quiero canjear mi gift card ${g.codigo} (${g.producto}).`)}` : SITE.whatsapp;
  return (
    <section className="section tienda gc-pagina">
      <div className="wrap narrow">
        {err && <><h1>Gift card</h1><p className="form-msg error">{err}</p></>}
        {g && (
          <>
            <p className="kicker no-print">Un regalo de campo</p>
            <GiftCardArte {...g} />
            {g.estado !== 'activa' && <p className="form-msg error">Esta gift card está {g.estado}.</p>}
            <div className="gc-como no-print">
              <h2>Cómo usarla</h2>
              <p>Escríbenos por WhatsApp al {SITE.telefonoReservas} con el código <code>{g.codigo}</code> para agendar tu experiencia o coordinar el despacho de tu canasta.</p>
              <div className="form-actions">
                <a className="btn btn-primary" href={wa} target="_blank" rel="noopener noreferrer">Canjear por WhatsApp</a>
                <button type="button" className="text-link" onClick={() => window.print()}>Imprimir o guardar PDF</button>
                <Link className="text-link" to="/">Conocer Campo Petrichor</Link>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
