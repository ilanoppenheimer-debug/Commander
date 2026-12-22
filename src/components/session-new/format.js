import { formatNumber } from '../keypad/keypadConfig';

// Diseño nuevo: decimales con coma (18,25 · @8,5), como en los mockups. Los datos y el teclado siguen igual.
export const hasValue = (v) => { const n = parseFloat(v); return !Number.isNaN(n) && n > 0; };
export const fmtEs = (v) => formatNumber(v).replace('.', ',');

// Valor que se muestra de un campo: el real; si está vacío, el sugerido (placeholder) del set enriquecido; si no, null.
export const shownValue = (set, field) => {
  if (hasValue(set?.[field])) return { text: fmtEs(set[field]), suggested: false };
  const ph = set?.placeholder?.[field];
  if (!set?.completed && hasValue(ph)) return { text: fmtEs(ph), suggested: true };
  return null;
};

// «175 × 1 @7» / «8 reps @6» / «PC+10 × 8 @6» / «—», para la lista de series, la fila plegada y las filas del superset.
// Sin peso no hay «×»: «8 reps @6». Con peso corporal y lastre (`equipment` = 'bodyweight' y un peso > 0): «PC+10 × 8 @6».
export const setLine = (set, equipment = null) => {
  const w = shownValue(set, 'weight'); const r = shownValue(set, 'reps'); const rpe = shownValue(set, 'rpe');
  const load = w ? (equipment === 'bodyweight' ? `PC+${w.text}` : w.text) : null;
  const head = load ? `${load}${r ? ` × ${r.text}` : ''}` : r ? `${r.text} reps` : '—';
  return `${head}${rpe ? ` @${rpe.text}` : ''}`;
};

// Insignia del tipo de serie: T (rojo), B (azul), W (gris contorno). Drop y AMRAP no están en el diseño: D / A en gris contorno.
export const TYPE_BADGE = {
  top: { label: 'T', cls: 'bg-int-red text-white border-transparent' },
  back: { label: 'B', cls: 'bg-int-blue text-white border-transparent' },
  backoff: { label: 'B', cls: 'bg-int-blue text-white border-transparent' },
  warmup: { label: 'W', cls: 'border-ic-faint text-ic-faint' },
  drop: { label: 'D', cls: 'border-ic-faint text-ic-faint' },
  amrap: { label: 'A', cls: 'border-ic-faint text-ic-faint' },
};
export const typeBadge = (type) => (type && type !== 'normal' ? (TYPE_BADGE[type] || { label: String(type).toUpperCase().slice(0, 1), cls: 'border-ic-faint text-ic-faint' }) : null);

// Descanso «m:ss» (5:00, 1:30, 0:30).
export const clock = (sec) => { const n = Math.max(0, parseInt(sec, 10) || 0); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

// Peso que se ve de la serie, como número (real; si está vacío, el sugerido de una serie sin hacer). null si no hay.
export const shownWeight = (set) => {
  if (hasValue(set?.weight)) return parseFloat(set.weight);
  if (!set?.completed && hasValue(set?.placeholder?.weight)) return parseFloat(set.placeholder.weight);
  return null;
};
