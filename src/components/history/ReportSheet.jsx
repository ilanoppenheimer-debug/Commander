import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { SheetFrame } from '../session-new/SheetFrame';
import { useAtras, atrasManda } from '../../utils/atras';
import { useConfirm } from '../ui/ConfirmDialog';

// Reporte de la sesión, diseño nuevo (zona 3; docs/design/zona3-cierre/PLAN.md). Solo presenta: el texto, copiar y compartir son los de
// SessionExportModal. Se abre desde la hoja «Guardada» y desde el Historial, encima de lo que haya (z-[210]).

// La parte visible de la pantalla. Con el teclado del teléfono abierto, `fixed` sigue midiendo la pantalla entera y el pie quedaría detrás.
function useVisibleArea() {
  const read = () => { const v = window.visualViewport; return v ? { top: v.offsetTop, height: v.height, bottom: 'auto' } : undefined; };
  const [area, setArea] = useState(read);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return undefined;
    const update = () => setArea(read());
    v.addEventListener('resize', update); v.addEventListener('scroll', update);
    return () => { v.removeEventListener('resize', update); v.removeEventListener('scroll', update); };
  }, []);
  return area;
}

// El Contexto (zona 5) reutiliza la hoja con `title`, `textLabel`, `tabs` y `error`; sin ellos es el reporte de siempre.
export function ReportSheet({ title = 'Reporte', textLabel = 'Reporte de la sesión', tabs = null, error = null, text, onText, edited, loading, copied, copyFailed, onCopy, canShare, sharing, onShare, onClose }) {
  const ref = useRef(null);
  const area = useVisibleArea();
  const close = useRef(onClose); close.current = onClose;

  // «Atrás»: como la ✕, pero si el texto está editado pregunta antes de perderlo.
  const confirm = useConfirm();
  useAtras(async () => {
    if (edited && !(await confirm({ title: '¿Descartar los cambios?', message: 'El texto editado se pierde.', confirmLabel: 'Descartar', danger: true, capa: 'z-[220]' }))) return;
    close.current();
  }, { capa: 210 });

  // Escape cierra solo el reporte: se atiende antes que la hoja o el modal de abajo (captura en window) y no les llega.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda()) { e.stopPropagation(); close.current(); } };
    window.addEventListener('keydown', onKey, true);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { window.removeEventListener('keydown', onKey, true); document.body.style.overflow = prev; };
  }, []);

  return (
    <SheetFrame
      label={title} dialogRef={ref} capa="z-[210]" alto="h-[calc(100%-2.5rem)]" estilo={area} testid="report-backdrop"
      // Los eventos de un portal suben por el árbol de React: sin frenarlos llegan a la tarjeta o al detalle que abrieron el reporte.
      onBackdrop={(e) => { e.stopPropagation(); if (!edited) onClose(); }} // editado: solo ✕ o Escape, para no perderlo de un toque
      onInside={(e) => e.stopPropagation()}
    >
      <div className="flex items-center shrink-0 min-h-[44px]">
        <h2 className="flex-1 font-cond font-extrabold text-[32px] leading-none uppercase">{title}</h2>
        <button type="button" aria-label="Cerrar" onClick={onClose} className="h-11 w-11 -mr-2 shrink-0 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      {tabs}
      {error ? (
        <div role="alert" className="mt-2 flex-1 min-h-0 flex items-center justify-center rounded-xl bg-ic-bg p-3 text-sm text-int-yellow">{error}</div>
      ) : loading ? (
        <div className="mt-2 flex-1 min-h-0 flex items-center justify-center rounded-xl bg-ic-bg text-sm text-ic-muted">Generando…</div>
      ) : (
        <textarea
          aria-label={textLabel} value={text} onChange={(e) => onText(e.target.value)}
          className="mt-2 flex-1 min-h-0 w-full resize-none rounded-xl bg-ic-bg p-3 font-mono text-[12px] leading-snug text-ic-text outline-none"
        />
      )}
      {copyFailed && <p role="alert" className="mt-2 shrink-0 text-[13.5px] text-int-yellow">No se pudo copiar. Selecciona el texto y cópialo a mano.</p>}
      <button type="button" onClick={onCopy} disabled={loading || !!error} className="mt-3 h-14 w-full shrink-0 flex items-center justify-center gap-2 rounded-[28px] bg-volt text-on-volt font-cond font-extrabold text-2xl tracking-[0.08em] disabled:opacity-40">
        {copied ? <><Check size={20} strokeWidth={3} />COPIADO</> : 'COPIAR'}
      </button>
      {canShare && (
        <button type="button" onClick={onShare} disabled={loading || sharing} className="mt-2.5 h-[46px] w-full shrink-0 rounded-[23px] border-[1.5px] border-ic-line text-sm font-semibold disabled:opacity-40">Compartir…</button>
      )}
    </SheetFrame>
  );
}
