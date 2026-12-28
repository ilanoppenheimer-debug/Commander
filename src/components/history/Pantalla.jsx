import { useEffect, useRef } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useAtras, atrasManda } from '../../utils/atras';

// Pantalla completa con «volver», para lo que se abre encima del detalle o de Progreso (zona 7, P3). Escape cierra solo la de
// más arriba: si hay otra pantalla, un detalle o una hoja encima, no hace nada.
export function Pantalla({ label, accion = null, pie = null, titulo = null, bajoBarra = false, capa = 'z-[80]', testid, onClose, children }) {
  const raiz = useRef(null);
  useAtras(onClose, { capa: Number(capa.match(/\d+/)[0]) });
  useEffect(() => { raiz.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || atrasManda()) return;
      const abiertas = document.querySelectorAll('[role="dialog"]');
      if (abiertas[abiertas.length - 1] === raiz.current) { e.stopImmediatePropagation(); onClose(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div ref={raiz} tabIndex={-1} role="dialog" aria-label={label} data-testid={testid} className={`fixed inset-0 ${capa} flex flex-col bg-ic-bg text-ic-text outline-none`} style={bajoBarra ? { bottom: 'calc(53px + env(safe-area-inset-bottom, 0px))' } : undefined}>
      <div className="mx-auto w-full max-w-[480px] flex-1 min-h-0 flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: bajoBarra ? 0 : 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="flex shrink-0 items-center justify-between px-[18px] pt-1">
          <button type="button" onClick={onClose} aria-label="Volver" className="h-11 w-11 -ml-3 shrink-0 flex items-center justify-center"><ChevronLeft size={26} /></button>
          {titulo && <h1 className="mr-auto min-w-0 truncate font-cond font-extrabold text-[32px] leading-none uppercase">{titulo}</h1>}
          {accion}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-[18px]">{children}</div>
        {pie}
      </div>
    </div>
  );
}
