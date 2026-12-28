import { getExerciseMeta, getCompanion } from '../constants/exerciseMetadata';
import { formatSetSummary, formatVolume } from './formatters';
import { getSessionTypeBreakdown } from './routineImport/contextGenerator';
import { localDateStr } from './localDate';
import { createVariantIndex } from './exerciseVariant';
import { implementText, isByTime } from './coachImplement';

const PAIN_WORDS = ['dolor', 'molestia', 'pinchazo', 'tiron', 'tirón', 'lesion', 'lesión', 'pinzamiento'];
const hasPainKeyword = (text) => {
  if (!text) return false;
  const lower = text.toLowerCase();
  return PAIN_WORDS.some(w => lower.includes(w));
};

// Same criterion sessionExport.js already established: a set counts as real data if it's
// marked completed OR carries reps OR carries weight — not a strict completed:true gate,
// which silently dropped sets the user filled in but forgot to check off.
const hasData = (s) => s?.completed || parseFloat(s?.reps) > 0 || parseFloat(s?.weight) > 0;
const isWorkSet = (s) => s?.type !== 'warmup';

const sessionsForBlock = (blockId, allHistory) =>
  (Array.isArray(allHistory) ? allHistory : []).filter(
    s => Array.isArray(s.blockIds) && s.blockIds.includes(blockId)
  );

// Same precedence chain as sessionExport.js: the session-persisted tag wins, global
// metadata is fallback only for sessions that predate the field. No 'accessory' fallback
// — an untagged exercise votes for no block, so a mixed session (one that matches this
// block AND another in parallel) doesn't leak the other block's exercises into this report.
// Exported — App.jsx's handleFinishMission uses this same precedence for untaggedCount/
// matchedBlocks instead of re-deriving its own (previously metadata-only) version.
export const resolveExerciseTag = (ex) => ex?.tag || getExerciseMeta(ex?.name)?.defaultTag || null;

// Ranks sets to pick the "best" one for display — not a projected/estimated value, just a
// selection heuristic so we know which REAL set to show. Loaded work ranks by an Epley-ish
// score; bodyweight (weight 0) ranks by reps, since weight can't discriminate there.
const setScore = (weight, reps) => (weight > 0 ? weight * (1 + reps / 30) : reps);

// `inVariant(ex)` says whether a history exercise belongs to the variant (name +
// implement) being reported — see createVariantIndex.
const bestSetForExercise = (inVariant, sessions) => {
  let best = null, bestDate = '', bestScoreVal = -1;
  for (const s of sessions) {
    for (const ex of (s.exercises || [])) {
      if (!ex?.name || !inVariant(ex)) continue;
      for (const set of (ex.sets || [])) {
        if (!hasData(set) || !isWorkSet(set)) continue;
        const w = parseFloat(set.weight) || 0;
        const r = parseInt(set.reps, 10) || 0;
        const secs = parseInt(set.seconds, 10) || 0;
        // No reps AND no time — nothing to rank (e.g. completed:true with everything
        // else blank). A timed set (r<=0, secs>0) still qualifies here, unlike before.
        if (r <= 0 && secs <= 0) continue;
        // Timed sets don't share a scale with the loaded/bodyweight score below — rank
        // by raw seconds instead. An exercise is either reps- or time-measured per its
        // exerciseMetadata, so in practice these two branches don't compete against
        // each other for the same exercise name; a transitional mixed-history exercise
        // (reconfigured mid-stream) is the one case where this comparison is not
        // apples-to-apples — accepted, not solved here.
        const score = r > 0 ? setScore(w, r) : secs;
        if (score >= bestScoreVal) { bestScoreVal = score; best = set; bestDate = localDateStr(s.completedAt); }
      }
    }
  }
  return best ? { set: best, date: bestDate } : null;
};

const findPreviousBlock = (block, allBlocks) => {
  const candidates = (Array.isArray(allBlocks) ? allBlocks : [])
    .filter(b => b.id !== block.id && b.completedAt && b.completedAt <= block.startedAt);
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))[0];
};

/**
 * Compiles what happened in a block — real sets, real volume, real best-set comparisons.
 * Read-only: never writes anything, never closes the block. The Coach decides what it
 * means; this only assembles the evidence.
 */
export const generateBlockReport = (block, allHistory, allBlocks = []) => {
  if (!block?.startedAt) return '(Bloque sin fecha de inicio — actívalo primero)';
  if (!Array.isArray(allHistory)) return '';

  const blockTags = Array.isArray(block.appliesTo) ? block.appliesTo : [];
  // Attribution is by blockIds, not date — a backfill (or a hand-edited startedAt) can
  // leave sessions stamped onto this block from before it actually started. Filtering
  // them out here is read-only: blockIds and the sessions themselves are untouched in
  // db.history, this just keeps pre-start data out of THIS report's math and listings.
  const inPeriod = (s) => s.completedAt >= block.startedAt;
  const allBlockIdSessions = sessionsForBlock(block.id, allHistory);
  const blockSessions = allBlockIdSessions
    .filter(inPeriod)
    .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));
  // getSessionCountsByBlock() (db/blocks.js) — used by the home screen and the Coach
  // context export — intentionally stays blockId-only, no date filter: it's a different
  // consumer with a different question ("how many sessions ever, for billing/frequency
  // purposes"). This report declares its own exclusion instead of trying to agree with it.
  const excludedPreStartCount = allBlockIdSessions.length - blockSessions.length;

  const startMs = new Date(block.startedAt).getTime();
  const endDate = block.completedAt || new Date().toISOString();
  const endMs = new Date(endDate).getTime();
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  // floor(diff/week)+1, not ceil — same "day 8 = week 2" semantics, but without ceil's
  // edge case: a session at EXACTLY 7.0 days out would round-trip through ceil(7/7)=1
  // (week 1) instead of the week 2 it actually belongs to. floor+1 puts day 0-6.999 in
  // week 1 and day 7.0-13.999 in week 2, matching real calendar weeks. Shared by the
  // headline week count and the per-session bucket below, so they can't disagree.
  const weekNumber = (ms) => Math.max(1, Math.floor((ms - startMs) / WEEK_MS) + 1);
  const weeksDiff = weekNumber(endMs);

  // Declared, not filled: sessions in the block's date range that were never stamped
  // with any blockIds at all. Guessing them in by date+tag would resurrect the exact
  // mis-attribution bug this report exists to fix.
  const orphanCount = allHistory.filter(s => {
    if (!s.completedAt) return false;
    if (s.completedAt < block.startedAt) return false;
    if (s.completedAt > endDate) return false;
    return !Array.isArray(s.blockIds) || s.blockIds.length === 0;
  }).length;

  const previousBlock = findPreviousBlock(block, allBlocks);
  const previousSessions = previousBlock ? sessionsForBlock(previousBlock.id, allHistory) : [];

  // Exercises that belong to this block by tag, in first-appearance order.
  // One entry per exercise identity (spelling variants merge); blockSessions is in
  // ascending date order, so the last spelling written wins = the most recent session's.
  // Reported per VARIANT (name + implement): "Curl · barra" and "Curl · mancuerna" are two
  // entries with their own best set and volume. The index spans this block and the
  // previous one, so the comparison "[bloque anterior: …]" is against the same variant.
  // A name with a single implement prints exactly as before (no suffix).
  const vIndex = createVariantIndex([...blockSessions, ...previousSessions].flatMap(s => s.exercises || []));
  const nameByKey = new Map();
  const equipmentByKey = new Map();
  const keyOrder = [];
  blockSessions.forEach(s => {
    (s.exercises || []).forEach(ex => {
      if (!ex?.name) return;
      const tag = resolveExerciseTag(ex);
      if (!(tag && blockTags.includes(tag))) return;
      const { key, equipment } = vIndex.keyOf(ex);
      if (!nameByKey.has(key)) keyOrder.push(key);
      nameByKey.set(key, ex.name);
      equipmentByKey.set(key, equipment);
    });
  });
  const exerciseVariants = keyOrder.map(k => ({
    key: k,
    name: nameByKey.get(k),
    equipment: equipmentByKey.get(k),
  }));

  // Weekly + total volume, sets, RPE — loaded work only for volume (kg·rep needs a
  // weight); sets/RPE count any real data, bodyweight included.
  const weeklyVolume = {};
  let totalVolume = 0, totalSets = 0, rpeSum = 0, rpeCount = 0;
  blockSessions.forEach(s => {
    const weekNum = weekNumber(new Date(s.completedAt).getTime());
    const key = `S${weekNum}`;
    if (!weeklyVolume[key]) weeklyVolume[key] = 0;
    (s.exercises || []).forEach(ex => {
      const tag = resolveExerciseTag(ex);
      if (!tag || !blockTags.includes(tag)) return;
      (ex.sets || []).forEach(set => {
        if (!hasData(set) || !isWorkSet(set)) return;
        totalSets++;
        const w = parseFloat(set.weight) || 0;
        const r = parseInt(set.reps, 10) || 0;
        if (w > 0 && r > 0) { totalVolume += w * r; weeklyVolume[key] += w * r; }
        const rpe = parseFloat(set.rpe);
        if (!isNaN(rpe) && rpe > 0) { rpeSum += rpe; rpeCount++; }
      });
    });
  });

  const durSessions = blockSessions.filter(s => (s.durationSec || 0) > 0);
  const avgDurMin = durSessions.length > 0
    ? Math.round(durSessions.reduce((a, s) => a + s.durationSec, 0) / durSessions.length / 60)
    : null;

  const molestias = [];
  blockSessions.forEach(s => {
    (s.exercises || []).forEach(ex => {
      if (ex?.exerciseNotes?.trim() && hasPainKeyword(ex.exerciseNotes)) {
        molestias.push({ date: localDateStr(s.completedAt), exercise: ex.name, note: ex.exerciseNotes.trim() });
      }
      (ex.sets || []).forEach(set => {
        if (set?.notes?.trim() && hasPainKeyword(set.notes)) {
          molestias.push({ date: localDateStr(s.completedAt), exercise: ex.name, note: set.notes.trim() });
        }
      });
    });
  });

  const lines = [];

  lines.push('=== REPORTE DE BLOQUE ===');
  lines.push(`Bloque: ${block.name} · ${block.type || 'custom'}${block.fase ? ` · fase ${block.fase}` : ''}`);
  lines.push(`Período: ${localDateStr(block.startedAt)} – ${block.completedAt ? localDateStr(block.completedAt) : 'hoy'} · ${weeksDiff} semana${weeksDiff !== 1 ? 's' : ''}`);
  lines.push(`Sesiones: ${blockSessions.length}${block.sessionsTarget ? ` / ${block.sessionsTarget}` : ''}${excludedPreStartCount > 0 ? ` (${excludedPreStartCount} anterior${excludedPreStartCount !== 1 ? 'es' : ''} al inicio del bloque, excluida${excludedPreStartCount !== 1 ? 's' : ''} del reporte)` : ''}`);
  if (orphanCount > 0) {
    lines.push(`⚠ ${orphanCount} sesión${orphanCount !== 1 ? 'es' : ''} en el rango del bloque sin blockIds — no incluida${orphanCount !== 1 ? 's' : ''}, revisar manualmente.`);
  }

  const typeBreakdown = getSessionTypeBreakdown(block.id, allHistory.filter(inPeriod));
  if (typeBreakdown.length > 0) {
    lines.push('');
    lines.push('## Sesiones por tipo');
    for (const { label, count, lastDate } of typeBreakdown) {
      lines.push(`  - ${label}: ${count}`);
    }
  }

  for (const { key, name, equipment } of exerciseVariants) {
    const inVariant = (ex) => vIndex.keyOf(ex).key === key;
    const best = bestSetForExercise(inVariant, blockSessions);
    const companion = getCompanion(name);

    let exSets = 0, exVolume = 0;
    const done = [];
    blockSessions.forEach(s => {
      (s.exercises || []).forEach(ex => {
        if (!ex?.name || !inVariant(ex)) return;
        (ex.sets || []).forEach(set => {
          if (!hasData(set) || !isWorkSet(set)) return;
          exSets++;
          done.push(set);
          const w = parseFloat(set.weight) || 0;
          const r = parseInt(set.reps, 10) || 0;
          if (w > 0 && r > 0) exVolume += w * r;
        });
      });
    });

    // Header only once we know there's something printable — no title-with-empty-body.
    if (exSets === 0) continue;

    lines.push('');
    lines.push(`## ${name}`);
    if (!isByTime(name, done)) lines.push(`  Implemento: ${implementText(equipment)}`);

    if (best) {
      let bestLine = `  Mejor set: ${formatSetSummary(best.set, 'kg', companion)} (${best.date})`;
      const prevBest = previousBlock ? bestSetForExercise(inVariant, previousSessions) : null;
      if (prevBest) {
        bestLine += ` [bloque anterior: ${formatSetSummary(prevBest.set, 'kg', companion)}, ${prevBest.date}]`;
      }
      lines.push(bestLine);
    }

    lines.push(`  Sets de trabajo: ${exSets}${exVolume > 0 ? ` · Volumen: ${formatVolume(exVolume)}` : ''}`);
  }

  lines.push('');
  lines.push('## Resumen');
  if (blockSessions.length === 0) {
    lines.push('Sin sesiones atribuidas al bloque.');
  } else {
    lines.push(`- Volumen total: ${formatVolume(totalVolume)}`);
    const weekKeys = Object.keys(weeklyVolume).sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
    if (weekKeys.length > 0) {
      lines.push(`- Volumen por semana: ${weekKeys.map(k => `${k}: ${formatVolume(weeklyVolume[k])}`).join(' / ')}`);
    }
    if (rpeCount > 0) lines.push(`- RPE promedio: ${(rpeSum / rpeCount).toFixed(1)}`);
    if (avgDurMin !== null) lines.push(`- Duración promedio: ${avgDurMin} min`);
  }

  lines.push('');
  lines.push('## Molestias reportadas');
  if (molestias.length > 0) {
    molestias.forEach(m => lines.push(`- ${m.date}, ${m.exercise}: "${m.note}"`));
  } else {
    lines.push('Ninguna registrada');
  }

  lines.push('');
  lines.push('## Bitácora');
  lines.push('- ¿Qué funcionó?');
  lines.push('- ¿Qué fricción tuve?');
  lines.push('- ¿Qué cambiaría?');

  return lines.join('\n');
};
