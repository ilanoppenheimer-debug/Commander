// Reemplazar un ejercicio dentro de una sesión ("Cambiar ejercicio"). PURO.
//
// El ejercicio es una RANURA de la sesión: conserva su id, su lugar en el superset, cuántas series tiene y de qué tipo, el descanso
// (`restSeconds`) y todo lo que el atleta ya escribió. Lo que NO viaja es lo que describe al ejercicio original:
//   · el plan del Coach: por serie `planned`, `plannedRpe`, `targetSeconds` (y, aparte, el objetivo del atleta `goalSeconds`, que NO se restaura al volver); por ejercicio `coachPlan`, `notes`, `decisionAdaptativa`, `backoffPct`;
//   · los valores que el import dejó escritos en las casillas (12.5 × 5 @7) mientras la serie no esté marcada y no los hayas cambiado;
//   · el implemento y la etiqueta (`tag`): vienen del ejercicio nuevo.
// Los placeholders grises NO se guardan: salen del historial del ejercicio nuevo (ActiveSession.recalculatePlaceholdersForExercise).
//
// `replacedFrom: { name, equipment, tag, plan? }` recuerda el ORIGINAL (el primero, aunque se cambie varias veces). `plan` es una copia de
// lo descartado y vive solo mientras dura la sesión: al volver al original se restaura todo; al guardar se quita con `dropSwapPlan`.
import { sameExercise } from './exerciseName';
import { prefillFromPlan } from './plannedSets';

const SET_PLAN_KEYS = ['planned', 'plannedRpe', 'targetSeconds'];
const FIELDS = ['weight', 'reps', 'rpe'];
const sameValue = (a, b) => {
  const x = String(a ?? '').trim(); const y = String(b ?? '').trim();
  if (x === '' || y === '') return false; // vacío nunca cuenta como "igual": no hay nada que vaciar
  return x === y || (Number.isFinite(parseFloat(x)) && parseFloat(x) === parseFloat(y));
};

// Valores que el import escribió en esa serie y el atleta no tocó: los de `baseline` (lo que la sesión tenía al iniciar, si se guardó)
// o, en sesiones iniciadas antes de guardarlo, los que se derivan del plan.
const untouchedPrefill = (set, baseline) => {
  if (set?.completed) return {}; // una serie marcada es dato real, aunque coincida con el plan
  const derived = prefillFromPlan(set?.planned);
  const out = {};
  for (const f of FIELDS) {
    const origin = baseline?.[f] !== undefined ? baseline[f] : derived[f];
    if (origin !== '' && sameValue(set?.[f], origin)) out[f] = set[f];
  }
  return out;
};

const discardPlan = (ex, baselines) => {
  const sets = {};
  const nextSets = (Array.isArray(ex.sets) ? ex.sets : []).map((s) => {
    if (!s || typeof s !== 'object') return s;
    const saved = {};
    for (const k of SET_PLAN_KEYS) if (s[k] !== undefined) saved[k] = s[k];
    const cleared = untouchedPrefill(s, baselines?.[s.id]);
    const next = { ...s };
    for (const k of SET_PLAN_KEYS) delete next[k];
    delete next.placeholder;
    delete next.goalSeconds; // el objetivo de tiempo que escribió el atleta es de ESE ejercicio: no pasa al reemplazo y volver al original NO lo restaura (no va en `saved`)
    for (const f of Object.keys(cleared)) next[f] = '';
    if (Object.keys(saved).length || Object.keys(cleared).length) sets[s.id ?? ''] = { ...saved, ...(Object.keys(cleared).length ? { cleared } : {}) };
    return next;
  });
  const plan = { notes: ex.notes ?? '', decisionAdaptativa: ex.decisionAdaptativa ?? null, ...(ex.backoffPct != null ? { backoffPct: ex.backoffPct } : {}), ...(Array.isArray(ex.coachPlan) && ex.coachPlan.length ? { coachPlan: ex.coachPlan } : {}), sets };
  return { sets: nextSets, plan };
};

// `opts.equipment` / `opts.tag`: los del ejercicio nuevo. `opts.baselines`: { [setId]: {weight,reps,rpe} } al iniciar la sesión.
export const swapExercise = (ex, newName, opts = {}) => {
  if (!ex) return ex;
  const prev = ex.replacedFrom;
  if (prev && sameExercise(prev.name, newName)) return restoreOriginal(ex, prev);
  if (sameExercise(ex.name, newName)) return ex; // elegir el mismo ejercicio: nada cambia (un toque de más no pierde el plan)

  const origin = prev ? { name: prev.name, equipment: prev.equipment ?? null, tag: prev.tag ?? null, ...(prev.plan ? { plan: prev.plan } : {}) }
    : { name: ex.name, equipment: ex.equipment ?? null, tag: ex.tag ?? null };
  const { sets, plan } = discardPlan(ex, opts.baselines);
  const next = { ...ex, name: newName, equipment: opts.equipment ?? null, tag: opts.tag ?? null, sets, notes: '', decisionAdaptativa: null };
  delete next.backoffPct;
  delete next.coachPlan; // el plan del Coach es del original: el reemplazo no tiene plan (se restaura al volver)
  if (!prev) origin.plan = plan; // el plan que se guarda es el del original; cambiar de nuevo (A→B→C) no lo pisa
  next.replacedFrom = origin;
  return next;
};

const restoreOriginal = (ex, prev) => {
  const plan = prev.plan;
  const sets = (Array.isArray(ex.sets) ? ex.sets : []).map((s) => {
    const saved = plan?.sets?.[s?.id ?? ''];
    if (!s || !saved) return s;
    const { cleared, ...keys } = saved;
    const next = { ...s, ...keys };
    for (const [f, v] of Object.entries(cleared || {})) if (String(next[f] ?? '').trim() === '') next[f] = v; // solo si el atleta no escribió algo
    return next;
  });
  const next = { ...ex, name: prev.name, equipment: prev.equipment ?? null, tag: prev.tag ?? null, sets };
  if (plan) {
    next.notes = plan.notes ?? '';
    next.decisionAdaptativa = plan.decisionAdaptativa ?? null;
    if (plan.backoffPct != null) next.backoffPct = plan.backoffPct;
    if (Array.isArray(plan.coachPlan) && plan.coachPlan.length) next.coachPlan = plan.coachPlan;
  }
  delete next.replacedFrom;
  return next;
};

// Al guardar la sesión (cierre o editor del historial) queda solo de qué ejercicio es sustituto, sin la copia del plan.
export const dropSwapPlan = (ex) => {
  if (!ex?.replacedFrom?.plan) return ex;
  const { plan, ...rest } = ex.replacedFrom; // eslint-disable-line no-unused-vars
  return { ...ex, replacedFrom: rest };
};
