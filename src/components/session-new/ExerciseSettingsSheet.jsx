import { useState } from 'react';
import { Sheet, SheetRow } from './Sheet';
import ImplementSelect from '../session/ImplementSelect';
import { TagPicker } from '../blocks/TagPicker';
import { TAG_LABELS } from '../../constants/blockTemplates';
import { getExerciseMeta, getMeasurement, getCompanion, getTimedMode } from '../../constants/exerciseMetadata';
import { clock } from './format';
import { SecondsNumPad } from '../keypad/SecondsNumPad';

// «Implemento, descanso y tipo» (lo que hoy editan los pickers de la vista actual): implemento, descanso, tipo, y la medición (reps/tiempo,
// y el compañero de las series por tiempo). Toda escritura de metadata pasa por el hook (setExercise…).
// Descanso: stepper de ±30 s con piso de 0:15 y techo de 10:00; tocar el tiempo abre el teclado de segundos para escribirlo (también dentro de [0:15, 10:00]).
export const REST_MIN = 15;
export const REST_MAX = 600;
export const REST_STEP = 30;
export const clampRest = (n) => Math.min(REST_MAX, Math.max(REST_MIN, Math.round(Number(n) || 0)));
const MEASUREMENT_OPTIONS = ['reps', 'time'];
const MEASUREMENT_LABELS = { reps: 'Reps', time: 'Tiempo' };
const MEASUREMENT_DESCRIPTIONS = { reps: 'Se cuentan repeticiones', time: 'Se cronometra la duración de la serie' };
const MODE_OPTIONS = ['timer', 'stopwatch'];
const MODE_LABELS = { timer: 'Temporizador', stopwatch: 'Cronómetro' };
const MODE_DESCRIPTIONS = { timer: 'Cuenta hacia atrás hasta el objetivo', stopwatch: 'Cuenta hacia arriba desde cero' };
const COMPANION_OPTIONS = ['difficulty', 'hr'];
const COMPANION_LABELS = { difficulty: 'Dificultad', hr: 'Frecuencia cardíaca' };
const COMPANION_DESCRIPTIONS = { difficulty: 'Semáforo de 3 niveles', hr: 'Pulsaciones por minuto' };

export function ExerciseSettingsSheet({ exercise, history, actions, onClose }) {
  const [picker, setPicker] = useState(null); // 'tag' | 'measurement' | 'companion' | 'mode'
  const [restPad, setRestPad] = useState(false);
  const meta = getExerciseMeta(exercise.name);
  const tag = meta?.defaultTag;
  const measurement = getMeasurement(exercise.name);
  const rest = exercise.restSeconds ?? 90;
  const setRest = (n) => actions.updateExercise(exercise.id, { restSeconds: clampRest(n) });
  return (
    <Sheet title="Implemento, descanso y tipo" onClose={onClose} label="Implemento, descanso y tipo">
      <div className="min-h-[52px] flex items-center justify-between border-b border-ic-line">
        <span className="text-[17px]">Implemento</span>
        <ImplementSelect name={exercise.name} value={exercise.equipment} history={history} ariaLabel="Implemento" onChange={(eq) => actions.updateExercise(exercise.id, { equipment: eq })} />
      </div>
      <div className="py-3 border-b border-ic-line">
        <div className="text-[17px] mb-1">Descanso</div>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setRest(rest - REST_STEP)} disabled={rest <= REST_MIN} aria-label="Menos 30 segundos" className="h-12 min-w-[72px] rounded-full border-[1.5px] border-ic-line text-ic-text font-cond font-extrabold text-xl disabled:opacity-30">−30</button>
          <button type="button" onClick={() => setRestPad(true)} aria-label={`Descanso ${clock(rest)}`} className="flex-1 min-h-[56px] font-cond font-extrabold text-[48px] leading-none text-ic-text tabular-nums">{clock(rest)}</button>
          <button type="button" onClick={() => setRest(rest + REST_STEP)} disabled={rest >= REST_MAX} aria-label="Más 30 segundos" className="h-12 min-w-[72px] rounded-full border-[1.5px] border-ic-line text-ic-text font-cond font-extrabold text-xl disabled:opacity-30">+30</button>
        </div>
      </div>
      <SheetRow onClick={() => setPicker('tag')} value={tag ? TAG_LABELS[tag] : 'Sin tipo'}>Tipo</SheetRow>
      <SheetRow onClick={() => setPicker('measurement')} value={measurement ? MEASUREMENT_LABELS[measurement] : 'Sin definir'}>Medición</SheetRow>
      {measurement === 'time' && (
        <SheetRow onClick={() => setPicker('mode')} value={MODE_LABELS[getTimedMode(exercise.name)] || 'Según el objetivo'}>Cronómetro / Temporizador</SheetRow>
      )}
      {measurement === 'time' && (
        <SheetRow onClick={() => setPicker('companion')} value={COMPANION_LABELS[getCompanion(exercise.name) || 'difficulty']}>Compañero</SheetRow>
      )}

      <SecondsNumPad open={restPad} onClose={() => setRestPad(false)} initialValue={rest} heading="DESCANSO" title="Tiempo de descanso" onSave={(v) => setRest(parseInt(v, 10))} />

      {picker === 'tag' && (
        <TagPicker value={tag || 'accessory'} onClose={() => setPicker(null)} onChange={(t) => actions.setExerciseTag(exercise.name, t)} />
      )}
      {picker === 'measurement' && (
        <TagPicker
          value={measurement || 'reps'} onClose={() => setPicker(null)} title="Medición"
          options={MEASUREMENT_OPTIONS} labels={MEASUREMENT_LABELS} descriptions={MEASUREMENT_DESCRIPTIONS}
          onChange={(m) => { actions.setExerciseMeasurement(exercise.name, m); if (m === 'time') setPicker('companion'); }}
        />
      )}
      {picker === 'mode' && (
        <TagPicker
          value={getTimedMode(exercise.name) || 'stopwatch'} onClose={() => setPicker(null)} title="Cronómetro / Temporizador"
          options={MODE_OPTIONS} labels={MODE_LABELS} descriptions={MODE_DESCRIPTIONS}
          onChange={(m) => actions.setExerciseTimedMode(exercise.name, m)}
        />
      )}
      {picker === 'companion' && (
        <TagPicker
          value={getCompanion(exercise.name) || 'difficulty'} onClose={() => setPicker(null)} title="Compañero"
          options={COMPANION_OPTIONS} labels={COMPANION_LABELS} descriptions={COMPANION_DESCRIPTIONS}
          onChange={(c) => actions.setExerciseCompanion(exercise.name, c)}
        />
      )}
    </Sheet>
  );
}
