import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Acciones, Plantillas } from './RoutinesNew';
import { useAtras, atrasManda } from '../../utils/atras';

// Menú INICIAR (zona 8, corte M): una tarjeta que sale del botón central, con las mismas piezas y el mismo comportamiento que la
// pestaña. La barra (z-40) queda encima: las pestañas a la vista y el botón, que pasa a ✕, la cierra. Se cierra al iniciar (App).
// Todo lo que se abre desde aquí (revisión, contexto, avisos, confirmaciones) tiene un z-index mayor y va por encima.
const BARRA = '53px + env(safe-area-inset-bottom, 0px)'; // alto de la barra: las pestañas (52) y su borde
const DURA = 320;
const conMovimiento = () => !!window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lo que tapa el teclado del celular desde abajo (0 sin teclado): la tarjeta se acomoda encima. */
function useTeclado(activo) {
  const [teclado, setTeclado] = useState({ tapa: 0, alto: 0 });
  useEffect(() => {
    const vv = window.visualViewport;
    if (!activo || !vv) return undefined;
    const medir = () => {
      const tapa = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      setTeclado(tapa > 80 && !(vv.scale > 1.01) ? { tapa, alto: Math.round(vv.height) } : { tapa: 0, alto: 0 });
    };
    medir();
    vv.addEventListener('resize', medir); vv.addEventListener('scroll', medir);
    return () => { vv.removeEventListener('resize', medir); vv.removeEventListener('scroll', medir); setTeclado({ tapa: 0, alto: 0 }); };
  }, [activo]);
  return teclado;
}

/** `inmediato`: se va sin animar (partió una sesión y la pantalla ya es otra). */
export function MenuIniciar({ abierto, inmediato = false, onClose, acciones, plantillas }) {
  const [montado, setMontado] = useState(abierto);
  if (abierto && !montado) setMontado(true);
  const saliendo = !abierto && montado && !inmediato && conMovimiento();
  const tarjeta = useRef(null);
  const estabaAbierto = useRef(false);
  const caja = useRef(null);
  const lista = !!acciones.ready;
  const teclado = useTeclado(abierto);

  useAtras(() => onClose(), { capa: 39, activo: abierto });

  // La rutina recién dejada lista va primero: que se vea aunque la tarjeta estuviera desplazada.
  useEffect(() => { if (lista && caja.current) caja.current.scrollTop = 0; }, [lista]);

  // Al salir el teclado la tarjeta se achica: que el nombre que se está escribiendo siga a la vista.
  useEffect(() => {
    const foco = document.activeElement;
    if (teclado.tapa && foco?.tagName === 'INPUT' && tarjeta.current?.contains(foco)) foco.scrollIntoView?.({ block: 'nearest' });
  }, [teclado]);

  useEffect(() => {
    if (abierto || !montado) return undefined;
    if (!saliendo) { setMontado(false); return undefined; }
    const fin = setTimeout(() => setMontado(false), DURA);
    return () => clearTimeout(fin);
  }, [abierto, montado, saliendo]);

  useEffect(() => {
    if (!abierto) return undefined;
    // Sin CloseWatcher: con ⋯ abierto o renombrando, Escape cierra eso y no el menú.
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda() && !plantillas.editingTemplateId) onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [abierto, onClose, plantillas.editingTemplateId]);

  // El foco entra a la tarjeta y, al cerrar, vuelve al botón (salvo que se haya ido a otra parte, como una pestaña).
  useEffect(() => {
    if (abierto) { estabaAbierto.current = true; tarjeta.current?.focus({ preventScroll: true }); return; }
    if (!estabaAbierto.current) return;
    estabaAbierto.current = false;
    const foco = document.activeElement;
    if (!foco || foco === document.body || tarjeta.current?.contains(foco)) document.querySelector('[data-testid="go-iniciar"]')?.focus({ preventScroll: true });
  }, [abierto]);

  if (!abierto && !saliendo) return null;
  const estilo = teclado.tapa
    ? { bottom: teclado.tapa + 8, maxHeight: teclado.alto - 16, paddingBottom: 12 }
    : { bottom: `calc(${BARRA})`, maxHeight: `calc(100dvh - ${BARRA} - 56px)`, paddingBottom: 62 }; // 62: lo que sobresale el botón y aire
  return createPortal(
    <>
      <div data-testid="menu-velo" aria-hidden="true" onClick={onClose} className={`fixed inset-0 z-[38] bg-black/60 ${saliendo ? 'ic-velo-cierra pointer-events-none' : 'ic-velo-abre'}`} />
      <div
        ref={tarjeta} tabIndex={-1} role="dialog" aria-label="Iniciar" aria-hidden={saliendo || undefined} data-testid="menu-iniciar"
        className={`fixed left-2.5 right-2.5 z-[39] mx-auto max-w-[460px] flex flex-col rounded-[28px] bg-ic-surface text-ic-text px-3 pt-3 outline-none ${saliendo ? 'ic-menu-cierra pointer-events-none' : 'ic-menu-abre'}`}
        style={estilo}
      >
        <div ref={caja} data-desplaza className="min-h-0 overflow-y-auto overscroll-contain [&>*:first-child]:mt-0">
          <Acciones {...acciones} enHoja />
          <Plantillas {...plantillas} />
        </div>
      </div>
    </>,
    document.body,
  );
}
