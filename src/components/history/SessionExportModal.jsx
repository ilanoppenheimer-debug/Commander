import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, Share2 } from 'lucide-react';
import { generateSessionReport } from '../../utils/sessionExport';
import { localDateStr } from '../../utils/localDate';
import { getActiveBlocks, getSessionCountsByBlock } from '../../db/blocks';
import { db } from '../../db/database';
import { useNewDesign } from '../../hooks/useNewDesign';
import { ReportSheet } from './ReportSheet';

// The coach confirmed the sub-mode only changed the shape of their reply, never the
// analysis content, and that "análisis profundo" is a safe default — so the selector
// (Análisis profundo / Check-in corto / Validación rápida) was removed; one step less
// in the most frequent flow.
const PEDIDO_TEXT = 'Análisis profundo de esta sesión: progresión por ejercicio, flags de RPE, y recomendaciones para la próxima sesión.';

export const SessionExportModal = ({ open, onClose, session }) => {
  const newDesign = useNewDesign();
  const [editedText, setEditedText] = useState('');
  const [copyFailed, setCopyFailed] = useState(false);
  const generated = useRef(''); // el texto tal como salió, para saber si lo editaron
  const copiedTimer = useRef(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const sharingRef = useRef(false); // guarda de reentrada: dos toques en el mismo ciclo no abren dos hojas
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open || !session) return;
    setLoading(true);
    setCopied(false); setCopyFailed(false);

    Promise.all([
      getActiveBlocks().catch(() => []),
      db.history.toArray().catch(() => []),
      getSessionCountsByBlock().catch(() => new Map()),
    ]).then(([blocks, allSessions, blockSessionCounts]) => {
      const report = generateSessionReport(session, {
        blocks,
        allSessions,
        pedidoText: PEDIDO_TEXT,
        blockSessionCounts,
      });
      generated.current = report;
      setEditedText(report);
      setLoading(false);
    });
  }, [open, session]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editedText);
      setCopied(true); setCopyFailed(false);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setCopied(false); setCopyFailed(true); // a la vista solo en el diseño nuevo
      console.error('Clipboard error', e);
    }
  };

  // Hoja nativa de compartir con el texto tal como está en el editor. Cancelarla (AbortError) no es un error.
  const handleShare = async () => {
    if (sharingRef.current) return;
    sharingRef.current = true;
    setSharing(true);
    try {
      await navigator.share({ title: `${session.name || 'Sesión'} - Iron Cmdr`, text: editedText });
    } catch (e) {
      if (e?.name !== 'AbortError') console.error('Share error', e);
    } finally {
      sharingRef.current = false;
      setSharing(false);
    }
  };

  if (!open) return null;

  if (newDesign) {
    return (
      <ReportSheet
        text={editedText} onText={setEditedText} edited={!loading && editedText !== generated.current} loading={loading}
        copied={copied} copyFailed={copyFailed} onCopy={handleCopy} canShare={canShare} sharing={sharing} onShare={handleShare} onClose={onClose}
      />
    );
  }

  // En un portal al <body>: dentro de la lista del Historial, el contenedor con animate-fade-in deja un transform que
  // convierte a ese contenedor en el bloque de `fixed` (el velo medía lo que la lista y el panel quedaba fuera de pantalla).
  // z-[210] porque el detalle (Modal) está en z-[200] y este modal también se abre desde él.
  return createPortal(
    <div className="fixed inset-0 z-[210] flex items-end sm:items-center justify-center">
      <div className="fixed inset-0 bg-black/70" onClick={onClose} />

      <div
        className="relative w-full max-w-lg max-h-[92vh] bg-slate-950 border-t sm:border border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Compartir con coach</h2>
            <p className="text-xs text-slate-500">
              {session.name || 'Sesión'} · {localDateStr(session.completedAt) || '—'}
            </p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-200">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Editable report */}
          <div>
            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">
              Reporte (editable)
            </div>
            {loading ? (
              <div className="h-64 flex items-center justify-center text-slate-500 text-sm bg-slate-900 rounded-lg border border-slate-700">
                Generando...
              </div>
            ) : (
              <textarea
                value={editedText}
                onChange={e => setEditedText(e.target.value)}
                className="w-full h-64 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-[11px] font-mono text-slate-100 resize-none"
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 p-4 border-t border-slate-800">
          <button onClick={onClose} className="flex-1 py-3 bg-slate-800 text-slate-300 rounded-xl font-bold text-sm">
            Cancelar
          </button>
          <button
            onClick={handleCopy}
            disabled={loading}
            className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copiado' : 'Copiar reporte'}
          </button>
          {canShare && (
            <button
              onClick={handleShare}
              disabled={loading || sharing}
              className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-700 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
            >
              <Share2 size={16} /> Compartir…
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
