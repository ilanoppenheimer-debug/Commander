import React, { useRef, useState } from 'react';
import { MoreHorizontal, Trash2, Edit3, Eye, Share2 } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { formatWeight, formatReps, formatRpe } from '../../utils/formatters';
import { SessionExportModal } from './SessionExportModal';
import { fmtNumber } from '../../utils/dateFormat';
import { plural } from '../../utils/plural';

function relativeDate(isoString) {
  if (!isoString) return '—';
  const now = new Date();
  const d = new Date(isoString);
  const diffDays = Math.floor((now - d) / 86400000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} días`;
  if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} sem.`;
  if (diffDays < 365) return `Hace ${Math.floor(diffDays / 30)} mes${Math.floor(diffDays / 30) > 1 ? 'es' : ''}`;
  return `Hace ${Math.floor(diffDays / 365)} año${Math.floor(diffDays / 365) > 1 ? 's' : ''}`;
}

function topSet(sets) {
  if (!Array.isArray(sets) || sets.length === 0) return null;
  return sets.reduce((best, s) => {
    const score = (s.weight || 0) * (s.reps || 0);
    const bestScore = (best.weight || 0) * (best.reps || 0);
    if (score > bestScore) return s;
    if (score === bestScore && (s.weight || 0) > (best.weight || 0)) return s;
    return best;
  });
}

function formatSet(set, barUnit = 'kg') {
  if (!set) return '—';
  const w = parseFloat(set.weight) > 0 ? formatWeight(set.weight, barUnit) : 'PC';
  const r = formatReps(set.reps);
  const rpe = parseFloat(set.rpe) > 0 ? ` @ RPE ${formatRpe(set.rpe)}` : '';
  return `${w} × ${r}${rpe}`;
}

export default function SessionCard({ session, fase, barUnit = 'kg', onClick, onEdit, onDelete }) {
  const exercises = Array.isArray(session?.exercises) ? session.exercises : [];
  const totalSets = exercises.reduce((sum, ex) =>
    sum + (Array.isArray(ex?.sets) ? ex.sets.filter(s => s.completed !== false).length : 0), 0);
  const totalVolume = exercises.reduce((sum, ex) =>
    sum + (Array.isArray(ex?.sets) ? ex.sets.reduce((s2, s) => s2 + (s.weight || 0) * (s.reps || 0), 0) : 0), 0);

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const menuRef = useRef(null);
  useClickOutside(menuRef, () => setMenuOpen(false));

  return (
    <>
    <div
      className="bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 hover:border-slate-700 active:bg-slate-900 transition cursor-pointer relative"
      onClick={() => onClick?.(session)}
    >
      <div className="flex items-center gap-2">
        {/* Main content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-100 truncate">
              {session.name || 'Entrenamiento Libre'}
              {fase && <span className="ml-1.5 text-[10px] font-normal text-slate-500 capitalize">· {fase}</span>}
            </span>
            <span className="text-[10px] text-slate-500 shrink-0">
              {relativeDate(session.completedAt)}
            </span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {plural(totalSets, 'serie')} · {totalVolume > 0 ? `${fmtNumber(totalVolume)} ${barUnit}·rep` : plural(exercises.length, 'ejercicio')}
            {session.durationSec > 0 && <span className="ml-1">· {Math.round(session.durationSec / 60)} min</span>}
          </div>
        </div>

        {/* ⋮ menu */}
        <div ref={menuRef} className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setMenuOpen(v => !v)}
            className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-white rounded-lg hover:bg-slate-700 transition"
          >
            <MoreHorizontal size={16} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-10 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-[60] w-40 py-1 animate-fade-in">
              <button
                onClick={() => { setMenuOpen(false); onClick?.(session); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
              >
                <Eye size={14} /> Ver detalle
              </button>
              <button
                onClick={() => { setMenuOpen(false); onEdit?.(session); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
              >
                <Edit3 size={14} /> Editar
              </button>
              <button
                onClick={() => { setMenuOpen(false); setShareOpen(true); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
              >
                <Share2 size={14} /> Compartir
              </button>
              <button
                onClick={() => { setMenuOpen(false); onDelete?.(session); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-900/20 hover:text-red-300 transition"
              >
                <Trash2 size={14} /> Borrar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    {/* Hermano de la tarjeta (no hijo): su fondo y sus botones no deben disparar el onClick que abre el detalle. */}
    <SessionExportModal open={shareOpen} onClose={() => setShareOpen(false)} session={session} />
    </>
  );
}
