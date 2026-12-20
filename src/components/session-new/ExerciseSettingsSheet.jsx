import { useState } from 'react';
import { Sheet } from './Sheet';
import { ChipRow } from './ChipRow';
import { TAG_OPTIONS, TAG_LABELS } from '../../constants/blockTemplates';
import { EQUIPMENT_TYPES } from '../../constants/gymConstants';
import { getExerciseMeta, getMeasurement, getCompanion } from '../../constants/exerciseMetadata';
import { offeredImplements } from '../../utils/exerciseVariant';
import { clock } from './format';
import { SecondsNumPad } from '../keypad/SecondsNumPad';

// «Implemento, descanso y tipo»: implemento, descanso, tipo, medición (reps/tiempo) y, con medición = tiempo, el compañero. Implemento, tipo, medición y
// compañero son CHIPS de un toque (sin selectores ni hojas aparte). Toda escritura pasa por el hook (updateExercise / setExerciseTag / Measurement / Companion).
// Implemento: solo los que la variante ofrece (offeredImplements, el criterio de fitImplement); si no ofrece ninguno, todos. Tipo: tocar el activo lo deja sin tipo.
// Descanso: stepper de ±30 s con piso de 0:15 y techo de 10:00; tocar el tiempo abre el teclado de segundos para escribirlo (también dentro de [0:15, 10:00]).
export const REST_MIN = 15;
export const REST_MAX = 600;
export const REST_STEP = 30;
export const clampRest = (n) => Math.min(REST_MAX, Math.max(REST_MIN, Math.round(Number(n) || 0)));
const TAG_CHIPS = TAG_OPTIONS.map((value) => ({ value, label: TAG_LABELS[value] }));
const MEASUREMENT_CHIPS = [{ value: 'reps', label: 'Reps' }, { value: 'time', label: 'Tiempo' }];
const COMPANION_CHIPS = [{ value: 'difficulty', label: 'Dificultad' }, { value: 'hr', label: 'FC' }];

export function ExerciseSettingsSheet({ exercise, history, actions, onClose }) {
  const [restPad, setRestPad] = useState(false);
  const meta = getExerciseMeta(exercise.name);
  const tag = meta?.defaultTag;
  const measurement = getMeasurement(exercise.name);
  const rest = exercise.restSeconds ?? 90;
  const offered = offeredImplements(exercise.name, history);
  const equipmentChips = (offered.length ? EQUIPMENT_TYPES.filter((e) => offered.includes(e.id)) : EQUIPMENT_TYPES).map((e) => ({ value: e.id, label: e.label }));
  const setRest = (n) => actions.updateExercise(exercise.id, { restSeconds: clampRest(n) });
  return (
    <Sheet title="Implemento, descanso y tipo" onClose={onClose} label="Implemento, descanso y tipo">
      <ChipRow title="Implemento" options={equipmentChips} value={exercise.equipment} onPick={(eq) => { if (eq !== exercise.equipment) actions.updateExercise(exercise.id, { equipment: eq }); }} />
      <div className="py-3 border-b border-ic-line">
        <div className="text-[17px] mb-1">Descanso</div>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setRest(rest - REST_STEP)} disabled={rest <= REST_MIN} aria-label="Menos 30 segundos" className="h-12 min-w-[72px] rounded-full border-[1.5px] border-ic-line text-ic-text font-cond font-extrabold text-xl disabled:opacity-30">−30</button>
          <button type="button" onClick={() => setRestPad(true)} aria-label={`Descanso ${clock(rest)}`} className="flex-1 min-h-[56px] font-cond font-extrabold text-[48px] leading-none text-ic-text tabular-nums">{clock(rest)}</button>
          <button type="button" onClick={() => setRest(rest + REST_STEP)} disabled={rest >= REST_MAX} aria-label="Más 30 segundos" className="h-12 min-w-[72px] rounded-full border-[1.5px] border-ic-line text-ic-text font-cond font-extrabold text-xl disabled:opacity-30">+30</button>
        </div>
      </div>
      <ChipRow title="Tipo" options={TAG_CHIPS} value={tag} onPick={(t) => actions.setExerciseTag(exercise.name, t === tag ? null : t)} />
      <ChipRow title="Medición" options={MEASUREMENT_CHIPS} value={measurement} onPick={(m) => { if (m !== measurement) actions.setExerciseMeasurement(exercise.name, m); }} />
      {measurement === 'time' && (
        <ChipRow title="Compañero" options={COMPANION_CHIPS} value={getCompanion(exercise.name) || 'difficulty'} onPick={(c) => actions.setExerciseCompanion(exercise.name, c)} />
      )}

      <SecondsNumPad open={restPad} onClose={() => setRestPad(false)} initialValue={rest} heading="DESCANSO" title="Tiempo de descanso" onSave={(v) => setRest(parseInt(v, 10))} />

    </Sheet>
  );
}
