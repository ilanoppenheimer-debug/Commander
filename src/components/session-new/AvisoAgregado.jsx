import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const AVISO_MS = 8000;
const AIRE = 8;

// Aviso al agregar desde la sesión: abajo, por encima de la barra y de su botón central, sin bloquear nada. Se va solo a los 8 segundos.
// Para no tapar: deja al final de la columna un hueco de su alto (nada queda atrapado debajo) y, si hay un descanso corriendo y su fila
// quedó debajo, sube la lista lo justo. «Deshacer» sale arriba; la alerta y la hoja del descanso van encima (z-41 < 47).
// `onStart` null (hay un reloj corriendo): solo ORDENAR.
export function AvisoAgregado({ name, resting, onStart, onOrder, onClose }) {
  const box = useRef(null);
  const [height, setHeight] = useState(0);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { const id = setTimeout(() => close.current(), AVISO_MS); return () => clearTimeout(id); }, []);
  useEffect(() => { setHeight(box.current?.offsetHeight || 0); }, [onStart]);
  useEffect(() => {
    if (!resting || !height) return;
    const row = document.querySelector('[data-rest-bar]')?.closest('button');
    const scroller = row?.closest('main');
    if (!row || !scroller) return;
    const r = row.getBoundingClientRect(); const b = box.current.getBoundingClientRect();
    if (r.bottom > b.top - AIRE && r.top < b.bottom) scroller.scrollBy?.(0, r.bottom - b.top + AIRE);
  }, [resting, height]);
  return (
    <>
      <div aria-hidden="true" style={{ height: height ? height + AIRE : 0 }} />
      {/* Fuera de la columna: su animación deja un `transform` y «fixed» quedaría relativo a ella. */}
      {createPortal(<div ref={box} role="status" data-testid="aviso-agregado" className="fixed left-3 right-3 z-[41] mx-auto max-w-[456px] rounded-2xl bg-ic-line text-ic-text px-4 pt-3 pb-3 shadow-xl" style={{ bottom: 'calc(7.25rem + env(safe-area-inset-bottom, 0px))' }}>
        <p className="flex items-baseline gap-2 min-w-0">
          <span className="min-w-0 truncate font-cond font-extrabold text-xl uppercase">{name}</span>
          <span className="shrink-0 text-[13px] text-ic-muted">agregado al final</span>
        </p>
        <div className="mt-2 flex gap-2">
          {onStart && <button type="button" onClick={onStart} className="h-11 flex-[1.6] rounded-full bg-volt text-on-volt font-cond font-extrabold text-lg tracking-[0.06em] whitespace-nowrap">INICIAR AHORA</button>}
          <button type="button" onClick={onOrder} className="h-11 flex-1 rounded-full border-[1.5px] border-ic-faint text-ic-text font-cond font-extrabold text-lg tracking-[0.06em]">ORDENAR</button>
        </div>
      </div>, document.body)}
    </>
  );
}
