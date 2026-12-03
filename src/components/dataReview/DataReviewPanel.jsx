import React, { useState } from 'react';
import { ClipboardCheck, ChevronDown, ChevronRight, Loader2, Copy, History, CheckCircle2 } from 'lucide-react';
import { reviewData } from '../../db/dataReview';
import { buildReviewReport } from '../../utils/dataReview/registry';
import { fmtDateTime } from '../../utils/dateFormat';

// Ajustes → Datos → "Revisar datos": solo LEE y muestra lo sospechoso, agrupado por detector con su conteo. No cambia nada
// (las acciones por hallazgo vienen en otro PR). Corre solo al tocar "Revisar ahora".
const PAGE = 50;
const GOES_TO_HISTORY = new Set(['session', 'exercise']);

export default function DataReviewPanel({ showNotify, onGoToHistory, detectors }) {
  const [phase, setPhase] = useState('idle'); // idle | running | done | error
  const [result, setResult] = useState(null);
  const [at, setAt] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState({});   // id de grupo → desplegado
  const [shown, setShown] = useState({}); // id de grupo → cuántos hallazgos se ven

  const run = async () => {
    setPhase('running'); setError(null);
    await new Promise((r) => setTimeout(r, 0)); // deja pintar el spinner antes de la pasada
    try {
      const r = await reviewData(detectors);
      setResult(r); setAt(new Date().toISOString()); setOpen({}); setShown({}); setPhase('done');
    } catch (e) {
      setError(String(e?.message || e)); setPhase('error');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildReviewReport(result, { when: fmtDateTime(at) }));
      showNotify?.('Reporte copiado', 'success');
    } catch {
      showNotify?.('No pude copiar el reporte', 'error');
    }
  };

  const busy = phase === 'running';
  return (
    <section>
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
        <ClipboardCheck size={14} /> Revisar datos
      </h3>
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-3">
        <p className="text-[11px] text-slate-400 leading-relaxed">Busca datos raros. Solo lee: no cambia nada.</p>
        <button
          onClick={run}
          disabled={busy}
          className="w-full py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ClipboardCheck size={14} />}
          {result ? 'Volver a revisar' : 'Revisar ahora'}
        </button>

        {phase === 'error' && <p className="text-[11px] text-red-400">No pude revisar los datos: {error}</p>}

        {result && (
          <>
            {result.groups.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-700/40 rounded-lg px-3 py-2">
                <CheckCircle2 size={14} /> No encontré nada que revisar.
              </div>
            ) : (
              <p className="text-xs text-slate-200 font-bold" data-testid="review-summary">
                {result.total} {result.total === 1 ? 'hallazgo' : 'hallazgos'} en {result.groups.length} {result.groups.length === 1 ? 'grupo' : 'grupos'}
                <span className="ml-2 font-normal text-[10px] text-slate-500">
                  {result.revisar > 0 ? `${result.revisar} por revisar` : ''}{result.revisar > 0 && result.aviso > 0 ? ' · ' : ''}{result.aviso > 0 ? `${result.aviso} avisos` : ''}
                </span>
              </p>
            )}

            <div className="space-y-2">
              {result.groups.map((g) => {
                const isOpen = !!open[g.id];
                const visible = g.findings.slice(0, shown[g.id] || PAGE);
                const hasRevisar = g.findings.some((f) => f.severity === 'revisar');
                const toHistory = g.findings.some((f) => GOES_TO_HISTORY.has(f.where.kind));
                return (
                  <div key={g.id} className="bg-slate-900 rounded-lg border border-slate-700/70" data-testid={`review-group-${g.id}`}>
                    <button
                      onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}
                      aria-expanded={isOpen}
                      className="w-full flex items-center gap-2 px-3 py-2.5 text-left"
                    >
                      {isOpen ? <ChevronDown size={14} className="text-slate-500 shrink-0" /> : <ChevronRight size={14} className="text-slate-500 shrink-0" />}
                      <span className="flex-1 text-xs font-bold text-slate-200">{g.title}</span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${g.error ? 'bg-red-900/40 text-red-300' : hasRevisar ? 'bg-amber-500/15 text-amber-300' : 'bg-slate-700 text-slate-300'}`}>
                        {g.error ? '!' : g.findings.length}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-3 pb-3 space-y-2">
                        {g.error && <p className="text-[11px] text-red-400">No pude revisar este grupo: {g.error}</p>}
                        {g.hint && <p className="text-[10px] text-slate-500">{g.hint}</p>}
                        {toHistory && onGoToHistory && (
                          <button onClick={() => onGoToHistory()} className="text-[11px] font-bold text-accent-400 hover:text-accent-300 flex items-center gap-1.5 transition">
                            <History size={12} /> Ir al Historial
                          </button>
                        )}
                        <ul className="space-y-1.5">
                          {visible.map((f) => (
                            <li key={f.id} className="text-[11px] leading-snug" data-testid="review-finding">
                              <div className="flex items-start gap-1.5">
                                <span className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${f.severity === 'revisar' ? 'bg-amber-400' : 'bg-slate-500'}`} aria-label={f.severity === 'revisar' ? 'Revisar' : 'Aviso'} />
                                <div className="min-w-0">
                                  <div className="text-slate-200">{f.what}</div>
                                  {f.why && <div className="text-[10px] text-slate-500">{f.why}</div>}
                                  <div className="text-[10px] text-slate-600 truncate">{f.where.label}</div>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                        {g.findings.length > visible.length && (
                          <button onClick={() => setShown((s) => ({ ...s, [g.id]: (s[g.id] || PAGE) + PAGE }))} className="text-[11px] text-slate-400 hover:text-white transition">
                            Ver más ({g.findings.length - visible.length})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-slate-600">Revisado el {fmtDateTime(at)}</span>
              <button onClick={copy} className="text-[11px] font-bold text-slate-300 hover:text-white flex items-center gap-1.5 transition">
                <Copy size={12} /> Copiar reporte
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
