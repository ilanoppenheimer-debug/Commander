import React, { useState, useEffect } from 'react';
import { ClipboardCheck, ChevronDown, ChevronRight, Loader2, Copy, History, CheckCircle2, Undo2 } from 'lucide-react';
import { reviewWithActions, runAction, undoChange, getRecentChanges, dismissFinding, restoreDismissed } from '../../db/dataReviewActions';
import { useConfirm } from '../ui/ConfirmDialog';
import { buildReviewReport } from '../../utils/dataReview/registry';
import { fmtDateTime } from '../../utils/dateFormat';
import { plural } from '../../utils/plural';
import { useAtras } from '../../utils/atras';

// Ajustes → Datos → "Revisar datos": muestra lo sospechoso, agrupado por detector con su conteo. Revisar solo LEE. Un hallazgo
// puede traer una acción (con confirmación, backup previo y Deshacer en "Cambios recientes") y siempre se puede descartar.
// Las escrituras viven en db/dataReviewActions.js (este archivo no escribe). Corre solo al tocar "Revisar ahora".
const PAGE = 50;
const GOES_TO_HISTORY = new Set(['session', 'exercise']);
const FAIL = {
  gone: 'Ya no aplica. Vuelve a revisar.', 'backup-failed': 'No se pudo respaldar: no se cambió nada.', 'write-failed': 'No se pudo aplicar: no se cambió nada.',
  'download-failed': 'No se pudo descargar el respaldo: no se cambió nada.', 'active-session': 'Hay una sesión en curso: termínala primero.',
  'backup-not-downloaded': 'No se pudo descargar el respaldo: no se cambió nada.', 'verification-failed': 'Falló la verificación: no se cambió nada.',
};

export default function DataReviewPanel({ showNotify, onGoToHistory, detectors }) {
  const confirm = useConfirm();
  const [dismissed, setDismissed] = useState([]);
  const [recent, setRecent] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | running | done | error
  const [result, setResult] = useState(null);
  const [at, setAt] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState({});   // id de grupo → desplegado
  const [shown, setShown] = useState({}); // id de grupo → cuántos hallazgos se ven

  useAtras(() => {}, { capa: 200, activo: !!busyId }); // aplicando o deshaciendo: «atrás» no cierra Ajustes

  const loadRecent = async () => { try { setRecent(await getRecentChanges()); } catch { setRecent([]); } };
  useEffect(() => { loadRecent(); }, []);

  const run = async ({ keep = false } = {}) => {
    setPhase('running'); setError(null);
    await new Promise((r) => setTimeout(r, 0)); // deja pintar el spinner antes de la pasada
    try {
      const { result: r, dismissed: d } = await reviewWithActions(detectors);
      setResult(r); setDismissed(d); setAt(new Date().toISOString()); if (!keep) { setOpen({}); setShown({}); } setPhase('done');
    } catch (e) {
      setError(String(e?.message || e)); setPhase('error');
    }
  };

  const act = async (f) => {
    const c = f.action.confirm;
    if (!(await confirm(c))) return;
    setBusyId(f.id);
    const r = await runAction(f);
    setBusyId(null);
    if (r.ok) showNotify?.(r.undoable === false ? 'Listo.' : 'Listo. Puedes deshacerlo abajo.', 'success');
    else showNotify?.(FAIL[r.reason] || 'No se pudo aplicar.', 'error');
    await run({ keep: true }); await loadRecent();
  };
  const dismiss = async (f) => { setBusyId(f.id); await dismissFinding(f); setBusyId(null); await run({ keep: true }); };
  const recover = async (id) => { await restoreDismissed(id); await run({ keep: true }); };
  const undo = async (id) => {
    setBusyId(id);
    const r = await undoChange(id);
    setBusyId(null);
    if (r.ok) showNotify?.(r.skipped ? `Deshecho. ${r.skipped} no se tocaron: cambiaron después.` : 'Deshecho.', 'success');
    else showNotify?.('No se pudo deshacer.', 'error');
    await loadRecent(); if (result) await run({ keep: true });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildReviewReport(result, { when: fmtDateTime(at) }));
      showNotify?.('Reporte copiado', 'success');
    } catch {
      showNotify?.('No se pudo copiar el reporte', 'error');
    }
  };

  const busy = phase === 'running';
  return (
    <section>
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
        <ClipboardCheck size={14} /> Revisar datos
      </h3>
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-3">
        <p className="text-[11px] text-slate-400 leading-relaxed">Busca datos raros. Nada cambia sin tu OK.</p>
        <button
          onClick={() => run()}
          disabled={busy}
          className="w-full py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ClipboardCheck size={14} />}
          {result ? 'Volver a revisar' : 'Revisar ahora'}
        </button>

        {recent.length > 0 && (
          <div data-testid="review-recent" className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Cambios recientes</div>
            <ul className="space-y-1.5">
              {recent.map((c) => (
                <li key={c.id} className="text-[11px] flex items-start gap-2">
                  <span className="flex-1 text-slate-300">{c.label}<span className="block text-[10px] text-slate-600">{fmtDateTime(c.at)}</span></span>
                  <button onClick={() => undo(c.id)} disabled={!!busyId} className="text-slate-300 hover:text-white font-bold shrink-0 flex items-center gap-1 disabled:opacity-50 transition">
                    {busyId === c.id ? <Loader2 size={11} className="animate-spin" /> : <Undo2 size={11} />} Deshacer
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {phase === 'error' && <p className="text-[11px] text-red-400">No se pudo revisar: {error}</p>}

        {result && (
          <>
            {result.groups.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-700/40 rounded-lg px-3 py-2">
                <CheckCircle2 size={14} /> No hay nada que revisar.
              </div>
            ) : (
              <p className="text-xs text-slate-200 font-bold" data-testid="review-summary">
                {result.total} {result.total === 1 ? 'hallazgo' : 'hallazgos'} en {result.groups.length} {result.groups.length === 1 ? 'grupo' : 'grupos'}
                <span className="ml-2 font-normal text-[10px] text-slate-500">
                  {result.revisar > 0 ? `${result.revisar} por revisar` : ''}{result.revisar > 0 && result.aviso > 0 ? ' · ' : ''}{result.aviso > 0 ? plural(result.aviso, 'aviso') : ''}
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
                        {g.error && <p className="text-[11px] text-red-400">No se pudo revisar este grupo: {g.error}</p>}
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
                                  {f.lines?.length > 0 && (
                                    <ul className="mt-0.5 space-y-0.5" data-testid="review-finding-lines">
                                      {f.lines.map((l, i) => <li key={i} className="text-[10px] text-slate-400 break-words">{l}</li>)}
                                    </ul>
                                  )}
                                  {f.why && <div className="text-[10px] text-slate-500">{f.why}</div>}
                                  <div className="text-[10px] text-slate-600 truncate">{f.where.label}</div>
                                  <div className="flex items-center gap-3 mt-0.5">
                                    {f.action && (
                                      <button onClick={() => act(f)} disabled={!!busyId} className="text-[11px] font-bold text-accent-400 hover:text-accent-300 disabled:opacity-50 transition flex items-center gap-1">
                                        {busyId === f.id && <Loader2 size={11} className="animate-spin" />}{f.action.label}
                                      </button>
                                    )}
                                    <button onClick={() => dismiss(f)} disabled={!!busyId} className="text-[11px] text-slate-500 hover:text-slate-300 disabled:opacity-50 transition">Descartar</button>
                                  </div>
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

            {dismissed.length > 0 && (
              <div>
                <button onClick={() => setShowDismissed((v) => !v)} aria-expanded={showDismissed} className="text-[11px] text-slate-400 hover:text-white transition flex items-center gap-1">
                  {showDismissed ? <ChevronDown size={12} /> : <ChevronRight size={12} />} Descartados ({dismissed.length})
                </button>
                {showDismissed && (
                  <ul className="mt-1.5 space-y-1.5" data-testid="review-dismissed">
                    {dismissed.map((d) => (
                      <li key={d.id} className="text-[11px] flex items-start gap-2">
                        <span className="flex-1 text-slate-400">{d.what}</span>
                        <button onClick={() => recover(d.id)} className="text-slate-300 hover:text-white font-bold shrink-0 transition">Recuperar</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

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
