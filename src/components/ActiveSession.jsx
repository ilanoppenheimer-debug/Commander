import React, { useState, useMemo, useEffect } from "react";
import {
  Info,
  Link as LinkIcon,
  ChevronDown,
  ChevronUp,
  BarChart2,
  Trash2,
  Check,
  Timer,
  Plus,
  StickyNote,
} from "lucide-react";
import { CustomNumPad } from "./keypad/CustomNumPad";
import { FinishMissionModal } from "./session/FinishMissionModal";
import { SetRow } from "./session/SetRow";
import { TimedSetRow } from "./session/TimedSetRow";
import { NoteModal } from "./session/NoteModal";
import { SessionTimer } from "./session/SessionTimer";
import { BlockCreateModal } from "./blocks/BlockCreateModal";
import { TagPicker } from "./blocks/TagPicker";
import { BlockColorDot } from "./blocks/BlockColorDot";
import { useActiveSession } from "../hooks/useActiveSession";
import { findBlockForExercise } from "../utils/blocksMath";
import { getExerciseMeta, getMeasurement, getCompanion, getTimedMode } from "../constants/exerciseMetadata";
import { TAG_LABELS } from "../constants/blockTemplates";

import ExerciseHistoryModal from "./modals/ExerciseHistoryModal";
import ExerciseSelectorModal from "./modals/ExerciseSelectorModal";
import ImplementSelect from "./session/ImplementSelect";
import { getExerciseDetails } from "../features/exerciseMeta.jsx";
import { formatSeconds } from "../utils/formatters";
import { sameExercise, normalizeExerciseName } from "../utils/exerciseName";
import { hasPlannedSets, summarizePlannedSets } from "../utils/plannedSets";
import { planAsSets } from "../utils/coachPlan";
import { lastLoggedSeconds } from "../utils/exerciseHistoryLines";
import { currentEquipment, makeVariantMatcher, variantLabel, offeredImplements } from "../utils/exerciseVariant";
import { isMaxPlan } from "../utils/timedPlan";
import { isLastInSupersetGroup, supersetGroupInfo, getConsistentTargetSeconds } from "../utils/sessionFlow";

// Same small local const pattern TimedSetRow.jsx already uses for its own TAG_*
// duplication — kept local rather than a new shared module for two three-entry maps.
const MEASUREMENT_OPTIONS = ['reps', 'time'];
const MEASUREMENT_LABELS = { reps: 'Reps', time: 'Tiempo' };
const MEASUREMENT_DESCRIPTIONS = {
  reps: 'Se cuentan repeticiones',
  time: 'Se cronometra la duración de la serie',
};
const COMPANION_OPTIONS = ['difficulty', 'hr'];
const COMPANION_LABELS = { difficulty: 'Dificultad', hr: 'Frecuencia cardíaca' };
const COMPANION_DESCRIPTIONS = {
  difficulty: 'Semáforo de 3 niveles',
  hr: 'Pulsaciones por minuto',
};

export default function ActiveSession({
  onFinishMission,
  onDiscardSession,
  history,
  customExercises,
  addCustomExercise,
  removeCustomExercise,
  barUnit,
  showNotify,
  globalIncrementOverrides = {},
}) {
  // Toda la lógica vive en el hook (UNA sola instancia: aquí). Esta vista solo pinta.
  const {
    session, exercises, exercisesWithPlaceholders, activeBlocks, blockSessionCounts, refreshBlocks,
    addSet, completeSet, completeTimedSet, deleteSet, deleteExercise,
    updateSet, cycleSetType, updateExercise, moveExercise, toggleSuperset, finishExercise, finishGroup,
    setExerciseTag, setExerciseMeasurement, setExerciseCompanion, setExerciseTimedMode,
    keypad, exerciseSelector, finish,
  } = useActiveSession({ onFinishMission, onDiscardSession, history, showNotify });

  // ── Estado de presentación (efímero, no persistido) ───────────────────────
  const [selectedExHistory, setSelectedExHistory] = useState(null);
  const [tagPickerExId,       setTagPickerExId]       = useState(null);
  const [measurementPickerExId, setMeasurementPickerExId] = useState(null);
  const [companionPickerExId,   setCompanionPickerExId]   = useState(null);
  const [showCreateBlockModal, setShowCreateBlockModal] = useState(false);
  // Folded "Objetivo" summaries (the Coach's plan per set). Component state only: every
  // session starts folded, nothing is persisted.
  const [openObjExIds, setOpenObjExIds] = useState(() => new Set());
  useEffect(() => { setOpenObjExIds(new Set()); }, [session?.id]);
  const toggleObjEx = (id) => setOpenObjExIds(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const [exerciseNoteFor,     setExerciseNoteFor]     = useState(null);
  // Folded/unfolded Coach text. Plain component state, never persisted: every session
  // starts folded (the reset effect covers a session swap without unmounting).
  const [planOpen,        setPlanOpen]        = useState(false);
  const [openCoachExIds,  setOpenCoachExIds]  = useState(() => new Set());
  useEffect(() => { setPlanOpen(false); setOpenCoachExIds(new Set()); }, [session?.id]);
  const toggleCoachEx = (id) => setOpenCoachExIds(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  // Exercises that already have logged reps: their measurement is implicit (reps), so the
  // "medición?" prompt is noise. It stays for exercises with no measurement AND no history
  // (or history without reps, e.g. only seconds), where it is genuinely ambiguous.
  const repsHistoryNames = useMemo(() => {
    const names = new Set();
    for (const session of (Array.isArray(history) ? history : [])) {
      for (const e of (Array.isArray(session?.exercises) ? session.exercises : [])) {
        if (!e?.name || names.has(normalizeExerciseName(e.name))) continue;
        if ((Array.isArray(e.sets) ? e.sets : []).some(st => parseInt(st?.reps, 10) > 0)) names.add(normalizeExerciseName(e.name));
      }
    }
    return names;
  }, [history]);

  const getPreviousPerformance = (exName, equipment = null) => {
    const isVariant = makeVariantMatcher(exName, equipment);
    if (!exName || !Array.isArray(history) || history.length === 0) return null;
    for (let i = 0; i < history.length; i++) {
      const pastSession = history[i];
      if (!pastSession || !Array.isArray(pastSession.exercises)) continue;
      const pastEx = pastSession.exercises.find((e) => e && isVariant(e));
      if (pastEx && Array.isArray(pastEx.sets) && pastEx.sets.length > 0) {
        const maxSet = pastEx.sets.reduce((max, cur) => {
          const cw = parseFloat(cur?.weight) || 0;
          const mw = parseFloat(max?.weight) || 0;
          return cw > mw ? cur : max;
        }, pastEx.sets[0]);
        if (maxSet && parseFloat(maxSet.weight) > 0) {
          return `Top Previo: ${parseFloat(maxSet.weight)}${barUnit} x ${parseFloat(maxSet.reps)}`;
        }
      }
    }
    return null;
  };

  if (!session) return null;

  return (
    <div className="animate-fade-in pb-24 pt-4">

      {exerciseSelector.open && (
        <ExerciseSelectorModal
          onClose={exerciseSelector.close}
          onSelect={exerciseSelector.select}
          customExercises={customExercises}
          addCustomExercise={addCustomExercise}
          removeCustomExercise={removeCustomExercise}
          history={history}
        />
      )}

      {selectedExHistory && (
        <ExerciseHistoryModal
          exName={selectedExHistory}
          equipment={currentEquipment(exercises.find(e => sameExercise(e.name, selectedExHistory)))}
          label={variantLabel(selectedExHistory, currentEquipment(exercises.find(e => sameExercise(e.name, selectedExHistory))))}
          history={history}
          barUnit={barUnit}
          showNotify={showNotify}
          onClose={() => setSelectedExHistory(null)}
        />
      )}

      {finish.open && (
        <FinishMissionModal
          sessionName={session.name}
          onConfirm={finish.confirm}
          onDiscard={finish.discard}
          onCancel={finish.closeModal}
          barUnit={barUnit}
          origin={finish.origin}
          hadOrigin={finish.hadOrigin}
          routines={finish.routines}
          exercises={exercises}
        />
      )}

      <div className="sticky top-0 z-30 -mx-4 px-4 pt-2 pb-2 mb-4 bg-slate-950/95 backdrop-blur-sm border-b border-slate-800/60">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-white uppercase tracking-wider leading-none truncate">
                {session.name || "Sesión"}
              </h2>
              <SessionTimer startTime={session?.startTime} />
              {activeBlocks.length > 0 && (
                <span className="text-[11px] text-slate-500 font-normal normal-case tracking-normal leading-none shrink-0">
                  · {activeBlocks[0].name} {blockSessionCounts.get(activeBlocks[0].id) || 0}/{activeBlocks[0].sessionsTarget ?? '∞'}
                  {activeBlocks.length > 1 && <span className="ml-1">+{activeBlocks.length - 1}</span>}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {activeBlocks.length === 0 && (
        <button
          onClick={() => setShowCreateBlockModal(true)}
          className="w-full mb-3 text-[10px] text-slate-500 hover:text-accent-400 flex items-center justify-center gap-1 transition py-1"
        >
          Modo libre · <span className="underline">crear bloque</span>
        </button>
      )}

      {(session.contextNotes?.trim() || session.closingNotes?.trim()) && (
        <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-950/20 overflow-hidden">
          <button
            onClick={() => setPlanOpen(o => !o)}
            aria-expanded={planOpen}
            className="w-full min-h-[44px] px-3 flex items-center justify-between text-sm font-bold text-amber-400"
          >
            <span>Plan del Coach {planOpen ? '▾' : '▸'}</span>
            {!planOpen && <span className="text-[11px] font-normal text-amber-700">contexto · cierre</span>}
          </button>
          {planOpen && (
            <div className="px-3 pb-3 text-[13px] leading-relaxed text-slate-200 space-y-2">
              {session.contextNotes?.trim() && (
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-amber-400 mb-0.5">Contexto</div>
                  <p className="whitespace-pre-wrap">{session.contextNotes.trim()}</p>
                </div>
              )}
              {session.closingNotes?.trim() && (
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-amber-400 mb-0.5">Notas de cierre</div>
                  <p className="whitespace-pre-wrap">{session.closingNotes.trim()}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="space-y-1 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 lg:items-start">
        {exercisesWithPlaceholders.map((ex, index) => {
          if (!ex) return null;
          const {
            isSupersetTop, isSupersetBottom, isInSuperset, groupSize, groupPos, isGroupFirst, isGroupLast, groupAllFinished, groupLatestFinishedAt,
          } = supersetGroupInfo(exercises, index);
          const groupBadge       = groupSize === 2 ? 'DUETO' : groupSize === 3 ? 'TRISET' : groupSize >= 4 ? `GIANT SET (${groupSize})` : null;
          const safeSets = Array.isArray(ex.sets) ? ex.sets : [];
          const coachNote     = (ex.notes || '').trim();
          const coachDecision = Array.isArray(ex.decisionAdaptativa) ? ex.decisionAdaptativa.filter(Boolean) : [];
          const hasCoachText  = !!coachNote || coachDecision.length > 0;
          const coachOpen     = hasCoachText && openCoachExIds.has(ex.id);
          const details  = getExerciseDetails(ex.name);
          const exMeta   = getExerciseMeta(ex.name);
          const hasActiveBlock = !!findBlockForExercise({ ...ex, metadata: exMeta }, activeBlocks);
          const prevPerformance = hasActiveBlock ? null : getPreviousPerformance(ex.name, currentEquipment(ex));

          return (
            <div key={ex.id || index} className={`relative pl-4 ${isInSuperset ? 'lg:col-span-2' : ''}`}>
              {isInSuperset && (
                <div className={`absolute left-0 w-1 bg-accent-500 ${isSupersetTop && isSupersetBottom ? "top-0 bottom-0" : isSupersetTop ? "top-1/2 bottom-[-10px]" : "top-[-10px] bottom-1/2"}`}></div>
              )}
              {isInSuperset && (
                <div className="absolute left-[-6px] top-1/2 -translate-y-1/2 w-4 h-4 bg-slate-900 border-2 border-accent-500 rounded-full flex items-center justify-center z-10">
                  <LinkIcon size={8} className="text-accent-500" />
                </div>
              )}

              {isGroupFirst && groupBadge && (
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="bg-accent-900/30 border border-accent-500/40 text-accent-400 text-[10px] uppercase tracking-widest font-bold rounded px-2 py-1">
                    {groupBadge}
                  </span>
                </div>
              )}

              <div className={`bg-slate-800 rounded-xl overflow-hidden border shadow-md transition-all ${isInSuperset ? "border-accent-500/30" : "border-slate-700"} mb-4`}>
                <div className="p-3 bg-slate-900/50 border-b border-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${details.dotBg || 'bg-slate-500'}`} />
                      <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold truncate">
                        {details.label}
                        {isInSuperset && groupPos > 0 && (
                          <span className="text-accent-400"> · SUPERSET {groupPos}/{groupSize}</span>
                        )}
                      </span>
                    </div>
                  <div className="flex items-center shrink-0">
                    {hasCoachText && (
                      <button
                        onClick={() => toggleCoachEx(ex.id)}
                        aria-expanded={coachOpen}
                        aria-label="Texto del Coach"
                        className="relative mr-1 px-2 py-0.5 rounded-full text-[10px] font-bold normal-case tracking-normal text-amber-400 bg-amber-900/30 border border-amber-500/40 before:absolute before:content-[''] before:-inset-x-1.5 before:-inset-y-3"
                      >
                        Coach {coachOpen ? '▾' : '▸'}
                      </button>
                    )}
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => moveExercise(index, -1)}
                        disabled={index === 0}
                        className="p-1.5 rounded text-slate-600 hover:text-accent-400 hover:bg-slate-700 disabled:opacity-30 disabled:hover:text-slate-600 disabled:hover:bg-transparent transition"
                        aria-label="Subir ejercicio"
                      >
                        <ChevronUp size={14} />
                      </button>
                      <button
                        onClick={() => moveExercise(index, 1)}
                        disabled={index === exercises.length - 1}
                        className="p-1.5 rounded text-slate-600 hover:text-accent-400 hover:bg-slate-700 disabled:opacity-30 disabled:hover:text-slate-600 disabled:hover:bg-transparent transition"
                        aria-label="Bajar ejercicio"
                      >
                        <ChevronDown size={14} />
                      </button>
                      <button
                        onClick={() => setExerciseNoteFor(ex.id)}
                        className={`p-1.5 rounded transition ${ex.exerciseNotes?.trim() ? 'text-amber-400 hover:text-amber-300' : 'text-slate-600 hover:text-slate-400'}`}
                        aria-label="Nota del ejercicio"
                      >
                        <StickyNote size={14} />
                      </button>
                      {index < exercises.length - 1 && (
                        <button
                          onClick={() => toggleSuperset(index)}
                          className={`p-1.5 rounded transition ${isSupersetTop ? "text-accent-500 bg-accent-900/20" : "text-slate-600 hover:text-accent-500 hover:bg-slate-700"}`}
                          aria-label="Encadenar con el de abajo (superset)"
                        >
                          <LinkIcon size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => deleteExercise(ex)}
                        className="p-1.5 rounded text-slate-600 hover:text-red-500 hover:bg-slate-700"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  </div>
                  <div className="min-w-0 mt-1">
                      <button
                        onClick={() => exerciseSelector.openToReplace(ex.id)}
                        className="block w-full text-left font-bold text-white text-lg leading-tight line-clamp-2 hover:text-accent-500 transition-colors"
                        title="Cambiar ejercicio"
                      >
                        {ex.name || "Ejercicio desconocido"}
                      </button>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <ImplementSelect name={ex.name} value={ex.equipment} history={history} onChange={(eq) => updateExercise(ex.id, { equipment: eq })} />

                        {/* Rest timer badge */}
                        {isInSuperset && !isLastInSupersetGroup(ex, exercises) ? (
                          <span
                            className="flex items-center gap-1 text-[10px] text-slate-600 bg-slate-900/60 px-2 py-1 rounded border border-slate-800 font-mono italic"
                            title="El descanso corre al final de la ronda"
                          >
                            <Timer size={10} /> descanso al final del superset
                          </span>
                        ) : (
                        <div className="relative group/rest">
                          <button
                            onClick={() => {
                              const presets = [30, 60, 90, 120, 180, 240, 300];
                              const cur = ex.restSeconds ?? 90;
                              const idx = presets.indexOf(cur);
                              const next = presets[(idx + 1) % presets.length];
                              updateExercise(ex.id, { restSeconds: next });
                            }}
                            className="flex items-center gap-1 text-[10px] text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-700 hover:border-accent-500/60 hover:text-accent-400 transition font-mono"
                            title="Toca para cambiar descanso"
                          >
                            <Timer size={10} /> {ex.restSeconds ?? 90}s
                          </button>
                        </div>
                        )}

                        {/* Tag button */}
                        <div className="relative">
                          {(() => {
                            const exMeta = getExerciseMeta(ex.name);
                            const tag = exMeta?.defaultTag;
                            const isImplicit = !tag;
                            const block = activeBlocks.find(b => Array.isArray(b.appliesTo) && b.appliesTo.includes(tag || 'accessory'));
                            return (
                              <>
                                <button
                                  onClick={() => setTagPickerExId(tagPickerExId === ex.id ? null : ex.id)}
                                  className="flex items-center gap-1 text-[10px] px-1.5 py-1 rounded border border-slate-700/50 hover:border-slate-600 transition"
                                >
                                  <BlockColorDot color={isImplicit ? '#475569' : (block?.color || '#64748b')} size={6} />
                                  <span className={isImplicit ? 'text-slate-600 italic' : 'text-slate-500'}>
                                    {tag ? TAG_LABELS[tag] : 'Sin tipo'}
                                  </span>
                                </button>
                                {tagPickerExId === ex.id && (
                                  <TagPicker
                                    value={tag || 'accessory'}
                                    onChange={(newTag) => {
                                      setExerciseTag(ex.name, newTag);
                                      setTagPickerExId(null);
                                    }}
                                    onClose={() => setTagPickerExId(null)}
                                  />
                                )}
                              </>
                            );
                          })()}
                        </div>

                        {/* Measurement button — reps/time, and companion once time is chosen.
                            Manual-entry counterpart of the wizard's auto-detect notices: an
                            exercise added by hand in a free session has no _rawReps signal to
                            detect from, so this is the only path to configure it there. */}
                        <div className={`relative ${!getMeasurement(ex.name) && repsHistoryNames.has(normalizeExerciseName(ex.name)) ? 'hidden' : ''}`}>
                          {(() => {
                            const measurement = getMeasurement(ex.name);
                            return (
                              <>
                                <button
                                  onClick={() => setMeasurementPickerExId(measurementPickerExId === ex.id ? null : ex.id)}
                                  className="flex items-center gap-1 text-[10px] px-1.5 py-1 rounded border border-slate-700/50 hover:border-slate-600 transition"
                                >
                                  <span className={!measurement ? 'text-slate-600 italic' : 'text-slate-500'}>
                                    {measurement ? MEASUREMENT_LABELS[measurement] : 'medición?'}
                                  </span>
                                </button>
                                {measurementPickerExId === ex.id && (
                                  <TagPicker
                                    value={measurement || 'reps'}
                                    onChange={(newMeasurement) => {
                                      setExerciseMeasurement(ex.name, newMeasurement);
                                      setMeasurementPickerExId(null);
                                      if (newMeasurement === 'time') {
                                        setCompanionPickerExId(ex.id);
                                      }
                                    }}
                                    onClose={() => setMeasurementPickerExId(null)}
                                    options={MEASUREMENT_OPTIONS}
                                    labels={MEASUREMENT_LABELS}
                                    descriptions={MEASUREMENT_DESCRIPTIONS}
                                    title="Medición"
                                  />
                                )}
                                {companionPickerExId === ex.id && (
                                  <TagPicker
                                    value={getCompanion(ex.name) || 'difficulty'}
                                    onChange={(newCompanion) => {
                                      setExerciseCompanion(ex.name, newCompanion);
                                      setCompanionPickerExId(null);
                                    }}
                                    onClose={() => setCompanionPickerExId(null)}
                                    options={COMPANION_OPTIONS}
                                    labels={COMPANION_LABELS}
                                    descriptions={COMPANION_DESCRIPTIONS}
                                    title="Compañero"
                                  />
                                )}
                              </>
                            );
                          })()}
                        </div>

                        {(() => {
                          const consistentTarget = getConsistentTargetSeconds(ex.sets);
                          if (consistentTarget == null) return null;
                          return (
                            <span className="flex items-center gap-1 text-[10px] text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-700 font-mono">
                              objetivo {formatSeconds(consistentTarget)}
                            </span>
                          );
                        })()}

                        {hasPlannedSets(planAsSets(ex)) && (
                          <button
                            onClick={() => toggleObjEx(ex.id)}
                            aria-expanded={openObjExIds.has(ex.id)}
                            aria-label="Objetivo por serie"
                            className="relative flex items-center gap-1 text-[10px] font-bold text-sky-400 bg-sky-900/20 px-2 py-1 rounded border border-sky-500/30 before:absolute before:content-[''] before:-inset-x-1 before:-inset-y-2"
                          >
                            Objetivo {openObjExIds.has(ex.id) ? '▾' : '▸'}
                          </button>
                        )}

                        {prevPerformance && (
                          <button
                            onClick={() => setSelectedExHistory(ex.name)}
                            className="flex items-center gap-1 text-[10px] text-sky-400 bg-sky-900/20 px-1.5 py-0.5 rounded border border-sky-500/30 hover:bg-sky-900/40 transition mt-1"
                          >
                            <BarChart2 size={10} /> {prevPerformance}
                          </button>
                        )}
                      </div>
                      {openObjExIds.has(ex.id) && hasPlannedSets(planAsSets(ex)) && (
                        <div className="mt-2 rounded-lg border border-sky-500/30 bg-sky-950/30 px-2.5 py-2 text-[12px] leading-relaxed text-sky-100 space-y-0.5">
                          {summarizePlannedSets(planAsSets(ex)).map((g, gi) => (
                            <div key={gi} className="flex gap-2">
                              <span className="w-12 shrink-0 font-bold text-sky-300">{g.label}</span>
                              <span className="tabular-nums">{g.text}{g.count > 1 ? <span className="text-sky-400/70"> (×{g.count})</span> : null}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                </div>

                {coachOpen && (
                  <div className="px-3 py-2.5 bg-amber-950/20 border-b border-amber-500/20 text-[13px] leading-relaxed text-slate-200 space-y-2">
                    {coachNote && (
                      <div>
                        <div className="text-[10px] uppercase tracking-widest font-bold text-amber-400 mb-0.5">Nota del Coach</div>
                        <p className="whitespace-pre-wrap">{coachNote}</p>
                      </div>
                    )}
                    {coachDecision.length > 0 && (
                      <div>
                        <div className="text-[10px] uppercase tracking-widest font-bold text-amber-400 mb-0.5">Decisión adaptativa</div>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {coachDecision.map((d, di) => <li key={di}>{d}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-1">
                  {safeSets.map((s, i) => {
                    if (!s) return null;
                    const isTimed = getMeasurement(ex.name) === 'time';
                    if (isTimed) {
                      return (
                        <TimedSetRow
                          key={`${i}-${safeSets.length}`}
                          set={s}
                          setIndex={i + 1}
                          exerciseId={ex.id}
                          exerciseName={ex.name}
                          companion={getCompanion(ex.name)}
                          timedMode={isMaxPlan(s.planned?.reps) ? 'stopwatch' : (getTimedMode(ex.name) || (Number(s.targetSeconds) > 0 ? 'timer' : 'stopwatch'))}
                          getHistorySeconds={() => lastLoggedSeconds(history, ex.name, currentEquipment(ex))}
                          onTimedModeChange={(m) => setExerciseTimedMode(ex.name, m)}
                          onToggleCompleted={() => completeTimedSet(ex, i)}
                          onUpdateField={(field, value) => updateSet(ex.id, i, field, value)}
                          onCycleType={() => cycleSetType(ex.id, i)}
                          onDelete={() => deleteSet(ex, i)}
                          onSaveNote={(text) => updateSet(ex.id, i, 'notes', text)}
                        />
                      );
                    }
                    return (
                      <SetRow
                        key={i}
                        set={s}
                        setIndex={i + 1}
                        onToggleCompleted={() => completeSet(ex, i)}
                        onTapField={(field) => keypad.openFor(ex.id, i, field, s)}
                        onCycleType={() => cycleSetType(ex.id, i)}
                        onDelete={() => deleteSet(ex, i)}
                        onSaveNote={(text) => updateSet(ex.id, i, 'notes', text)}
                        barUnit={barUnit}
                      />
                    );
                  })}
                  <button
                    onClick={() => addSet(ex.id)}
                    className="w-full h-10 flex items-center justify-center gap-1 text-slate-500 hover:text-accent-400 hover:bg-slate-900/50 transition-colors text-xs font-bold uppercase tracking-wider"
                  >
                    <Plus size={13} /> Serie
                  </button>
                </div>

                {!ex.supersetId && (
                  <button
                    onClick={() => finishExercise(ex.id)}
                    className={`w-full h-9 flex items-center justify-center gap-1.5 border-t transition-colors text-xs font-bold uppercase tracking-wider ${
                      ex.finishedAt
                        ? 'border-emerald-900/40 bg-emerald-900/10 text-emerald-400 hover:bg-emerald-900/20'
                        : 'border-slate-900/80 text-slate-500 hover:text-slate-300 hover:bg-slate-900/50'
                    }`}
                  >
                    <Check size={13} />
                    {ex.finishedAt
                      ? (session?.startTime
                          ? `${Math.round((new Date(ex.finishedAt) - new Date(session.startTime)) / 60000)} min`
                          : 'Finalizado')
                      : 'Finalizar ejercicio'}
                  </button>
                )}
                {ex.supersetId && isGroupLast && (
                  <button
                    onClick={() => finishGroup(ex.supersetId)}
                    className={`w-full h-9 flex items-center justify-center gap-1.5 border-t transition-colors text-xs font-bold uppercase tracking-wider ${
                      groupAllFinished
                        ? 'border-emerald-900/40 bg-emerald-900/10 text-emerald-400 hover:bg-emerald-900/20'
                        : 'border-slate-900/80 text-slate-500 hover:text-slate-300 hover:bg-slate-900/50'
                    }`}
                  >
                    <Check size={13} />
                    {groupAllFinished
                      ? (session?.startTime
                          ? `${Math.round((new Date(groupLatestFinishedAt) - new Date(session.startTime)) / 60000)} min`
                          : 'Finalizado')
                      : 'Finalizar superset'}
                  </button>
                )}
                {((!ex.supersetId && ex.finishedAt) || (ex.supersetId && isGroupLast && groupAllFinished)) && (
                  <div className="h-0.5 bg-emerald-500" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-2">
        <button
          onClick={exerciseSelector.openToAdd}
          className="w-full py-3 bg-slate-800 text-slate-300 rounded-lg font-bold text-sm uppercase border border-slate-700 hover:bg-slate-700 transition"
        >
          + Ejercicio
        </button>
        <button
          onClick={finish.openModal}
          className="w-full py-3 bg-accent-600 text-black rounded-lg font-bold text-sm uppercase shadow-lg shadow-accent-900/20 hover:bg-accent-500 transition"
        >
          Finalizar sesión
        </button>
      </div>

      <div className="h-16"></div>

      {showCreateBlockModal && (
        <BlockCreateModal
          open={showCreateBlockModal}
          onClose={() => setShowCreateBlockModal(false)}
          onCreated={() => {
            setShowCreateBlockModal(false);
            refreshBlocks();
          }}
        />
      )}

      {exerciseNoteFor && (() => {
        const noteEx = exercises.find(e => e.id === exerciseNoteFor);
        if (!noteEx) return null;
        return (
          <NoteModal
            open
            onClose={() => setExerciseNoteFor(null)}
            initialText={noteEx.exerciseNotes || ''}
            title={`Nota — ${noteEx.name}`}
            onSave={(text) => {
              updateExercise(exerciseNoteFor, { exerciseNotes: text });
              setExerciseNoteFor(null);
            }}
          />
        );
      })()}

      {/* Custom Keypad */}
      {keypad.open && keypad.target && (
        <CustomNumPad
          open={keypad.open}
          onClose={keypad.close}
          set={keypad.target.set}
          exerciseName={keypad.target.exercise.name}
          equipment={keypad.target.exercise.equipment ?? null}
          exerciseMeta={null}
          globalOverrides={globalIncrementOverrides}
          activeField={keypad.activeField}
          setIndex={keypad.setIndex + 1}
          prevSet={keypad.target.prevSet}
          onChange={keypad.change}
          onSave={keypad.close}
          onNext={keypad.advance}
          onSwitchField={keypad.switchField}
        />
      )}
    </div>
  );
}
