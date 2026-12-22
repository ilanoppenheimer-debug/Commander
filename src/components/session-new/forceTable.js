// Tabla de fuerza del teclado (zona 2, decisión 8). Las cargas salen de calcWorkWeight y se redondean al paso del implemento: sin cálculo propio.
import { calcWorkWeight } from '../../utils/strengthMath';
import { roundToEquipment } from '../../utils/blocksMath';

export const TABLE_RPES = [7, 8, 9];
export const openingRpe = (rpe) => (TABLE_RPES.includes(parseFloat(rpe)) ? parseFloat(rpe) : 8);

// 1–5 si la serie es de 3 o menos (o no tiene reps); si es de más, 5 centradas en sus reps, sin pasar de 12.
export function tableReps(reps) {
  const r = parseInt(reps, 10);
  const first = !(r > 3) ? 1 : Math.min(r - 2, 8);
  return [0, 1, 2, 3, 4].map((i) => first + i);
}

export function forceRow({ oneRM, reps, rpe, equipment }) {
  return tableReps(reps).map((n) => {
    const w = calcWorkWeight(oneRM, n, rpe);
    return { reps: n, weight: w === null ? null : roundToEquipment(w, equipment) };
  });
}
