import { createPortal } from 'react-dom';

// Marco común de las hojas altas del diseño nuevo (cierre y reporte): fondo oscuro, hoja que sube y asa, en un portal al <body>.
// Encabezado y pie quedan fijos; el contenido decide qué parte se desplaza. `capa` es el z-index y `alto` la clase de altura.
export function SheetFrame({ label, dialogRef, capa = 'z-[200]', alto = 'max-h-[calc(100dvh-2.5rem)]', estilo, testid, onBackdrop, onInside, children }) {
  return createPortal(
    <div className={`fixed inset-0 ${capa} bg-black/70 flex items-end justify-center`} style={estilo} onClick={onBackdrop} data-testid={testid}>
      <div
        ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}
        className={`relative w-full max-w-[480px] ${alto} flex flex-col rounded-t-3xl bg-ic-surface text-ic-text px-[18px] pt-3 outline-none`}
        style={{ paddingBottom: 'calc(1.125rem + env(safe-area-inset-bottom, 0px))' }}
        onClick={onInside}
      >
        <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-ic-line" />
        {children}
      </div>
    </div>,
    document.body,
  );
}
