import { useState } from 'react';
import { clock } from './format';
import { getExerciseMeta } from '../../constants/exerciseMetadata';
import { TAG_LABELS } from '../../constants/blockTemplates';
import { currentEquipment, EQUIPMENT_LABEL_ES } from '../../utils/exerciseVariant';
import { hasPlannedSets, summarizePlannedSets } from '../../utils/plannedSets';
import { planAsSets } from '../../utils/coachPlan';
import { getConsistentTargetSeconds } from '../../utils/sessionFlow';
import { formatSeconds } from '../../utils/formatters';
import { ExerciseMenuSheet } from './ExerciseMenuSheet';
import { ExerciseSettingsSheet } from './ExerciseSettingsSheet';
import { NoteModal } from '../session/NoteModal';

const Chip = ({ children, open, onClick, label }) => (
  <button type="button" onClick={onClick} aria-expanded={open} aria-label={label} className="h-8 px-3 rounded-2xl border-[1.5px] border-ic-line text-ic-muted text-[13px] font-semibold">
    {children} {open ? '▾' : '▸'}
  </button>
);

// Línea gris «Barra · 5:00 · Principal» + chips Coach ▸ / Objetivo ▸ y lo que despliegan. `withRest` = false en la tarjeta de superset
// (el descanso es del grupo: «Descanso al terminar C · 1:30» al pie).
export function ExerciseInfo({ exercise, onOpenSettings, withRest = true }) {
  const [coachOpen, setCoachOpen] = useState(false);
  const [objOpen, setObjOpen] = useState(false);
  const coachNote = (exercise.notes || '').trim();
  const coachDecision = Array.isArray(exercise.decisionAdaptativa) ? exercise.decisionAdaptativa.filter(Boolean) : [];
  const hasCoach = !!coachNote || coachDecision.length > 0;
  const planned = hasPlannedSets(planAsSets(exercise));
  const tag = getExerciseMeta(exercise.name)?.defaultTag;
  const eq = currentEquipment(exercise);
  const eqLabel = eq ? (EQUIPMENT_LABEL_ES[eq] || eq) : 'Sin definir';
  const target = getConsistentTargetSeconds(exercise.sets);
  const line = [eqLabel.charAt(0).toUpperCase() + eqLabel.slice(1), withRest ? clock(exercise.restSeconds ?? 90) : null, tag ? TAG_LABELS[tag] : 'Sin tipo', target != null ? `objetivo ${formatSeconds(target)}` : null].filter(Boolean).join(' · ');
  return (
    <>
      <div className="mt-0.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onOpenSettings} aria-label={line} className="min-h-[32px] text-left text-[13px] font-medium text-ic-muted">{line}</button>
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
    </>
  );
}

// ⋯ y sus hojas (menú, implemento/descanso/tipo, nota del ejercicio) de UN ejercicio. El estado de abierto vive en quien dibuja el ⋯.
export function ExerciseSheets({ exercise, history, actions, menu, setMenu, settings, setSettings, onJoinNext }) {
  const [noteOpen, setNoteOpen] = useState(false);
  return (
    <>
      {menu && (
        <ExerciseMenuSheet
          exercise={exercise} onClose={() => setMenu(false)}
          onNote={() => setNoteOpen(true)} onReplace={() => actions.replaceExercise(exercise.id)}
          onSettings={() => setSettings(true)} onDelete={() => actions.deleteExercise(exercise)}
          onJoinNext={onJoinNext}
        />
      )}
      {settings && <ExerciseSettingsSheet exercise={exercise} history={history} actions={actions} onClose={() => setSettings(false)} />}
      {noteOpen && (
        <NoteModal open onClose={() => setNoteOpen(false)} initialText={exercise.exerciseNotes || ''} title={`Nota — ${exercise.name}`} onSave={(text) => actions.updateExercise(exercise.id, { exerciseNotes: text })} />
      )}
    </>
  );
}
