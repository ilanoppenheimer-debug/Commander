// Placeholders de las series de un ejercicio de la sesión activa (lo que se ve en gris): PURO, sin React ni store. Extraído de ActiveSession.jsx sin cambios
// de comportamiento.
import { getExerciseMeta } from '../constants/exerciseMetadata';
import { findBlockForExercise, calculateBackoffSuggestion, findTopSetInExercise } from './blocksMath';
import { getTopHistoricalSet, getLastLoggedSet } from './strengthMath';
import { currentEquipment } from './exerciseVariant';

// Pure function — derives an exercise with placeholder fields computed from history + blocks.
// Never writes to the Zustand store. Returns same reference if nothing changed.
export function recalculatePlaceholdersForExercise(ex, history, activeBlocks) {
  if (!ex || !Array.isArray(ex.sets) || ex.sets.length === 0) return ex;

  const exMeta = getExerciseMeta(ex.name);
  const exerciseForCalc = { ...ex, metadata: exMeta };
  const block = findBlockForExercise(exerciseForCalc, Array.isArray(activeBlocks) ? activeBlocks : []);
  const equipment = currentEquipment(ex);
  const topHistorical = getTopHistoricalSet(ex.name, history, { equipment });
  // Fallback for the first set when getTopHistoricalSet found nothing (bodyweight
  // exercises never have a weight for isPredictiveSet to accept) — never overrides
  // topHistorical, and never touches the session-memory (findLastTypedBefore) path
  // above, which already returns before either of these is ever consulted.
  const lastLogged = topHistorical ? null : getLastLoggedSet(ex.name, history, { equipment });
  const topSet = findTopSetInExercise(ex);
  const hasExplicitTop = ex.sets.some(s => (s?.type || '').toLowerCase() === 'top');

  // Returns the most recent set before `index` that has an actual typed value.
  const findLastTypedBefore = (index) => {
    for (let j = index - 1; j >= 0; j--) {
      const s = ex.sets[j];
      if (s && (parseFloat(s.weight) > 0 || parseInt(s.reps, 10) > 0)) return s;
    }
    return null;
  };

  // Planned RPE from the imported set (a range like "7.5–8" keeps its lower end as
  // `plannedRpe`): when the set has no real numeric RPE it IS the RPE placeholder, over
  // whatever the type's own logic derived (session memory, history, back-off math).
  // Priority: real value > plannedRpe > calculated/historical. AMRAP is the exception —
  // its reps/RPE stay empty on purpose.
  const withPlannedRpe = (s) => {
    if (!s || (s.type || '').toLowerCase() === 'amrap') return s;
    if (s.plannedRpe == null || s.plannedRpe === '') return s;
    if (parseFloat(s.rpe) > 0) return s;
    const planned = String(s.plannedRpe);
    if (s.placeholder?.rpe === planned) return s;
    return { ...s, placeholder: { ...(s.placeholder || {}), rpe: planned } };
  };

  const newSets = ex.sets.map((set, i) => withPlannedRpe(computeSetPlaceholder(set, i)));

  function computeSetPlaceholder(set, i) {
    if (!set) return set;

    const type = (set.type || 'normal').toLowerCase();

    // back/backoff is the one type whose placeholder is a CALCULATED number (top ×
    // backoff_pct), not a copy of a previous/historical set — so the field the app is
    // responsible for filling is specifically weight. The Coach often sends a back set
    // with real reps and an intentionally empty weight for the app to compute; gating
    // on "weight OR reps" would let the typed reps block that calculation forever, which
    // is exactly the bug this fixes. Every other type keeps the original all-fields
    // gate — their placeholder is a deliberate copy (session memory / historical top),
    // so a set with only reps typed (weight still pending) shouldn't get a suggestion
    // that doesn't reflect that "copy" semantics; that behavior is unchanged.
    const isBackoffType = type === 'back' || type === 'backoff';
    const hasTypedValue = isBackoffType
      ? parseFloat(set.weight) > 0
      : (parseFloat(set.weight) > 0 || parseInt(set.reps, 10) > 0);
    if (hasTypedValue) {
      if (set.placeholder) { const { placeholder: _ph, ...rest } = set; return rest; }
      return set;
    }

    // NORMAL: session memory takes priority. If no previous typed set, fall through.
    if (type === 'normal') {
      const lastTyped = findLastTypedBefore(i);
      if (lastTyped) {
        return { ...set, placeholder: { weight: lastTyped.weight, reps: lastTyped.reps, rpe: lastTyped.rpe } };
      }
    }

    // AMRAP: only inherits weight — reps/rpe are the whole point of the set.
    if (type === 'amrap') {
      const lastTyped = findLastTypedBefore(i);
      if (lastTyped && parseFloat(lastTyped.weight) > 0) {
        return { ...set, placeholder: { weight: lastTyped.weight } };
      }
      return set;
    }

    // No block: first set gets historical placeholder; others get nothing.
    if (!block) {
      if (i === 0) {
        if (topHistorical) return { ...set, placeholder: topHistorical };
        if (lastLogged) return { ...set, placeholder: lastLogged };
      }
      return set;
    }

    // Block context: TOP sets → historical, back sets → back-off from real typed TOP.
    const isTop = set === topSet || (!hasExplicitTop && i === 0);
    if (isTop) {
      if (topHistorical) return { ...set, placeholder: topHistorical };
      if (lastLogged) return { ...set, placeholder: lastLogged };
      return set;
    }

    const backoffSuggestion = calculateBackoffSuggestion(topSet, null, block, exerciseForCalc);
    if (!backoffSuggestion) return set;
    return {
      ...set,
      placeholder: {
        weight:           backoffSuggestion.weight,
        reps:             backoffSuggestion.reps,
        rpe:              backoffSuggestion.rpe,
        sourceBlockColor: backoffSuggestion.sourceBlockColor,
        // back/backoff weight is CALCULATED from the day's top — it must keep following
        // the top until the athlete writes a weight in this set or confirms it. Only a
        // back/backoff set carries this flag; session-memory/historical copies don't.
        weightDerived:    isBackoffType,
      },
    };
  }

  const changed = newSets.some((s, i) =>
    JSON.stringify(s?.placeholder) !== JSON.stringify(ex.sets[i]?.placeholder)
  );
  return changed ? { ...ex, sets: newSets } : ex;
}
