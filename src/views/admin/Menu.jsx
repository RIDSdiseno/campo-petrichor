import { Link } from 'react-router-dom';
import { useApp, Icon } from './AdminApp.jsx';
import { ROLES } from '../../lib/format.js';

export default function Menu({ links }) {
  const { user, salir } = useApp();
  return (
    <div className="page narrow-page">
      <header className="page-head"><div><p className="eyebrow">{ROLES[user.role]}</p><h1>{user.name}</h1></div></header>
      <nav className="menu-list">
        {links.map(([to, l, d]) => <Link key={to} to={to}><Icon d={d} />{l}<span>›</span></Link>)}
        <Link to="/">Ver sitio web<span>›</span></Link>
      </nav>
      <button className="btn btn-ghost btn-block" onClick={salir}>Cerrar sesión</button>
    </div>
  );
}
