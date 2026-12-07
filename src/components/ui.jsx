import { useEffect } from 'react';

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    document.body.classList.add('no-scroll');
    return () => { document.removeEventListener('keydown', k); document.body.classList.remove('no-scroll'); };
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' modal-wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function Confirm({ text, onYes, onNo, danger = true, yes = 'Confirmar' }) {
  return (
    <Modal title="Confirmar" onClose={onNo} footer={<>
      <button className="btn btn-ghost" onClick={onNo}>Cancelar</button>
      <button className={'btn ' + (danger ? 'btn-danger' : 'btn-primary')} onClick={onYes}>{yes}</button>
    </>}>
      <p>{text}</p>
    </Modal>
  );
}

// Tabla que en celular se muestra como tarjetas (usa data-label).
export function Table({ columns, rows, empty = 'Sin registros.', rowKey = (r) => r.id, foot }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr>{columns.map((c) => <th key={c.key} className={c.className}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)}>
              {columns.map((c) => <td key={c.key} className={c.className} data-label={c.label}><div className="cell">{c.render ? c.render(r) : r[c.key]}</div></td>)}
            </tr>
          ))}
        </tbody>
        {foot && <tfoot>{foot}</tfoot>}
      </table>
    </div>
  );
}

export const Field = ({ label, hint, error, children, full }) => (
  <label className={'field' + (full ? ' field-full' : '')}>
    <span className="field-label">{label}</span>
    {children}
    {hint && !error && <span className="field-hint">{hint}</span>}
    {error && <span className="field-error">{error}</span>}
  </label>
);
