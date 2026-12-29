import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAtras, atrasManda } from '../../utils/atras';

// Hoja que sube desde abajo (diseño nuevo): fondo oscuro, asa, título en font-cond. Escape o tocar fuera la cierra.
// z-47: por debajo de los modales compartidos (SecondsNumPad 48-49, TagPicker 58-59, NoteModal…), que se abren encima.
// `capa`: para abrirla desde Ajustes, que es un modal (z-200).
export function Sheet({ title, onClose, children, label, capa = 'z-[47]', abajo = 0 }) {
  useAtras(() => onClose?.(), { capa: Number(capa.match(/\d+/)[0]) });
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda()) onClose?.(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className={`fixed inset-0 ${capa} bg-black/60 flex items-end justify-center`} onClick={onClose} style={abajo ? { paddingBottom: abajo } : undefined}>
      <div
        role="dialog" aria-label={label || title}
        className={`w-full max-w-[480px] ${abajo ? 'max-h-full' : 'max-h-[85vh]'} overflow-y-auto rounded-t-3xl bg-ic-surface text-ic-text px-5 pt-3`}
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ic-line" />
        {title && <h3 className="font-cond font-extrabold text-[28px] leading-none uppercase mb-2">{title}</h3>}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export const SheetRow = ({ icon, children, onClick, danger = false, value, disabled = false }) => (
  <button type="button" onClick={onClick} disabled={disabled} className={`w-full min-h-[52px] flex items-center gap-4 border-b border-ic-line text-left text-[17px] disabled:opacity-40 ${danger ? 'text-[#F87171]' : 'text-ic-text'}`}>
    {icon && <span className={danger ? '' : 'text-ic-muted'}>{icon}</span>}
    <span className="flex-1">{children}</span>
    {value && <span className="text-sm text-ic-muted">{value}</span>}
  </button>
);
