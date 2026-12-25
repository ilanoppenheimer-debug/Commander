import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { SheetFrame } from '../session-new/SheetFrame';
import { useAtras, atrasManda } from '../../utils/atras';

// Hoja de opciones sobre el detalle y el editor de una sesión (zona 6).
export const opcion = 'w-full min-h-[54px] text-left text-base font-semibold border-b border-ic-line last:border-0';

export function Hoja({ titulo, onClose, children }) {
  const ref = useRef(null);
  useAtras(onClose, { capa: 200 });
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda()) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <SheetFrame label={titulo} dialogRef={ref} onBackdrop={onClose} onInside={(e) => e.stopPropagation()}>
      <div className="flex shrink-0 items-center gap-3 pb-2 border-b border-ic-line">
        <h2 className="flex-1 min-w-0 truncate font-cond font-extrabold text-[30px] leading-tight uppercase">{titulo}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <div className="min-h-0 overflow-y-auto">{children}</div>
    </SheetFrame>
  );
}
