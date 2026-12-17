import { useState } from 'react';
import { Link as LinkIcon } from 'lucide-react';
import { TimedSetRow } from '../session/TimedSetRow';
import { NoteModal } from '../session/NoteModal';
import { SetListNew } from './SetListNew';
import { ExerciseMenuSheet } from './ExerciseMenuSheet';
import { ExerciseSettingsSheet } from './ExerciseSettingsSheet';
import { shownValue, typeBadge, clock } from './format';
import { firstPendingSetIndex } from '../../utils/sessionProgress';
import { getExerciseMeta, getMeasurement, getCompanion, getTimedMode } from '../../constants/exerciseMetadata';
import { TAG_LABELS } from '../../constants/blockTemplates';
import { lastLoggedSeconds } from '../../utils/exerciseHistoryLines';
import { currentEquipment, EQUIPMENT_LABEL_ES } from '../../utils/exerciseVariant';
import { isMaxPlan } from '../../utils/timedPlan';
import { hasPlannedSets, summarizePlannedSets } from '../../utils/plannedSets';
import { planAsSets } from '../../utils/coachPlan';
import { getConsistentTargetSeconds } from '../../utils/sessionFlow';
import { formatSeconds } from '../../utils/formatters';

// Serie actual en grande: peso enorme + × reps @rpe + insignia del tipo. Tocar las cifras abre el teclado actual.
// Sin peso numérico (peso corporal, «PC+12,5»…) la cifra grande son las reps. Siempre en blanco (sugerida o escrita): HECHA registra ese valor.
// Serie vacía (sin peso, reps ni sugerido): raya tenue. Sin dibujo de la carga todavía (Z1-C).
function CurrentSet({ set, index, onEdit }) {
  const w = shownValue(set, 'weight'); const r = shownValue(set, 'reps'); const rpe = shownValue(set, 'rpe');
  const badge = typeBadge(set.type);
  const big = w ?? r;
  return (
    <div className="mt-2.5 flex flex-col items-start">
      {badge && <span className={`w-6 h-6 rounded-[5px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${badge.cls}`}>{badge.label}</span>}
      <button type="button" onClick={() => onEdit('weight')} aria-label={`Editar serie ${index}`} className="text-left">
        <span className={`block font-cond font-extrabold text-[80px] leading-[0.9] ${big ? 'text-ic-text' : 'text-ic-faint'}`}>{big ? big.text : '—'}</span>
      </button>
      <button type="button" onClick={() => onEdit(w ? 'reps' : 'rpe')} aria-label={`Editar reps de la serie ${index}`} className="text-left font-cond font-extrabold text-[30px] leading-none">
        {w && <span>× {r ? r.text : '—'}</span>}
        {!w && r && <span className="text-ic-muted text-[22px]">reps</span>}
        {rpe && <span className="ml-2 text-ic-muted font-semibold text-[22px]">@{rpe.text}</span>}
      </button>
    </div>
  );
}

const Chip = ({ children, open, onClick, label }) => (
  <button type="button" onClick={onClick} aria-expanded={open} aria-label={label} className="h-8 px-3 rounded-2xl border-[1.5px] border-ic-line text-ic-muted text-[13px] font-semibold">
    {children} {open ? '▾' : '▸'}
  </button>
);

// Tarjeta del ejercicio abierto (ejercicio suelto o miembro de superset de a uno; el grupo como tarjeta única llega en Z1-C).
export function ExerciseCardNew({ exercise, index, count, history, actions }) {
  const [menu, setMenu] = useState(false);
  const [settings, setSettings] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [objOpen, setObjOpen] = useState(false);

  const isTimed = getMeasurement(exercise.name) === 'time';
  const cur = firstPendingSetIndex(exercise);
  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  const curSet = cur >= 0 ? sets[cur] : null;
  // HECHA solo con algo que registrar: peso, reps o un sugerido (placeholder). Solo de la vista: no cambia qué se guarda.
  const canComplete = !!curSet && !!(shownValue(curSet, 'weight') ?? shownValue(curSet, 'reps'));

  const coachNote = (exercise.notes || '').trim();
  const coachDecision = Array.isArray(exercise.decisionAdaptativa) ? exercise.decisionAdaptativa.filter(Boolean) : [];
  const hasCoach = !!coachNote || coachDecision.length > 0;
  const planned = hasPlannedSets(planAsSets(exercise));
  const tag = getExerciseMeta(exercise.name)?.defaultTag;
  const eq = currentEquipment(exercise);
  const eqLabel = eq ? (EQUIPMENT_LABEL_ES[eq] || eq) : 'Sin definir';
  const target = getConsistentTargetSeconds(exercise.sets);
  const line = [eqLabel.charAt(0).toUpperCase() + eqLabel.slice(1), clock(exercise.restSeconds ?? 90), tag ? TAG_LABELS[tag] : 'Sin tipo', target != null ? `objetivo ${formatSeconds(target)}` : null].filter(Boolean).join(' · ');

  return (
    <section className="mt-3.5 rounded-2xl bg-ic-surface px-3.5 pt-3.5 pb-2">
      <div className="flex items-center justify-between">
        <h2 className="font-cond font-extrabold text-4xl leading-none uppercase break-words min-w-0">{exercise.name || 'Ejercicio'}</h2>
        <div className="flex shrink-0 -mr-2">
          {index < count - 1 && (
            <button type="button" onClick={() => actions.toggleSuperset(index)} aria-label="Encadenar con el de abajo (superset)" className={`h-11 w-11 flex items-center justify-center ${exercise.supersetId ? 'text-volt' : 'text-ic-muted'}`}>
              <LinkIcon size={20} />
            </button>
          )}
          <button type="button" onClick={() => setMenu(true)} aria-label="Más opciones" className="h-11 w-11 flex items-center justify-center text-ic-muted text-[22px] leading-none">⋯</button>
        </div>
      </div>

      <div className="mt-0.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setSettings(true)} aria-label={line} className="min-h-[32px] text-left text-[13px] font-medium text-ic-muted">{line}</button>
        {hasCoach && <Chip open={coachOpen} onClick={() => setCoachOpen((o) => !o)} label="Texto del Coach">Coach</Chip>}
        {planned && <Chip open={objOpen} onClick={() => setObjOpen((o) => !o)} label="Objetivo por serie">Objetivo</Chip>}
      </div>

      {coachOpen && hasCoach && (
        <div className="mt-2 rounded-xl border border-ic-line px-3 py-2.5 text-[13px] leading-relaxed space-y-2">
          {coachNote && (<div><div className="text-[11px] uppercase tracking-widest font-bold text-ic-muted mb-0.5">Nota del Coach</div><p className="whitespace-pre-wrap">{coachNote}</p></div>)}
          {coachDecision.length > 0 && (<div><div className="text-[11px] uppercase tracking-widest font-bold text-ic-muted mb-0.5">Decisión adaptativa</div><ul className="list-disc pl-4 space-y-0.5">{coachDecision.map((d, i) => <li key={i}>{d}</li>)}</ul></div>)}
        </div>
      )}
      {objOpen && planned && (
        <div className="mt-2 rounded-xl border border-ic-line px-3 py-2.5 text-[13px] leading-relaxed space-y-0.5">
          {summarizePlannedSets(planAsSets(exercise)).map((g, i) => (
            <div key={i} className="flex gap-2"><span className="w-12 shrink-0 font-bold text-ic-muted">{g.label}</span><span className="tabular-nums">{g.text}{g.count > 1 ? <span className="text-ic-muted"> (×{g.count})</span> : null}</span></div>
          ))}
        </div>
      )}

      {isTimed ? (
        <div className="mt-2">
          {sets.map((s, i) => (s ? (
            <TimedSetRow
              key={`${i}-${sets.length}`}
              set={s} setIndex={i + 1} exerciseId={exercise.id} exerciseName={exercise.name}
              companion={getCompanion(exercise.name)}
              timedMode={isMaxPlan(s.planned?.reps) ? 'stopwatch' : (getTimedMode(exercise.name) || (Number(s.targetSeconds) > 0 ? 'timer' : 'stopwatch'))}
              getHistorySeconds={() => lastLoggedSeconds(history, exercise.name, currentEquipment(exercise))}
              onTimedModeChange={(m) => actions.setExerciseTimedMode(exercise.name, m)}
              onToggleCompleted={() => actions.completeTimedSet(exercise, i)}
              onUpdateField={(field, value) => actions.updateSet(exercise.id, i, field, value)}
              onCycleType={() => actions.cycleSetType(exercise.id, i)}
              onDelete={() => actions.deleteSet(exercise, i)}
              onSaveNote={(text) => actions.updateSet(exercise.id, i, 'notes', text)}
            />
          ) : null))}
        </div>
      ) : (
        <>
          {cur >= 0 && (
            <>
              <CurrentSet set={sets[cur]} index={cur + 1} onEdit={(field) => actions.editSet(exercise, cur, sets[cur], field)} />
              <button
                type="button" disabled={!canComplete}
                onClick={() => { if (canComplete) actions.completeSet(exercise, cur); }}
                className={`mt-2.5 h-[54px] w-full rounded-[27px] font-cond font-extrabold text-[22px] tracking-[0.08em] ${canComplete ? 'bg-volt text-on-volt' : 'bg-ic-line text-ic-faint cursor-not-allowed'}`}
              >
                HECHA
              </button>
            </>
          )}
          <SetListNew exercise={exercise} currentIndex={cur} actions={actions} />
        </>
      )}

      <div className="grid grid-cols-2 gap-2 mt-2">
        <button type="button" onClick={() => actions.addSet(exercise.id)} className="h-11 rounded-xl border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Serie</button>
        <button type="button" onClick={() => actions.finishExercise(exercise.id)} className="h-11 rounded-xl border-[1.5px] border-ic-line text-ic-muted text-sm font-semibold">
          {exercise.finishedAt ? 'Finalizado' : 'Finalizar ejercicio'}
        </button>
      </div>
      <div className="h-2" />

      {menu && (
        <ExerciseMenuSheet
          exercise={exercise} onClose={() => setMenu(false)}
          onNote={() => setNoteOpen(true)} onReplace={() => actions.replaceExercise(exercise.id)}
          onSettings={() => setSettings(true)} onDelete={() => actions.deleteExercise(exercise)}
        />
      )}
      {settings && <ExerciseSettingsSheet exercise={exercise} history={history} actions={actions} onClose={() => setSettings(false)} />}
      {noteOpen && (
        <NoteModal open onClose={() => setNoteOpen(false)} initialText={exercise.exerciseNotes || ''} title={`Nota — ${exercise.name}`} onSave={(text) => actions.updateExercise(exercise.id, { exerciseNotes: text })} />
      )}
    </section>
  );
}
