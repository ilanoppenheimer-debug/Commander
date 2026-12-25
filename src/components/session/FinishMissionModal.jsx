import React, { useState, useRef, useMemo } from "react";
import { Target, X, AlertTriangle } from "lucide-react";
import InputGroup from "../ui/InputGroup";
import ToggleSwitch from "../ui/ToggleSwitch";
import Modal from "../ui/Modal";
import { pruneUnperformedExercises, countUnsavedSets } from "../../utils/sessionCompletion";
import { formatWeight, formatReps } from "../../utils/formatters";
import { planRoutineUpdate } from "../../utils/routineUpdate";
import { findActiveByName } from "../../utils/routineNaming";
import { plural } from "../../utils/plural";

// `origin`: la plantilla ACTIVA de la que salió la sesión (o null). `hadOrigin`: la sesión traía un routineId (si
// `origin` es null pero hadOrigin es true, la plantilla ya no existe o está archivada). `routines`: todas las filas,
// para la regla de nombres únicos entre plantillas activas.
export const FinishMissionModal = ({
  sessionName,
  onConfirm,
  onDiscard,
  onCancel,
  barUnit,
  origin = null,
  hadOrigin = false,
  routines = [],
  exercises = [],
}) => {
  const [name, setName] = useState(sessionName || "Entrenamiento Libre");
  const [saveTemplate, setSaveTemplate] = useState(false);   // sesión libre: guardar como plantilla NUEVA
  const [updateOrigin, setUpdateOrigin] = useState(false);   // sesión de plantilla: actualizarla
  const [mergeInto, setMergeInto] = useState(null);          // conflicto de nombre resuelto con "Actualizar la existente"
  const [saving, setSaving] = useState(false);              // Guardar queda deshabilitado mientras guarda (un doble toque no crea dos cierres)
  const nameRef = useRef(null);
  // Resumen de lo que haría "Actualizar plantilla" (la misma planRoutineUpdate que escribe los cambios).
  const updateChanges = useMemo(() => (origin ? planRoutineUpdate(origin, { exercises }).changes : []), [origin, exercises]);

  // Regla: no hay dos plantillas ACTIVAS con el mismo nombre normalizado.
  const conflict = !origin && saveTemplate && !mergeInto ? findActiveByName(name, routines) : null;
  const mergeTarget = mergeInto ? routines.find((r) => (r.id ?? r.routineId) === mergeInto) : null;
  const templateChoice = origin
    ? (updateOrigin ? { updateRoutineId: origin.id ?? origin.routineId } : false)
    : mergeTarget ? { updateRoutineId: mergeTarget.id ?? mergeTarget.routineId } : saveTemplate;

  // Sin ninguna serie completada no hay nada que guardar: solo se ofrece Descartar o Volver.
  const isEmpty = pruneUnperformedExercises(exercises).length === 0;
  const unsaved = countUnsavedSets(exercises);

  return (
    <Modal isOpen atras={onCancel} onClose={onCancel} size="md" align="center">
      <div
        className="bg-slate-900 w-full max-h-[90vh] rounded-2xl border border-accent-500/50 shadow-[0_0_50px_rgb(var(--accent-500)/0.2)] flex flex-col"
      >
        {/* Sticky header */}
        <div className="p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Target className="text-accent-500" size={20} /> Sesión completada
          </h2>
          <button onClick={onCancel} className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition">
            <X size={22} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
          {isEmpty && (
            <div className="flex items-start gap-2 bg-amber-950/30 border border-amber-700/40 rounded-xl p-3 text-amber-300 text-sm">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>Sin series registradas: no se guarda. Descártala o sigue entrenando.</span>
            </div>
          )}

          {!isEmpty && unsaved > 0 && (
            <div className="flex items-start gap-2 bg-amber-950/30 border border-amber-700/40 rounded-xl p-3 text-amber-300 text-sm" data-testid="unsaved-sets-warning">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>{unsaved} {unsaved === 1 ? 'serie sin marcar o vacía no se guardará' : 'series sin marcar o vacías no se guardarán'}.</span>
            </div>
          )}

          {isEmpty ? null : origin ? (
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800" data-testid="finish-origin">
              <p className="text-[11px] text-slate-400 mb-2">Sesión de la plantilla <b className="text-slate-200">{origin.name}</b></p>
              <ToggleSwitch
                checked={updateOrigin}
                onChange={setUpdateOrigin}
                label={`Actualizar plantilla ${origin.name}`}
              />
              <p className="text-[9px] text-slate-500 mt-2 ml-1">
                Solo cambian peso y reps de lo completado.
              </p>
              <div className="mt-2 space-y-1" data-testid="update-diff">
                {updateChanges.length === 0 ? (
                  <p className="text-[11px] text-slate-500 ml-1">Sin cambios para aplicar a la plantilla.</p>
                ) : (
                  <>
                    <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold ml-1">Cambios en la plantilla ({updateChanges.length})</div>
                    <ul className="text-[11px] text-slate-300 space-y-0.5 max-h-40 overflow-y-auto">
                      {updateChanges.map((c, i) => (
                        <li key={i} className="bg-slate-900 border border-slate-800 rounded px-2 py-1">
                          {c.type === 'add_exercise' && <><span className="text-emerald-400 font-bold">+ Ejercicio</span> {c.exercise.name} · {plural(c.sets.length, 'serie')}</>}
                          {c.type === 'replace_exercise' && <><span className="text-amber-400 font-bold">↔ Ejercicio</span> {c.from} → {c.to} (reemplaza) · {plural(c.sets.length, 'serie')}</>}
                          {c.type === 'add_set' && <><span className="text-emerald-400 font-bold">+ Serie</span> {c.exerciseName} · {formatWeight(c.set.weight, barUnit)} × {formatReps(c.set.reps)}</>}
                          {c.type === 'update_set' && <>{c.exerciseName} · serie {c.setIndex + 1}: <span className="text-red-400 line-through">{formatWeight(c.before.weight, barUnit)} × {formatReps(c.before.reps)}</span> → <span className="text-emerald-400">{formatWeight(c.after.weight, barUnit)} × {formatReps(c.after.reps)}</span></>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              {hadOrigin && (
                <div className="text-[11px] text-slate-400 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2" data-testid="finish-origin-gone">
                  La plantilla de origen ya no está activa (se borró o está archivada): esta sesión se guarda como sesión libre.
                </div>
              )}
              <div ref={nameRef}>
                <InputGroup
                  label="Nombre de la sesión"
                  value={name}
                  onChange={setName}
                  placeholder="Ej: Empuje pesado"
                />
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <ToggleSwitch
                  checked={saveTemplate}
                  onChange={(v) => { setSaveTemplate(v); if (!v) setMergeInto(null); }}
                  label="Guardar como plantilla nueva"
                />
                <p className="text-[9px] text-slate-500 mt-2 ml-1">
                  Aparecerá en "Mis plantillas" para repetirla otro día.
                </p>
                {conflict && (
                  <div className="mt-3 text-[11px] text-amber-200 bg-amber-950/40 border border-amber-500/60 rounded-lg px-3 py-2 space-y-2" data-testid="name-conflict">
                    <div>Ya existe una plantilla activa llamada <b>{conflict.name}</b>.</div>
                    <div className="flex gap-2">
                      <button onClick={() => setMergeInto(conflict.id ?? conflict.routineId)} className="flex-1 py-1.5 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded-lg">Actualizar la existente</button>
                      <button onClick={() => nameRef.current?.querySelector('input')?.focus()} className="flex-1 py-1.5 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-lg">Cambiar nombre</button>
                    </div>
                  </div>
                )}
                {mergeTarget && (
                  <div className="mt-3 text-[11px] text-emerald-200 bg-emerald-950/30 border border-emerald-700/40 rounded-lg px-3 py-2 flex items-center justify-between gap-2" data-testid="merge-note">
                    <span>Se actualiza <b>{mergeTarget.name}</b> (peso y reps).</span>
                    <button onClick={() => setMergeInto(null)} className="text-slate-300 underline">Cambiar</button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky footer — always visible */}
        <div className="p-4 border-t border-slate-800 flex flex-col gap-2 shrink-0">
          {!isEmpty && (
            <button
              onClick={async () => { setSaving(true); try { await onConfirm(origin ? sessionName : name, templateChoice); } finally { setSaving(false); } }}
              disabled={!!conflict || saving}
              className="w-full py-3 font-bold uppercase rounded-xl transition active:scale-95 disabled:opacity-40 bg-accent-600 hover:bg-accent-500 text-black shadow-lg shadow-accent-900/20"
            >
              Guardar en Historial
            </button>
          )}
          <button
            onClick={onDiscard}
            className="w-full py-3 bg-red-900/20 hover:bg-red-900/40 text-red-500 font-bold uppercase rounded-xl border border-red-900/50 transition active:scale-95"
          >
            Descartar sesión
          </button>
          <button
            onClick={onCancel}
            className="w-full py-2.5 text-slate-400 font-bold hover:text-white transition text-sm"
          >
            Volver a entrenar
          </button>
        </div>
      </div>
    </Modal>
  );
};
