import { useState } from 'react';
import { Sheet, SheetRow } from './Sheet';
import ImplementSelect from '../session/ImplementSelect';
import { TagPicker } from '../blocks/TagPicker';
import { TAG_LABELS } from '../../constants/blockTemplates';
import { getExerciseMeta, getMeasurement, getCompanion } from '../../constants/exerciseMetadata';
import { clock } from './format';

// «Implemento, descanso y tipo» (lo que hoy editan los pickers de la vista actual): implemento, descanso, tipo, y la medición (reps/tiempo,
// y el compañero de las series por tiempo). Toda escritura de metadata pasa por el hook (setExercise…).
const REST_PRESETS = [30, 60, 90, 120, 180, 240, 300];
const MEASUREMENT_OPTIONS = ['reps', 'time'];
const MEASUREMENT_LABELS = { reps: 'Reps', time: 'Tiempo' };
const MEASUREMENT_DESCRIPTIONS = { reps: 'Se cuentan repeticiones', time: 'Se cronometra la duración de la serie' };
const COMPANION_OPTIONS = ['difficulty', 'hr'];
const COMPANION_LABELS = { difficulty: 'Dificultad', hr: 'Frecuencia cardíaca' };
const COMPANION_DESCRIPTIONS = { difficulty: 'Semáforo de 3 niveles', hr: 'Pulsaciones por minuto' };

export function ExerciseSettingsSheet({ exercise, history, actions, onClose }) {
  const [picker, setPicker] = useState(null); // 'tag' | 'measurement' | 'companion'
  const meta = getExerciseMeta(exercise.name);
  const tag = meta?.defaultTag;
  const measurement = getMeasurement(exercise.name);
  const rest = exercise.restSeconds ?? 90;
  return (
    <Sheet title="Implemento, descanso y tipo" onClose={onClose} label="Implemento, descanso y tipo">
      <div className="min-h-[52px] flex items-center justify-between border-b border-ic-line">
        <span className="text-[17px]">Implemento</span>
        <ImplementSelect name={exercise.name} value={exercise.equipment} history={history} ariaLabel="Implemento" onChange={(eq) => actions.updateExercise(exercise.id, { equipment: eq })} />
      </div>
      <div className="py-3 border-b border-ic-line">
        <div className="text-[17px] mb-2">Descanso</div>
        <div role="radiogroup" aria-label="Descanso" className="flex flex-wrap gap-2">
          {REST_PRESETS.map((s) => (
            <button
              key={s} type="button" role="radio" aria-checked={rest === s}
              onClick={() => actions.updateExercise(exercise.id, { restSeconds: s })}
              className={`h-11 px-3.5 rounded-full border-[1.5px] font-cond font-extrabold text-lg ${rest === s ? 'border-ic-text text-ic-text' : 'border-ic-line text-ic-muted'}`}
            >
              {clock(s)}
            </button>
          ))}
        </div>
      </div>
      <SheetRow onClick={() => setPicker('tag')} value={tag ? TAG_LABELS[tag] : 'Sin tipo'}>Tipo</SheetRow>
      <SheetRow onClick={() => setPicker('measurement')} value={measurement ? MEASUREMENT_LABELS[measurement] : 'Sin definir'}>Medición</SheetRow>
      {measurement === 'time' && (
        <SheetRow onClick={() => setPicker('companion')} value={COMPANION_LABELS[getCompanion(exercise.name) || 'difficulty']}>Compañero</SheetRow>
      )}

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
