import { useState, useEffect } from 'react';

// Plan del Coach: fila plegada con el resumen de una línea (primera línea del contexto; si no hay, la de las notas de cierre).
// Plegado por sesión, nada se guarda. Mismo contenido que la vista actual al desplegar.
const firstLine = (t) => (t || '').split('\n').map((l) => l.trim()).find(Boolean) || '';

export function CoachPlanRow({ sessionId, contextNotes, closingNotes }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [sessionId]);
  const ctx = (contextNotes || '').trim(); const closing = (closingNotes || '').trim();
  if (!ctx && !closing) return null;
  return (
    <section className="mt-3.5 rounded-2xl border-[1.5px] border-ic-line">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between text-left">
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold text-ic-text">Plan del Coach</span>
          <span className="block truncate text-[13px] text-ic-muted">{firstLine(ctx) || firstLine(closing)}</span>
        </span>
        <span aria-hidden="true" className="text-ic-muted text-xs ml-3">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="px-3.5 pb-3 text-[13px] leading-relaxed text-ic-text space-y-2">
          {ctx && (<div><div className="text-[11px] uppercase tracking-widest font-bold text-ic-muted mb-0.5">Contexto</div><p className="whitespace-pre-wrap">{ctx}</p></div>)}
          {closing && (<div><div className="text-[11px] uppercase tracking-widest font-bold text-ic-muted mb-0.5">Notas de cierre</div><p className="whitespace-pre-wrap">{closing}</p></div>)}
        </div>
      )}
    </section>
  );
}
