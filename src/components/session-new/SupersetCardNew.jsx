import { useState } from 'react';
import { Link as LinkIcon, Check } from 'lucide-react';
import { CurrentSet } from './CurrentSet';
import { LoadDrawing } from './LoadDrawing';
import { ExerciseInfo, ExerciseSheets } from './ExerciseInfo';
import { MemberSetsSheet } from './MemberSetsSheet';
import { TimedBlock } from './TimedBlock';
import { RestRow } from './RestRow';
import { timedTime } from './TimedSetListNew';
import { SecondsNumPad } from '../keypad/SecondsNumPad';
import { getMeasurement } from '../../constants/exerciseMetadata';
import { shownValue, shownWeight, clock } from './format';
import { firstPendingSetIndex, groupTurn, groupRoundInfo, turnAfterCompleting } from '../../utils/sessionProgress';
import { currentEquipment } from '../../utils/exerciseVariant';
import { FinishedState, ReopenButton } from './DoneMarks';
import { timedHoldOfExercise } from '../../utils/timedSetTimerStorage';

const LETTERS = 'ABCDEFGH';
export const groupName = (n) => (n === 2 ? 'DUETO' : n === 3 ? 'TRÍO' : 'SUPERSET');

// «7,5×15»: peso × reps en línea; sin peso «10 reps» (sin «×»); peso corporal con lastre «PC+10×8»; solo peso, o raya.
const inline = (set, equipment) => {
  const w = shownValue(set, 'weight'); const r = shownValue(set, 'reps');
  const load = w ? (equipment === 'bodyweight' ? `PC+${w.text}` : w.text) : null;
  return load ? (r ? `${load}×${r.text}` : load) : r ? `${r.text} reps` : '—';
};

// Superset en curso como UNA tarjeta: «DUETO / TRÍO · ronda N de M» con cadena y ⋯, el ejercicio que toca (letra, nombre, carga y peso grande),
// HECHA · SIGUE B, y una fila por ejercicio con sus series en línea (hecha con ✓ —tocarlo la desmarca—, la actual subrayada en volt, las próximas tenues).
// Tocar la fila de un miembro abre su hoja de series (nombre, series en lista, + Serie): no existe «abrirlo suelto» fuera del grupo.
// Todo sale de los miembros (enriquecidos con sus sugeridos) y de las reglas de utils/sessionProgress. El descanso sigue siendo el del último del grupo.
// `onJoinNext` (o null): suma al grupo el ejercicio de justo debajo (toggleSuperset sobre el último miembro); solo si hay uno libre debajo.
export function SupersetCardNew({ members, firstIndex, history, actions, barUnit, inventory, barWeight, onJoinNext = null }) {
  const [menu, setMenu] = useState(false);
  const [settings, setSettings] = useState(false);
  const [sheetId, setSheetId] = useState(null); // el miembro cuya hoja de series está abierta
  const [timePad, setTimePad] = useState(null); // { member, i }: teclado de segundos de una serie de tiempo (registrar un tiempo sin el reloj)
  // Un grupo ya finalizado no tiene turno; si le quedó un reloj corriendo, ese miembro se sigue mostrando para poder detenerlo.
  const held = members.find((m) => m.finishedAt && timedHoldOfExercise(m.id));
  const due = held || groupTurn(members);
  const target = due || members[members.length - 1];
  const { round, rounds } = groupRoundInfo(members);
  const cur = due ? firstPendingSetIndex(due) : -1;
  const curSet = due ? due.sets[cur] : null;
  const dueTimed = !!due && getMeasurement(due.name) === 'time';
  const canComplete = !!curSet && !!(shownValue(curSet, 'weight') ?? shownValue(curSet, 'reps'));
  const next = due ? turnAfterCompleting(members, due.id, cur) : null;
  const nextLetter = next ? LETTERS[members.findIndex((m) => m.id === next.id)] : null;
  const last = members[members.length - 1];
  const lastLetter = LETTERS[members.length - 1];
  const allFinished = members.every((m) => m.finishedAt);
  const supersetId = members[0].supersetId;

  return (
    <section data-open-card className="scroll-mt-24 rounded-2xl bg-ic-surface px-3.5 pt-3 pb-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold tracking-[0.14em] text-ic-muted">{groupName(members.length)} <span className="font-medium tracking-normal text-ic-faint">· ronda {round} de {rounds}</span></span>
        <span className="flex -mr-2">
          <button type="button" onClick={() => actions.toggleSuperset(firstIndex)} aria-label="Separar superset" className="h-11 w-11 flex items-center justify-center text-volt"><LinkIcon size={20} /></button>
          <button type="button" onClick={() => setMenu(true)} aria-label="Más opciones" className="h-11 w-11 flex items-center justify-center text-ic-muted text-[22px] leading-none">⋯</button>
        </span>
      </div>

      <div className="mt-1 flex items-center gap-2">
        <span className="w-[22px] h-[22px] rounded-[5px] bg-ic-line text-ic-text inline-flex items-center justify-center text-[11px] font-bold shrink-0">{LETTERS[members.findIndex((m) => m.id === target.id)]}</span>
        <h2 className="min-w-0 font-cond font-extrabold text-[30px] leading-none uppercase break-words">{target.name || 'Ejercicio'}</h2>
      </div>
      <ExerciseInfo exercise={target} onOpenSettings={() => setSettings(true)} withRest={false} />

      {dueTimed && <><TimedBlock exercise={due} cur={cur} history={history} actions={actions} doneLabel={nextLetter ? `HECHA · SIGUE ${nextLetter}` : 'HECHA'} /><RestRow /></>}
      {due && !dueTimed && (
        <>
          <CurrentSet
            set={curSet} index={cur + 1} onEdit={(field) => actions.editSet(due, cur, curSet, field)}
            added={currentEquipment(due) === 'bodyweight'}
            drawing={<LoadDrawing name={due.name} equipment={currentEquipment(due)} weight={shownWeight(curSet)} barUnit={barUnit} inventory={inventory} barWeight={barWeight} />}
          />
          <button
            type="button" disabled={!canComplete}
            onClick={() => { if (canComplete) actions.completeSet(due, cur); }}
            className={`mt-2.5 h-[54px] w-full rounded-[27px] font-cond font-extrabold text-[22px] tracking-[0.06em] ${canComplete ? 'bg-volt text-on-volt' : 'bg-ic-line text-ic-faint cursor-not-allowed'}`}
          >
            {nextLetter ? `HECHA · SIGUE ${nextLetter}` : 'HECHA'}
          </button>
          <RestRow />
        </>
      )}

      <div className="mt-1.5">
        {members.map((m, mi) => {
          const isDue = due && m.id === due.id; const mc = firstPendingSetIndex(m); const mTimed = getMeasurement(m.name) === 'time';
          return (
            <div key={m.id} className={`mt-1.5 px-2.5 py-2 rounded-xl ${isDue ? 'bg-ic-bg' : ''}`}>
              <button type="button" onClick={() => setSheetId(m.id)} aria-label={`Series de ${m.name}`} className={`w-full min-h-[44px] -my-1 flex items-center gap-2 text-left text-[13px] font-bold ${isDue ? 'text-ic-text' : 'text-ic-muted'}`}>
                <span className="w-[22px] h-[22px] rounded-[5px] bg-ic-line text-ic-text inline-flex items-center justify-center text-[11px] font-bold">{LETTERS[mi]}</span>
                <span className="flex-1 min-w-0">{m.name}</span>
                <span aria-hidden="true" className="text-ic-faint text-base">›</span>
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 pl-[30px]">
                {m.sets.map((s, i) => (s ? (
                  <span key={i} className="inline-flex items-center">
                    <button
                      type="button" onClick={() => (mTimed ? setTimePad({ member: m, i }) : actions.editSet(m, i, s))} aria-label={`Editar ${m.name} serie ${i + 1}`}
                      className={`min-h-[44px] font-cond font-extrabold text-[18px] ${s.completed ? 'text-ic-muted' : (isDue && i === mc) ? 'text-ic-text border-b-2 border-volt' : 'text-ic-faint'}`}
                    >
                      {mTimed ? timedTime(s) : inline(s, m.equipment)}
                    </button>
                    {s.completed && (
                      <button type="button" onClick={() => (mTimed ? actions.completeTimedSet(m, i) : actions.completeSet(m, i))} aria-label="Desmarcar" className="h-11 w-7 flex items-center justify-center text-ic-muted"><Check size={15} strokeWidth={3} /></button>
                    )}
                  </span>
                ) : null))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2.5 text-[13px] text-ic-faint">Descanso al terminar {lastLetter} · {clock(last.restSeconds ?? 90)}</div>
      {allFinished && members.some((m) => firstPendingSetIndex(m) >= 0) ? (
        <div className="mt-2 grid grid-cols-2 gap-2"><ReopenButton onClick={() => actions.finishGroup(supersetId)} /><FinishedState /></div>
      ) : (
        <div className="mt-2 grid grid-cols-1">
          {allFinished ? <FinishedState /> : (
            <button type="button" onClick={() => actions.finishGroup(supersetId)} className="h-11 rounded-xl border-[1.5px] border-ic-line text-ic-muted text-sm font-semibold">Finalizar superset</button>
          )}
        </div>
      )}

      {timePad && timePad.member.sets[timePad.i] && (
        <SecondsNumPad open onClose={() => setTimePad(null)} initialValue={timePad.member.sets[timePad.i].seconds} setIndex={timePad.i + 1} onSave={(val) => actions.updateSet(timePad.member.id, timePad.i, 'seconds', val)} />
      )}
      {sheetId && members.find((m) => m.id === sheetId) && (
        <MemberSetsSheet member={members.find((m) => m.id === sheetId)} actions={actions} onClose={() => setSheetId(null)} />
      )}
      <ExerciseSheets exercise={target} history={history} actions={actions} menu={menu} setMenu={setMenu} settings={settings} setSettings={setSettings} onJoinNext={onJoinNext} />
    </section>
  );
}
