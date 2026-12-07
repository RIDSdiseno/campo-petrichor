import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Carro de compras del navegador (se guarda en este dispositivo, sin datos personales).
const KEY = 'cp_carro_v1';
const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

export function CartProvider({ children }) {
  const [items, setItems] = useState(leer); // [{ id, nombre, precio, img, qty }]
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* modo privado */ } }, [items]);

  const value = useMemo(() => ({
    items,
    count: items.reduce((a, x) => a + x.qty, 0),
    total: items.reduce((a, x) => a + x.qty * x.precio, 0),
    hasFisico: items.some((x) => x.tipo !== 'giftcard'),
    hasGift: items.some((x) => x.tipo === 'giftcard'),
    add: (p, qty = 1) => setItems((xs) => {
      const ya = xs.find((x) => x.id === p.id);
      return ya ? xs.map((x) => (x.id === p.id ? { ...x, qty: Math.min(50, x.qty + qty) } : x)) : [...xs, { id: p.id, slug: p.slug, tipo: p.tipo || 'fisico', nombre: p.nombre, precio: p.precio, img: p.img, qty }];
    }),
    setQty: (id, qty) => setItems((xs) => (qty <= 0 ? xs.filter((x) => x.id !== id) : xs.map((x) => (x.id === id ? { ...x, qty: Math.min(50, qty) } : x)))),
    sync: (productos) => setItems((xs) => xs.filter((x) => productos.some((p) => p.id === x.id)).map((x) => { const p = productos.find((y) => y.id === x.id); return { ...x, slug: p.slug, tipo: p.tipo || 'fisico', precio: p.precio, nombre: p.nombre, img: p.img }; })),
    clear: () => setItems([]),
  }), [items]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
