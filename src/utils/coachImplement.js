// Cómo dicen el implemento los textos para el Coach (Contrato v1.8.10, §5). Solo texto: ningún número sale de aquí.
import { EQUIPMENT_LABEL_ES, isTimeMeasured, resolveHistoryEquipment } from './exerciseVariant';
import { isTimedExercise } from './bestSet';
import { normalizeExerciseName, sameExercise } from './exerciseName';

export const implementText = (equipment) => (equipment ? (EQUIPMENT_LABEL_ES[equipment] || equipment) : 'sin definir');

// Los ejercicios por tiempo no dicen implemento.
export const isByTime = (name, sets = []) => isTimeMeasured(name) || isTimedExercise(name, sets);

/** «[mancuerna] » delante de los datos; nada si es por tiempo. */
export const implementTag = (name, equipment, sets) => (isByTime(name, sets) ? '' : `[${implementText(equipment)}] `);

// ¿Un número calculado sin filtrar por implemento (`computedWith` vacío) mezcla otros además del que se dice (`stated`)?
export const mixesImplements = (history, name, computedWith, stated, sinceMs = Date.now() - 84 * 86400000) => !computedWith
  && (Array.isArray(history) ? history : []).some((s) => Date.parse(s?.completedAt || '') >= sinceMs
    && (Array.isArray(s.exercises) ? s.exercises : []).some((ex) => sameExercise(ex?.name, name) && resolveHistoryEquipment(ex) && resolveHistoryEquipment(ex) !== (stated || null)));

// «Hip Thrust · barra» / «Hip Thrust [barra]»: el nombre con el implemento pegado, tal como lo escribe la app.
const BY_LABEL = new Map([...Object.entries(EQUIPMENT_LABEL_ES).map(([id, label]) => [normalizeExerciseName(label), id]), ['sin definir', null]]);

/** { name, label, equipment } si el final es exactamente un implemento; si no, null. */
export const splitImplementSuffix = (name) => {
  const m = String(name ?? '').match(/^(.*\S)\s+(?:·\s*([^·[\]]+?)|\[([^[\]]+)\])\s*$/);
  if (!m) return null;
  const label = normalizeExerciseName(m[2] ?? m[3]);
  return BY_LABEL.has(label) ? { name: m[1].trim(), label: EQUIPMENT_LABEL_ES[BY_LABEL.get(label)] || 'sin definir', equipment: BY_LABEL.get(label) } : null;
};
