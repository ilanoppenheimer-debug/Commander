import { formatSetSummary, formatVolume } from './formatters';
import { computeExercise1RM } from './strengthMath';
import { exercisePlan, formatCoachPlan } from './coachPlan';
import { getExerciseMeta, getCompanion, getMeasurement } from '../constants/exerciseMetadata';
import { localDateStr } from './localDate';
import { isComparable1RMEquipment } from '../constants/gymConstants';
import { isTimeMeasured } from './exerciseVariant';
import { implementText, isByTime, mixesImplements } from './coachImplement';

const DAYS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const formatDate = (isoDate) => {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  const dayName = DAYS_ES[d.getDay()];
  const dateStr = localDateStr(isoDate);
  const hourStr = d.toTimeString().slice(0, 5);
  return `${dateStr} (${dayName}, ${hourStr})`;
};

const PAIN_WORDS = ['dolor', 'molestia', 'pinchazo', 'tiron', 'tirón', 'lesion', 'lesión', 'pinzamiento'];

const hasPainKeyword = (text) => {
  if (!text) return false;
  const lower = text.toLowerCase();
  return PAIN_WORDS.some(w => lower.includes(w));
};

/**
 * Returns block context for a given exercise tag, using params.repsRange / params.rpeRange.
 */
const getBlockContext = (exerciseTag, blocks, sessionCounts) => {
  if (!Array.isArray(blocks) || !exerciseTag) return null;
  const match = blocks.find(b =>
    (b.status === 'active' || b.status === 'paused') &&
    Array.isArray(b.appliesTo) && b.appliesTo.includes(exerciseTag)
  );
  if (!match) return null;
  const p = match.params || {};
  return {
    blockName: match.name,
    blockType: match.type,
    startedAt: match.startedAt || null,
    sessionsLogged: sessionCounts?.get(match.id) ?? 0,
    sessionsTarget: match.sessionsTarget ?? null,
    repsMin: p.repsRange?.[0],
    repsMax: p.repsRange?.[1],
    rpeMin: p.rpeRange?.[0],
    rpeMax: p.rpeRange?.[1],
  };
};

const formatPlanLine = (ctx) => {
  if (!ctx) return null;
  const reps = ctx.repsMin != null && ctx.repsMax != null
    ? `${ctx.repsMin}-${ctx.repsMax} reps`
    : '';
  const rpe = ctx.rpeMin != null && ctx.rpeMax != null
    ? `RPE ${ctx.rpeMin}-${ctx.rpeMax}`
    : '';
  const parts = [reps, rpe].filter(Boolean).join(', ');
  return parts ? `  Rango del bloque: ${parts}` : null;
};

// DORMANT: comparación histórica (bajó/progresó), apagada por decisión
// filosófica (v2.0) — la app no evalúa desempeño, eso es rol del Coach.
// const findPrevSet = (exerciseName, setType, allSessions, currentId) => {
//   if (!Array.isArray(allSessions)) return null;
//   const sorted = allSessions
//     .filter(s => (s.historyId || s._id) !== currentId)
//     .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));
//   for (const session of sorted) {
//     if (!Array.isArray(session.exercises)) continue;
//     const ex = session.exercises.find(e => e.name === exerciseName);
//     if (!ex || !Array.isArray(ex.sets)) continue;
//     const match = ex.sets.find(s => s.type === setType && s.completed);
//     if (match) return { ...match, _sessionDate: session.completedAt || null };
//   }
//   return null;
// };

const computeFlags = (set) => {
  const flags = [];
  if (hasPainKeyword(set.notes)) flags.push('molestia reportada');
  return flags;
};

const padType = (type) => {
  const label = (type && type !== 'normal' ? type.toUpperCase() : 'NORMAL').padEnd(7);
  return label;
};

export const confianza1RM = (n) => {
  if (n >= 6) return 'alta';
  if (n >= 3) return 'media';
  return 'baja';
};

/**
 * Generates a text report for a session, ready to paste into Claude Coach.
 */
export const generateSessionReport = (session, { blocks = [], allSessions = [], pedidoText = 'Análisis libre', blockSessionCounts = new Map() } = {}) => {
  if (!session) return '';

  const lines = [];
  lines.push('=== REPORTE DE SESIÓN ===');
  lines.push(`Fecha: ${formatDate(session.completedAt || session.createdAt)}`);
  lines.push(`Sesión: ${session.name || 'Sin nombre'}`);

  if (session.durationSec > 0) {
    lines.push(`Duración: ${Math.round(session.durationSec / 60)} min`);
  }

  const currentId = session.historyId || session._id;
  const exercises = Array.isArray(session.exercises) ? session.exercises : [];

  let totalSets = 0;
  let totalVolume = 0;
  let rpeSum = 0;
  let rpeCount = 0;
  const allFlagsSeen = new Set();

  const hasData = (s) => s.completed || parseFloat(s.reps) > 0 || parseFloat(s.weight) > 0;

  // Superset letters are regenerated per session, by order of first appearance —
  // not the Coach's original YAML letter, which isn't persisted (only supersetId,
  // the app's opaque runtime id, is).
  const supersetLetters = new Map();
  let nextSupersetLetterCode = 65; // 'A'
  for (const ex of exercises) {
    if (ex.supersetId && !supersetLetters.has(ex.supersetId)) {
      supersetLetters.set(ex.supersetId, String.fromCharCode(nextSupersetLetterCode++));
    }
  }

  const supersetTimeDone = new Set(); // supersets whose single "Tiempo" line is already out

  for (const [i, ex] of exercises.entries()) {
    // The exercise's own tag (persisted at save time, self-contained — a later edit
    // to the exercise's global tag doesn't rewrite old exports) wins. Falls back to
    // the live global metadata only for old sessions that predate this field.
    const exMeta = ex.metadata || getExerciseMeta(ex.name) || {};
    const tag = ex.tag || exMeta.defaultTag || null;
    const blockCtx = getBlockContext(tag, blocks, blockSessionCounts);
    const sets = Array.isArray(ex.sets) ? ex.sets : [];
    const companion = getCompanion(ex.name);

    // Collect set lines first — skip the exercise entirely if nothing to print (ITEM 4)
    const setLines = [];
    let exVolume = 0;

    for (let si = 0; si < sets.length; si++) {
      const s = sets[si];
      if (!hasData(s)) continue;  // ITEM 1: completed OR reps>0 OR weight>0

      const flags = computeFlags(s);
      flags.forEach(f => allFlagsSeen.add(f));

      const summary = formatSetSummary(s, 'kg', companion);
      const flagsStr = flags.length > 0 ? `   ⚠️ ${flags.join(', ')}` : '';
      setLines.push(`    ${si + 1}. ${padType(s.type)} ${summary}${flagsStr}`);

      const isWorkSet = s.type !== 'warmup';

      const w = parseFloat(s.weight) || 0;
      const r = parseInt(s.reps, 10) || 0;
      if (isWorkSet && w > 0 && r > 0) exVolume += w * r;

      const rpe = parseFloat(s.rpe);
      if (!isNaN(rpe) && rpe > 0) { rpeSum += rpe; rpeCount++; }
      if (isWorkSet) totalSets++;
    }

    if (setLines.length === 0) continue;  // ITEM 4: skip exercises with no printable sets

    // Exercise header (only pushed once we know there's content)
    const supersetTag = ex.supersetId ? ` [superset ${supersetLetters.get(ex.supersetId)}]` : '';
    lines.push('');
    lines.push(`## ${ex.name}${tag ? ` [${tag}]` : ''}${supersetTag}`);
    // Lo que se hizo (no lo recetado), siempre aparte del nombre (Contrato §5).
    const done = ex.equipment || exMeta.equipment || null;
    if (!isByTime(ex.name, sets)) lines.push(`  Implemento: ${implementText(done)}`);
    // Un ejercicio que reemplazó a otro en la sesión: se dice cuál, y el plan del original no se compara ni se muestra.
    if (ex.replacedFrom?.name) {
      const { name, equipment: saved } = ex.replacedFrom;
      const was = isTimeMeasured(name) ? null : saved || getExerciseMeta(name).equipment || null;
      lines.push(`  Sustituye a: ${name}${was ? ` [${implementText(was)}]` : ''}`);
    }

    // Plan del Coach del EJERCICIO (copia de las filas de su tabla; en sesiones viejas, el de las series que conservaron plan, «parcial» si
    // alguna serie con datos no lo tiene). Ejercicio agregado o sustituido: sin línea. Describe, no evalúa: no se compara con lo real.
    const coach = exercisePlan(ex, { hasData });
    if (coach.rows.length) lines.push(`  Plan${coach.partial ? ' (parcial)' : ''}: ${formatCoachPlan(coach.rows)}`);
    // El rango de reps / RPE del bloque (params del bloque, no del Coach). Para un ejercicio por tiempo no significa nada (sus series llevan segundos).
    const planLine = getMeasurement(ex.name) === 'time' ? null : formatPlanLine(blockCtx);
    if (planLine) lines.push(planLine);
    if (blockCtx) {
      const sess = blockCtx.sessionsTarget
        ? `${blockCtx.sessionsLogged}/${blockCtx.sessionsTarget}`
        : `${blockCtx.sessionsLogged} ${blockCtx.sessionsLogged === 1 ? 'sesión' : 'sesiones'}`;
      lines.push(`  Bloque: ${blockCtx.blockName} (${sess})`);
    }

    lines.push('  Real:');
    lines.push(...setLines);

    totalVolume += exVolume;
    if (exVolume > 0) lines.push(`  Volumen: ${formatVolume(exVolume)}`);

    // 1RM only where load is external and comparable across sessions (isComparable1RMEquipment). barbell/dumbbell/smith/landmine:
    // real external load. machine/cable: not transferable between machines (pulleys,
    // angles, base weight differ). bodyweight: isPredictiveSet excludes weight <= 0, so
    // the estimate would be computed off the added load alone, ignoring bodyweight —
    // actively misleading, not just uncomparable. Unknown equipment: no data beats
    // guessed data. No equipment → no line; the Coach asked for silence, not a caveat.
    const equipment = ex.equipment || exMeta.equipment || null;
    if (isComparable1RMEquipment(equipment)) {
      const orm = computeExercise1RM(ex.name, allSessions, { weeksBack: 12, equipment: ex.equipment || null });
      if (orm.current1RM != null && orm.sampleSize >= 1) {
        const rounded = Math.round(orm.current1RM * 2) / 2;
        const all = mixesImplements(allSessions, ex.name, ex.equipment, equipment) ? ', todos los implementos' : '';
        lines.push(`  1RM est.: ${rounded} kg (confianza ${confianza1RM(orm.sampleSize)}, N=${orm.sampleSize}${all}) — referencia, no máximo del día`);
      }
    }

    if (ex.exerciseNotes?.trim()) {
      lines.push(`  Nota ejercicio: "${ex.exerciseNotes.trim()}"`);
    }

    const setsWithNotes = sets.filter(s => s.notes?.trim());
    for (const s of setsWithNotes) {
      const num = sets.indexOf(s) + 1;
      lines.push(`  Nota set ${num}: "${s.notes.trim()}"`);
    }

    // Time. A superset closes as a unit (finishSupersetGroup stamps every member with the
    // same finishedAt), so a per-exercise "Tiempo" would hand the whole group's time to its
    // first member and 0 to the rest: it gets ONE line, on the first member that is printed,
    // measured from the close of the exercise before the group. Loose exercises are
    // unchanged. Either way a missing close (own, group's or the previous one) means no
    // line — nothing is estimated.
    const group = ex.supersetId ? exercises.filter(e => e.supersetId === ex.supersetId) : [];
    if (group.length > 1) {
      if (!supersetTimeDone.has(ex.supersetId)) {
        supersetTimeDone.add(ex.supersetId);
        const firstIdx = exercises.indexOf(group[0]);
        const prevRef = firstIdx > 0 ? exercises[firstIdx - 1]?.finishedAt : session.startTime;
        const closes = group.map(e => e.finishedAt);
        if (prevRef && closes.every(Boolean)) {
          const end = Math.max(...closes.map(c => new Date(c).getTime()));
          const mins = Math.round((end - new Date(prevRef)) / 60000);
          if (mins > 0) lines.push(`  Tiempo superset ${supersetLetters.get(ex.supersetId)} (${group.length} ejercicios): ${mins} min`);
        }
      }
    } else if (ex.finishedAt) {
      const prevRef = i > 0 ? exercises[i - 1]?.finishedAt : session.startTime;
      if (prevRef) {
        const mins = Math.round((new Date(ex.finishedAt) - new Date(prevRef)) / 60000);
        if (mins > 0) lines.push(`  Tiempo: ${mins} min`);
      }
    }
  }

  lines.push('');
  lines.push('## Resumen');
  lines.push(`- ${totalSets} series · ${formatVolume(totalVolume)}`);

  if (rpeCount > 0) {
    lines.push(`- RPE promedio: ${(rpeSum / rpeCount).toFixed(1)}`);
  }

  if (allFlagsSeen.size > 0) {
    lines.push(`- Flags: ${[...allFlagsSeen].join(', ')}`);
  }

  lines.push('');
  lines.push('=== PEDIDO ===');
  lines.push(pedidoText);

  return lines.join('\n');
};
