import { Link } from 'react-router-dom';
import { SITE } from '../../config/site.js';

export default function Privacy() {
  return (
    <section className="section legal">
      <div className="wrap narrow">
        <p className="draft">Borrador para revisión legal · versión 2026-12-05</p>
        <h1>Política de privacidad</h1>
        <p>{SITE.nombre} ({SITE.ubicacion}) trata datos personales conforme a la Ley N° 19.628, modificada por la Ley N° 21.719. Según la Ley N° 21.855 (Diario Oficial, 23-11-2026), las nuevas obligaciones de la Ley 21.719 rigen desde el 15 de octubre de 2027; este sitio ya está preparado para ellas.</p>
        <h2>Qué datos tratamos y para qué</h2>
        <ul>
          <li><strong>Formulario de reservas y pedidos:</strong> nombre, teléfono, correo (opcional), interés, fecha, número de personas y mensaje. Finalidad: responder tu solicitud y coordinar la reserva o el pedido. Base: tu consentimiento.</li>
          <li><strong>Pedidos de la tienda:</strong> nombre, teléfono, correo (opcional), RUT (solo si pides factura), dirección y comuna de despacho. Finalidad: preparar, cobrar y despachar tu pedido y emitir el documento tributario. Base: la relación comercial que inicias al comprar. Se conservan por el plazo que exige la normativa tributaria.</li>
          <li><strong>Suscripciones:</strong> para despachar y cobrar automáticamente usamos tu nombre, teléfono, correo, dirección y el plan elegido. Tu tarjeta la inscribes en Transbank (Webpay Oneclick): nosotros solo recibimos el tipo de tarjeta, sus últimos 4 dígitos y un código para cobrar. Al cancelar eliminamos la inscripción en Transbank. Base: el contrato de suscripción y tu autorización expresa de cobro.</li>
          <li><strong>Cobranza:</strong> si tienes documentos pendientes de pago, usamos tu nombre, teléfono y correo para recordártelos y registramos las gestiones realizadas. Base: la relación comercial.</li>
          <li><strong>Pagos y banco:</strong> para registrar tus pagos podemos cruzar los movimientos de nuestra cuenta bancaria (monto, fecha y, si el banco lo informa, nombre y RUT de quien transfiere).</li>
          <li><strong>Carro de compras:</strong> se guarda solo en tu navegador, sin datos personales.</li>
          <li><strong>Novedades:</strong> solo si marcas la casilla opcional. Puedes retirar el consentimiento cuando quieras.</li>
          <li><strong>Registro técnico:</strong> guardamos una huella cifrada (hash) de la dirección IP para prevenir abuso, no la IP en sí.</li>
        </ul>
        <h2>Conservación</h2>
        <p>Las solicitudes se eliminan automáticamente a los 12 meses, salvo que exista una relación comercial que requiera conservarlas por obligación legal (por ejemplo, documentos tributarios).</p>
        <h2>Seguridad</h2>
        <p>Los datos se guardan cifrados (AES-256) y solo accede personal autorizado con usuario y clave. Cada acceso queda registrado.</p>
        <h2>Cookies</h2>
        <p>Usamos solo almacenamiento esencial. No usamos analítica ni publicidad.</p>
        <h2>Tus derechos</h2>
        <p>Puedes pedir acceso, rectificación, supresión, oposición, portabilidad o bloqueo de tus datos en <Link to="/derechos">esta página</Link>. Responderemos dentro de los plazos legales.</p>
        <h2>Contacto</h2>
        <p>Escríbenos por WhatsApp al {SITE.telefonoReservas} o por Instagram {SITE.instagramUser}.</p>
      </div>
    </section>
  );
}
