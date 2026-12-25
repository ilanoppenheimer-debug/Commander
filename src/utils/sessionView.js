// El detalle de una sesión guardada en el diseño nuevo (zona 6, H3): qué dice cada serie y cómo se agrupan los ejercicios. Puro.
import { companionKind } from './companion';
import { isUnsetRpe } from './rpe';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dos = (n) => String(n).padStart(2, '0');

// «Mar 22 dic · 18:40 · 73 min» (con año si no es el actual).
export const cuando = (session, now = Date.now()) => {
  const d = new Date(session?.completedAt ?? NaN);
  const min = session?.durationSec > 0 ? `${Math.round(session.durationSec / 60)} min` : null;
  if (Number.isNaN(d.getTime())) return min ?? '—';
  const año = d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`;
  return [`${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}${año}`, `${dos(d.getHours())}:${dos(d.getMinutes())}`, min].filter(Boolean).join(' · ');
};

const num = (v) => { const n = parseFloat(v); return Number.isNaN(n) ? 0 : n; };
const es = (v) => String(v).replace('.', ',');
const mmss = (s) => `${Math.floor(s / 60)}:${dos(s % 60)}`;
const NIVEL = { 1: 'Baja', 2: 'Media', 3: 'Alta' };

// { texto, rpe, dificultad, bpm, hecha }. Una serie es de tiempo si no tiene reps y tiene segundos, o si el ejercicio se mide
// así. `hecha` solo es false con completed === false: las sesiones antiguas e importadas no traen el campo.
export const lineaDeSerie = (set, { equipment = null, measurement, companion } = {}) => {
  const hecha = set?.completed !== false;
  const reps = num(set?.reps);
  const secs = parseInt(set?.seconds, 10) || 0;
  if (reps <= 0 && (secs > 0 || measurement === 'time')) {
    const kind = companionKind(set?.companionValue, companion);
    return {
      hecha, texto: secs > 0 ? mmss(secs) : '—', rpe: null,
      dificultad: kind === 'difficulty' && NIVEL[Number(set.companionValue)] ? { nivel: Number(set.companionValue), texto: NIVEL[Number(set.companionValue)] } : null,
      bpm: kind === 'hr' && num(set.companionValue) > 0 ? `${parseInt(set.companionValue, 10)} bpm` : null,
    };
  }
  const w = num(set?.weight);
  // Sin peso: «PC» es peso corporal (o equipo sin definir); en cualquier otro equipo falta el dato.
  const sinPeso = !equipment || equipment === 'bodyweight' ? 'PC' : '—';
  const peso = w > 0 ? (equipment === 'bodyweight' ? `PC+${es(w)}` : es(w)) : sinPeso;
  return { hecha, texto: `${peso} × ${reps > 0 ? es(reps) : '—'}`, rpe: isUnsetRpe(set?.rpe) || num(set?.rpe) <= 0 ? null : `@${es(num(set.rpe))}`, dificultad: null, bpm: null };
};

// Los ejercicios seguidos de una misma superserie van juntos: [{ superserie, ejercicios }].
export const agruparSuperseries = (exercises) => {
  const grupos = [];
  for (const ex of Array.isArray(exercises) ? exercises : []) {
    const id = ex?.supersetId || null;
    const ultimo = grupos.at(-1);
    if (id && ultimo?.id === id) ultimo.ejercicios.push(ex);
    else grupos.push({ id, ejercicios: [ex] });
  }
  return grupos.map((g) => ({ superserie: g.ejercicios.length > 1, ejercicios: g.ejercicios }));
};
