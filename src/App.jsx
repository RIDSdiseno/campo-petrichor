import { Routes, Route } from 'react-router-dom';
import PublicLayout from './views/public/PublicLayout.jsx';
import Home from './views/public/Home.jsx';
import Privacy from './views/public/Privacy.jsx';
import Rights from './views/public/Rights.jsx';
import AdminApp from './views/admin/AdminApp.jsx';
import Tienda from './views/public/Tienda.jsx';
import Checkout from './views/public/Checkout.jsx';
import Confirmacion from './views/public/Confirmacion.jsx';
import GiftCardVer from './views/public/GiftCardVer.jsx';
import Suscripcion, { SuscripcionListo, SuscripcionGestion } from './views/public/Suscripcion.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminApp />} />
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="tienda" element={<Tienda />} />
        <Route path="tienda/pedido" element={<Checkout />} />
        <Route path="tienda/confirmacion" element={<Confirmacion />} />
        <Route path="suscripcion" element={<Suscripcion />} />
        <Route path="suscripcion/listo" element={<SuscripcionListo />} />
        <Route path="suscripcion/gestion" element={<SuscripcionGestion />} />
        <Route path="giftcard/:codigo" element={<GiftCardVer />} />
        <Route path="privacidad" element={<Privacy />} />
        <Route path="derechos" element={<Rights />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}
