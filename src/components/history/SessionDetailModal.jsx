import React, { useState, useEffect, useRef } from 'react';
import { X, Edit3, Trash2, Save, FileText, TrendingUp, AlertTriangle, Check, Share2, FilePenLine } from 'lucide-react';
import Modal from '../ui/Modal';
import { saveRoutine, getAllRoutines } from '../../db/repository';
import { nextTemplateName } from '../../utils/routineNaming';
import { trashSession } from '../../db/trash';
import { SessionExportModal } from './SessionExportModal';
import { UpdateRoutineModal } from '../routineUpdate/UpdateRoutineModal';
import { db } from '../../db/database';
import { getMeasurement, getCompanion } from '../../constants/exerciseMetadata';
import { formatSetSummary } from '../../utils/formatters';
import { companionKind } from '../../utils/companion';
import { EQUIPMENT_LABEL_ES } from '../../utils/exerciseVariant';
import { fmtDateTime, fmtNumber } from '../../utils/dateFormat';
import { plural } from '../../utils/plural';

function formatSet(s, barUnit = 'kg') {
  const type = s.type && s.type !== 'normal' ? s.type.toUpperCase() : '';
  const w = s.weight > 0 ? `${s.weight}${barUnit}` : 'PC';
  const rpe = s.rpe > 0 ? ` @${s.rpe}` : '';
  return { type, display: `${w} × ${s.reps}${rpe}` };
}

const SET_TYPE_COLORS = {
  top:     'text-amber-400',
  warmup:  'text-slate-400',
  backoff: 'text-slate-400',
  back:    'text-slate-400',
  drop:    'text-red-400',
  amrap:   'text-purple-400',
  normal:  'text-slate-400',
};

export default function SessionDetailModal({ session, barUnit = 'kg', onClose, onEdit, onDeleted, onOpenTrend, onGoToRoutines }) {
  const [confirmDelete,      setConfirmDelete]      = useState(false);
  const [deleting,           setDeleting]           = useState(false);
  const [showExportModal,    setShowExportModal]    = useState(false);
  const [showUpdateRoutine,  setShowUpdateRoutine]  = useState(false);
  const [originRoutine,      setOriginRoutine]      = useState(null);
  const [allRoutines,        setAllRoutines]        = useState([]);
  const [showRoutinePicker,  setShowRoutinePicker]  = useState(false);
  const [savingTemplate,     setSavingTemplate]     = useState(false);
  const savingRef = useRef(false); // guarda de reentrada: un segundo toque antes de que termine el guardado no crea otra plantilla

  useEffect(() => {
    if (session?.routineId) {
      db.routines.where('routineId').equals(session.routineId).first()
        .then(r => setOriginRoutine(r ?? null)).catch(() => {});
    }
    getAllRoutines().then(setAllRoutines).catch(() => {});
  }, [session?.routineId]);

  const exercises = Array.isArray(session?.exercises) ? session.exercises : [];
  const totalSets = exercises.reduce((sum, ex) => sum + (Array.isArray(ex?.sets) ? ex.sets.length : 0), 0);
  const totalVolume = exercises.reduce((sum, ex) =>
    sum + (Array.isArray(ex?.sets) ? ex.sets.reduce((s2, s) => s2 + (s.weight || 0) * (s.reps || 0), 0) : 0), 0
  );

  // Borrar manda la sesión a la Papelera (Ajustes → Datos): se puede restaurar durante 30 días, así que ya no hace
  // falta el backup previo. Actúa por fila (_id), no por historyId.
  const handleDelete = async () => {
    setDeleting(true);
    try {
      let key = session._id;
      if (key == null) key = (await db.history.where('historyId').equals(session.historyId).first())?._id;
      await trashSession(key);
      onDeleted?.();
      onClose();
    } catch (e) {
      console.error('Delete failed', e);
    } finally {
      setDeleting(false);
    }
  };

  const handleDuplicateAsTemplate = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSavingTemplate(true);
    try {
      // La lista se relee al tocar (la del modal puede estar vieja): el nombre no debe chocar con una plantilla recién creada.
      const current = await getAllRoutines().catch(() => allRoutines);
      const newRoutine = {
        id: `routine-${crypto.randomUUID()}`,
        name: nextTemplateName(session.name, current),
        lastPerformed: null,
        exercises: exercises.map((ex, i) => ({
          id: `ex-${i}-${Date.now()}`,
          name: ex.name,
          equipment: ex.equipment ?? null,
          sets: Array.isArray(ex.sets) ? ex.sets.map(s => ({
            weight: 0,
            reps: s.reps || 0,
            rpe: 0,
            type: 'normal',
          })) : [],
        })),
      };
      await saveRoutine(newRoutine);
      onClose();
      onGoToRoutines?.(newRoutine.name);
    } catch (e) {
      console.error('Guardar como plantilla falló', e);
      savingRef.current = false;
      setSavingTemplate(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} size="xl">
      <div className="bg-slate-900 w-full max-h-[92vh] rounded-t-2xl sm:rounded-2xl border border-slate-700 shadow-2xl flex flex-col">
        {/* Sticky header */}
        <div className="p-4 border-b border-slate-800 shrink-0">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-4">
              <h2 className="font-bold text-white text-lg leading-tight truncate">
                {session.name || 'Entrenamiento Libre'}
              </h2>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-xs text-accent-500 font-mono">
                  {session.completedAt ? fmtDateTime(session.completedAt) : '—'}
                </span>
                {session.durationSec > 0 && (
                  <span className="text-[10px] text-slate-500">{Math.round(session.durationSec / 60)} min</span>
                )}
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition shrink-0">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
          {session.workoutNotes && (
            <div className="flex items-start gap-2 bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-slate-300">
              <FileText size={14} className="shrink-0 mt-0.5 text-slate-500" />
              <span>{session.workoutNotes}</span>
            </div>
          )}

          {exercises.map((ex, exIdx) => {
            const sets = Array.isArray(ex?.sets) ? ex.sets : [];
            const vol = sets.reduce((s, set) => s + (set.weight || 0) * (set.reps || 0), 0);
            // Old history predating this exercise's measurement config (or never configured
            // at all) falls through getMeasurement() === undefined, i.e. the 'reps' path below
            // — same table as always, untouched.
            const isTime = getMeasurement(ex?.name) === 'time';
            const companion = isTime ? getCompanion(ex?.name) : undefined;
            // El encabezado dice lo que hay guardado; sin valores, lo configurado; si hay de los dos, solo «Tiempo».
            const kinds = [...new Set(isTime ? sets.map((s) => companionKind(s?.companionValue, companion)).filter(Boolean) : [])];
            const header = kinds.length === 0 ? companion : kinds.length === 1 ? kinds[0] : undefined;
            return (
              <div key={ex?.id || exIdx} className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
                <div className="px-4 pt-3 pb-2 border-b border-slate-700/60">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white text-sm">{ex?.name || 'Ejercicio'}</span>
                      {ex?.equipment && (
                        <span className="ml-2 text-[9px] text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded uppercase tracking-wider">
                          {EQUIPMENT_LABEL_ES[ex.equipment] || ex.equipment}
                        </span>
                      )}
                    </div>
                    {onOpenTrend && (
                      <button
                        onClick={() => onOpenTrend(ex.name, ex.equipment || null)}
                        className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1 transition"
                      >
                        <TrendingUp size={12} /> Progreso
                      </button>
                    )}
                  </div>
                  {ex?.exerciseNotes && ex.exerciseNotes.trim() && (
                    <div className="mt-2 px-2 py-1.5 bg-slate-900/50 border-l-2 border-amber-500/40 rounded text-xs text-slate-300 italic">
                      {ex.exerciseNotes.trim()}
                    </div>
                  )}
                </div>

                {sets.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-[10px] text-slate-600 uppercase tracking-wider border-b border-slate-700/40">
                          <th className="pl-4 py-2 text-left w-8">#</th>
                          <th className="py-2 text-left">Tipo</th>
                          {isTime ? (
                            <th className="py-2 text-right">
                              Tiempo{header === 'difficulty' ? ' · Dificultad' : header === 'hr' ? ' · FC' : ''}
                            </th>
                          ) : (
                            <>
                              <th className="py-2 text-right">Peso</th>
                              <th className="py-2 text-right">Reps</th>
                              <th className="py-2 text-right">RPE</th>
                            </>
                          )}
                          <th className="pr-4 py-2 text-right">Notas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sets.map((s, si) => {
                          const typeColor = SET_TYPE_COLORS[s.type] || SET_TYPE_COLORS.normal;
                          return (
                            <tr key={si} className="border-b border-slate-700/30 last:border-0">
                              <td className="pl-4 py-2 text-slate-600">{si + 1}</td>
                              <td className={`py-2 font-bold text-[10px] uppercase ${typeColor}`}>
                                {s.type && s.type !== 'normal' ? s.type : '—'}
                              </td>
                              {isTime ? (
                                <td className="py-2 text-right text-slate-300 font-mono">
                                  {formatSetSummary(s, barUnit, companion)}
                                </td>
                              ) : (
                                <>
                                  <td className="py-2 text-right text-slate-300 font-mono">
                                    {parseFloat(s.weight) > 0 ? `${parseFloat(s.weight)}${barUnit}` : 'PC'}
                                  </td>
                                  <td className="py-2 text-right text-slate-300 font-mono">
                                    {s.reps != null && s.reps !== '' ? (parseInt(s.reps, 10) || s.reps) : '—'}
                                  </td>
                                  <td className="py-2 text-right text-slate-500">
                                    {parseFloat(s.rpe) > 0 ? parseFloat(s.rpe) : '—'}
                                  </td>
                                </>
                              )}
                              <td className="pr-4 py-2 text-right text-[10px] max-w-[80px] truncate">
                                {s.notes?.trim()
                                  ? <span className="text-amber-400/80" title={s.notes}>{s.notes.length > 28 ? s.notes.slice(0, 28) + '…' : s.notes}</span>
                                  : <span className="text-slate-700">—</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {vol > 0 && (
                  <div className="px-4 py-2 bg-slate-900/40 text-[10px] text-slate-500">
                    Volumen: <span className="text-slate-400 font-mono">{fmtNumber(vol)}</span> kg·rep en {plural(sets.length, 'serie')}
                  </div>
                )}
              </div>
            );
          })}

          {/* Session summary */}
          {totalVolume > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 grid grid-cols-2 gap-3">
              <div className="text-center">
                <div className="text-2xl font-black text-white">{totalSets}</div>
                <div className="text-[10px] text-slate-500 uppercase">Series</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-white">{fmtNumber(totalVolume)}</div>
                <div className="text-[10px] text-slate-500 uppercase">Vol. kg·rep</div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky footer */}
        <div className="p-4 border-t border-slate-800 shrink-0 space-y-2">
          {confirmDelete ? (
            <div className="space-y-2">
              <p className="text-sm text-red-300 text-center font-bold">
                ¿Borrar esta sesión? Va a la Papelera 30 días.
              </p>
              <div className="flex gap-2">
                <button onClick={() => setConfirmDelete(false)} className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold text-sm rounded-xl transition">Cancelar</button>
                <button onClick={handleDelete} disabled={deleting} className="flex-1 py-2 bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition">
                  {deleting ? 'Borrando...' : 'Confirmar'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Primary row: Editar + Compartir + icon buttons */}
              <div className="flex gap-2">
                <button
                  onClick={() => onEdit?.(session)}
                  className="flex-1 py-2.5 bg-accent-600 hover:bg-accent-500 text-black font-bold text-sm rounded-xl transition flex items-center justify-center gap-1.5"
                >
                  <Edit3 size={14} /> Editar
                </button>
                <button
                  onClick={() => setShowExportModal(true)}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition flex items-center justify-center gap-1.5"
                >
                  <Share2 size={14} /> Compartir
                </button>
                <button
                  onClick={handleDuplicateAsTemplate}
                  disabled={savingTemplate}
                  title="Guardar como plantilla"
                  className="w-11 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded-xl transition flex items-center justify-center border border-slate-700"
                >
                  <Save size={15} />
                </button>
                {(originRoutine || allRoutines.length > 0) && (
                  <button
                    onClick={() => originRoutine ? setShowUpdateRoutine(true) : setShowRoutinePicker(true)}
                    title="Actualizar plantilla con esta sesión"
                    aria-label="Actualizar plantilla con esta sesión"
                    className="w-11 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-xl transition flex items-center justify-center border border-slate-700"
                  >
                    <FilePenLine size={15} />
                  </button>
                )}
                <button
                  onClick={() => setConfirmDelete(true)}
                  title="Borrar sesión"
                  className="w-11 py-2.5 bg-slate-800 hover:bg-red-900/30 text-red-400 rounded-xl transition flex items-center justify-center border border-slate-700 hover:border-red-700/50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showExportModal && (
        <SessionExportModal
          open={showExportModal}
          onClose={() => setShowExportModal(false)}
          session={session}
        />
      )}

      {showUpdateRoutine && originRoutine && (
        <UpdateRoutineModal
          open={showUpdateRoutine}
          onClose={() => setShowUpdateRoutine(false)}
          routine={originRoutine}
          session={session}
          onUpdated={() => setShowUpdateRoutine(false)}
          barUnit={barUnit}
        />
      )}

      {showRoutinePicker && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="fixed inset-0 bg-black/70" onClick={() => setShowRoutinePicker(false)} />
          <div className="relative w-full max-w-sm max-h-[70vh] bg-slate-950 border-t sm:border border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
               style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <h2 className="text-base font-bold text-slate-100">Elegir plantilla a actualizar</h2>
              <button onClick={() => setShowRoutinePicker(false)} className="p-1 text-slate-400">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {allRoutines.map(r => (
                <button
                  key={r.id || r._id}
                  onClick={() => {
                    setOriginRoutine(r);
                    setShowRoutinePicker(false);
                    setShowUpdateRoutine(true);
                  }}
                  className="w-full text-left px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-200 hover:border-slate-600 transition"
                >
                  {r.name}
                </button>
              ))}
              {allRoutines.length === 0 && (
                <p className="text-center text-slate-500 text-sm py-6">No hay plantillas guardadas</p>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
