// El PLAN DEL COACH vive en el EJERCICIO (`ex.coachPlan`), no en cada serie: es una copia de las filas de la tabla del import
// (tipo, peso, reps, RPE, rangos incluidos, con el texto tal como lo escribió el Coach). Borrar, agregar o reordenar series, o formar un
// superset, no lo altera. `set.planned` (por serie) se sigue guardando: lo usan el cronómetro objetivo, "máx" y los placeholders de RPE.
//
//   ex.coachPlan = [{ type: 'top', weight: '100', reps: '5', rpeText: '7–8' }, { type: 'back', weight: '94', reps: '5', rpeText: '8' }, …]
//
// Un ejercicio agregado o sustituido en la sesión no tiene plan. PURO.
import { formatPlannedSet, typeLabel } from './plannedSets';

const rowOf = (s) => {
  const p = s?.planned;
  if (!p || !formatPlannedSet(p)) return null;
  return { type: s.type || 'normal', ...(p.weight ? { weight: p.weight } : {}), ...(p.reps ? { reps: p.reps } : {}), ...(p.rpeText ? { rpeText: p.rpeText } : {}) };
};

// Filas del plan a partir de las series que traen `planned` (import, foto al iniciar la sesión, o sesiones viejas).
export const planRowsFromSets = (sets) => (Array.isArray(sets) ? sets : []).map(rowOf).filter(Boolean);

const rowsOk = (cp) => Array.isArray(cp) && cp.length > 0;

// Foto del plan al iniciar una sesión desde una plantilla anterior a `coachPlan`: solo si falta; no toca la plantilla.
export const withCoachPlan = (ex) => {
  if (!ex || typeof ex !== 'object' || rowsOk(ex.coachPlan)) return ex;
  const rows = planRowsFromSets(ex.sets);
  return rows.length ? { ...ex, coachPlan: rows } : ex;
};

// El plan de un ejercicio: el guardado, o —en sesiones viejas— el que se deduce de las series que conservaron `planned`.
// `partial`: se dedujo y alguna serie con datos NO tiene `planned` (se borró y se recreó): el plan original pudo tener más filas.
// Un ejercicio sustituido no tiene plan (el del original no se muestra).
export const exercisePlan = (ex, { hasData = () => true } = {}) => {
  if (!ex || ex.replacedFrom) return { rows: [], partial: false, source: null };
  if (rowsOk(ex.coachPlan)) return { rows: ex.coachPlan, partial: false, source: 'coachPlan' };
  const rows = planRowsFromSets(ex.sets);
  if (!rows.length) return { rows: [], partial: false, source: null };
  const real = (Array.isArray(ex.sets) ? ex.sets : []).filter((s) => s && hasData(s));
  return { rows, partial: real.some((s) => !s.planned), source: 'sets' };
};

// Las mismas filas con forma de serie ({ type, planned }), para el resumen "Objetivo ▸" (summarizePlannedSets / hasPlannedSets).
export const planAsSets = (ex) => exercisePlan(ex).rows.map((r) => ({ type: r.type, planned: { weight: r.weight, reps: r.reps, rpeText: r.rpeText } }));

// "Top 100×5 @7–8 · Back 94×5 @8 (2 series)": filas idénticas CONSECUTIVAS se juntan con "(N series)".
export const formatCoachPlan = (rows) => {
  const groups = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    const text = `${typeLabel(r.type)} ${formatPlannedSet({ weight: r.weight, reps: r.reps, rpeText: r.rpeText })}`.trim();
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.n++; else groups.push({ text, n: 1 });
  }
  return groups.map((g) => (g.n > 1 ? `${g.text} (${g.n} series)` : g.text)).join(' · ');
};
