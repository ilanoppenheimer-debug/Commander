import { db } from '../../db/database';
import { getActiveBlocks, getSessionCountsByBlock } from '../../db/blocks';
import { formatSetSummary } from '../formatters';
import { getCompanion } from '../../constants/exerciseMetadata';
import { canonicalExerciseName } from '../../constants/exerciseFamilies';
import { localDateStr } from '../localDate';
import { resolveExerciseTag } from '../blockReport';
import { collectAppearances, formatLatestEntry, formatShortDate, extractPrefix, formatPlainSet } from '../exerciseHistoryLines';
import { computeExercise1RM } from '../strengthMath';
import { createVariantIndex, resolveHistoryEquipment } from '../exerciseVariant';
import { implementTag } from '../coachImplement';
import { isComparable1RMEquipment } from '../../constants/gymConstants';
import { confianza1RM } from '../sessionExport';
import { bestSet, compareSets, isTimedExercise } from '../bestSet';

// Naive singular normalization on the first word only, so "Piernas A" and "Pierna A"
// group together without hardcoding any vocabulary. Guarded by a minimum length so
// short first words ("Gas", "Vas") aren't mangled. Same plural/singular tolerance the
// old Pierna/Torso-specific regex had, generalized instead of hardcoded.
const singularizeFirstWord = (str) => {
  const words = str.split(' ');
  const first = words[0] || '';
  if (first.length > 3 && /s$/i.test(first)) {
    words[0] = first.slice(0, -1);
  }
  return words.join(' ');
};

// What gets PRINTED: the session type exactly as the athlete wrote it ("DL", "LEGS",
// "Pierna A"), whitespace-collapsed by extractPrefix and nothing else — no case
// change, no singularization.
export const classifySessionType = (name) => extractPrefix(name) || 'Sin clasificar';

// What gets GROUPED: case/plural-insensitive, so legacy names like "Piernas A" and
// "Pierna A" (both exist in block 2A's history) still count as one type. The
// singularized form lives only in this key; it is never shown, so it can't rename a
// type the athlete wrote on purpose.
const sessionTypeKey = (name) => {
  const prefix = extractPrefix(name);
  return prefix ? singularizeFirstWord(prefix).toLowerCase() : 'sin clasificar';
};

// ── Series por ejercicio ─────────────────────────────────────────────────────
// Raw count of sets per exercise in the last 7 days and the 7 before (8–14), counted backwards from `nowMs`,
// split by the kind of session: "Split" (LEGS / TORSO / DL), "ACCESORIOS" and "Otras" (any other session
// name). A set counts when it is not a warmup, not explicitly incomplete — the same "incompleto" as the 1RM
// (`completed === false`, strengthMath.js isPredictiveSet) and exerciseHistoryLines.js isWorkSet — and carries
// data (reps, weight or seconds > 0: `completed` alone is not enough; the block report's hasData plus seconds).
// Nothing is excluded by exercise (cardio, skills and timed holds count; a unilateral hold is one row per side).
// The name printed is the table's when the history spelling is the same exercise (normalized).
// Each row says its implement, outside the name (Contrato v1.8.10). The app does not group by muscle: the Coach does.
const seriesHasData = (st) => parseFloat(st?.reps) > 0 || parseFloat(st?.weight) > 0 || parseFloat(st?.seconds) > 0;
const SERIES_SPLIT_KEYS = new Set(['leg', 'torso', 'dl']);
const SERIES_BLOCKS = [['split', 'Split (LEGS / TORSO / DL)'], ['accesorios', 'ACCESORIOS'], ['otras', 'Otras']];
const seriesBlockOf = (sessionName) => {
  const key = sessionTypeKey(sessionName);
  if (SERIES_SPLIT_KEYS.has(key)) return 'split';
  if (key === 'accesorio') return 'accesorios';
  return 'otras';
};

export const buildSeriesPorEjercicio = (allHistory, nowMs = Date.now()) => {
  const DAY = 86400000;
  const sessions = [];
  for (const s of (Array.isArray(allHistory) ? allHistory : [])) {
    const t = Date.parse(s?.completedAt || s?.createdAt || '');
    if (!Number.isFinite(t)) continue;
    const age = nowMs - t;
    if (age < 0 || age >= 14 * DAY) continue;
    sessions.push({ s, window: age < 7 * DAY ? 'w7' : 'w14' });
  }
  if (sessions.length === 0) return ['## Series por ejercicio (sin warmups, completadas)', 'Sin sesiones en los últimos 14 días.', ''];

  const index = createVariantIndex(sessions.flatMap(({ s }) => (Array.isArray(s.exercises) ? s.exercises : []).filter(e => e?.name)));
  const blocks = { split: new Map(), accesorios: new Map(), otras: new Map() };
  for (const { s, window } of sessions) {
    const rows = blocks[seriesBlockOf(s.name)];
    for (const ex of (Array.isArray(s.exercises) ? s.exercises : [])) {
      if (!ex?.name) continue;
      const n = (Array.isArray(ex.sets) ? ex.sets : []).filter(st => st && st.type !== 'warmup' && st.completed !== false && seriesHasData(st)).length;
      if (n === 0) continue;
      const { key, equipment } = index.keyOf(ex);
      const row = rows.get(key) || { w7: 0, w14: 0, name: ex.name, equipment, t: 0 };
      row[window] += n;
      row.sets = [...(row.sets || []), ...ex.sets];
      const t = Date.parse(s.completedAt || s.createdAt || '') || 0;
      if (t >= row.t) { row.t = t; row.name = ex.name; row.equipment = equipment; }
      rows.set(key, row);
    }
  }

  const out = [];
  for (const [id, title] of SERIES_BLOCKS) {
    // Most series first (both columns together), then the recent one, then by name: the big movements on top.
    const list = [...blocks[id].values()].sort((a, b) => (b.w7 + b.w14) - (a.w7 + a.w14) || b.w7 - a.w7 || a.name.localeCompare(b.name, 'es'));
    if (list.length === 0) continue;
    out.push(`${title}:`);
    for (const r of list) out.push(`  - ${canonicalExerciseName(r.name)}: ${implementTag(r.name, r.equipment, r.sets)}7 días ${r.w7} · 8–14 días ${r.w14}`);
  }
  if (out.length === 0) return ['## Series por ejercicio (sin warmups, completadas)', 'Sin series completadas en los últimos 14 días.', ''];
  return ['## Series por ejercicio (sin warmups, completadas)', ...out, ''];
};

// READ ONLY. Sessions since the block started that are not part of it: not stamped with its id and with no
// exercise whose tag is in the block's `aplica_a` (so the attribution rule — and the data — are left alone).
// Same shape as getSessionTypeBreakdown. Used to tell the Coach that e.g. ACCESORIOS happened outside the block.
export const getSessionsOutsideBlock = (block, allHistory) => {
  const startMs = Date.parse(block?.startedAt || '');
  if (!Number.isFinite(startMs)) return [];
  const tags = new Set(Array.isArray(block.appliesTo) ? block.appliesTo : []);
  const byType = new Map();
  for (const s of (Array.isArray(allHistory) ? allHistory : [])) {
    const date = s.completedAt || s.createdAt || null;
    const t = Date.parse(date || '');
    if (!Number.isFinite(t) || t < startMs) continue;
    if (Array.isArray(s.blockIds) && s.blockIds.includes(block.id)) continue;
    if ((Array.isArray(s.exercises) ? s.exercises : []).some(e => e?.name && tags.has(resolveExerciseTag(e)))) continue;
    const key = sessionTypeKey(s.name);
    const entry = byType.get(key) || { count: 0, lastDate: null, label: classifySessionType(s.name) };
    entry.count++;
    if (!entry.lastDate || date > entry.lastDate) { entry.lastDate = date; entry.label = classifySessionType(s.name); }
    byType.set(key, entry);
  }
  return [...byType.values()].sort((a, b) => b.count - a.count);
};

// Most recent session attributed to this block, regardless of whether it carries
// sessionNum — old sessions predate that field, and reaching further back for a stale
// one that happens to have it would misreport which cycle the Coach is actually in.
const getLastSessionNum = (blockId, allHistory) => {
  const matches = (Array.isArray(allHistory) ? allHistory : [])
    .filter(s => Array.isArray(s.blockIds) && s.blockIds.includes(blockId))
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));
  return matches[0]?.sessionNum ?? null;
};

// Pure/sync — groups a block's sessions (matched by blockIds, exact) by derived type,
// sorted by count descending. Shared between generateCoachContext (below) and the
// home screen (App.jsx), so there's one place that knows how to do this, not two.
export const getSessionTypeBreakdown = (blockId, allHistory) => {
  const blockSessions = (Array.isArray(allHistory) ? allHistory : []).filter(
    s => Array.isArray(s.blockIds) && s.blockIds.includes(blockId)
  );
  const byType = new Map();
  for (const s of blockSessions) {
    const key = sessionTypeKey(s.name);
    const date = s.completedAt || s.createdAt || null;
    const entry = byType.get(key) || { count: 0, lastDate: null, label: classifySessionType(s.name) };
    entry.count++;
    // The printed label is the variant used by the most recent session of the group.
    if (date && (!entry.lastDate || date > entry.lastDate)) {
      entry.lastDate = date;
      entry.label = classifySessionType(s.name);
    }
    byType.set(key, entry);
  }
  return [...byType.values()]
    .map(({ label, count, lastDate }) => ({ label, count, lastDate }))
    .sort((a, b) => b.count - a.count);
};

/**
 * Generates a text block of current training context to paste into Claude Project.
 * All data comes from local Dexie — no external calls.
 */
export const generateCoachContext = async () => {
  const lines = [];

  lines.push('=== CONTEXTO PARA COACH ===');
  lines.push(`Fecha: ${localDateStr(new Date())}`);
  lines.push('');

  // ── Última sesión ──────────────────────────────────────────────────────────
  try {
    const allHistory = await db.history.orderBy('completedAt').reverse().toArray();

    if (allHistory.length > 0) {
      const last = allHistory[0];
      const date = localDateStr(last.completedAt || last.createdAt);
      const exes = Array.isArray(last.exercises) ? last.exercises : [];

      lines.push(`## Última sesión: ${last.name || 'Sin nombre'} (${date})`);
      // Every exercise is listed; one with no completed set carrying data (nothing to
      // summarize) is skipped, and the header says so instead of counting it as listed.
      const entries = [];
      for (const ex of exes) {
        if (!ex?.name || !Array.isArray(ex.sets)) continue;
        const topSet = bestSet(ex);
        if (!topSet) continue;
        entries.push(`  - ${canonicalExerciseName(ex.name)}: ${implementTag(ex.name, resolveHistoryEquipment(ex), ex.sets)}${formatSetSummary(topSet, 'kg', getCompanion(ex.name))}`);
      }
      const skipped = exes.length - entries.length;
      lines.push(`Ejercicios: ${entries.length}${skipped > 0 ? ` (${skipped} sin datos, omitido${skipped > 1 ? 's' : ''})` : ''}`);
      lines.push(...entries);
      lines.push('');
    }
  } catch { lines.push('(Error leyendo última sesión)\n'); }

  // ── Top sets recientes (8 semanas) ─────────────────────────────────────────
  try {
    const cutoff = Date.now() - 56 * 24 * 60 * 60 * 1000;
    const allHistory = await db.history.toArray();
    const recent = allHistory.filter(s => new Date(s.completedAt || s.createdAt || 0).getTime() > cutoff);

    if (recent.length > 0) {
      // Main lifts only: everything else (accessories, secondary, timed work) is covered
      // by "Últimos registros por ejercicio", which excludes mains — complementary, not
      // overlapping. Keyed by exercise identity (spelling variants are one exercise);
      // `name` is the spelling of the most recent session that has it.
      // Keyed by VARIANT (name + implement): "Curl · barra" and "Curl · mancuerna" have
      // separate best/last/1RM. A name with a single implement prints exactly as before.
      const vIndex = createVariantIndex(recent.flatMap(sn => (Array.isArray(sn.exercises) ? sn.exercises : [])
        .filter(e => e?.name && resolveExerciseTag(e) === 'main_lift')));
      const topByEx = {};
      const lastTopByEx = {}; // the most recent session's top (same criterion, work sets only)
      const latestNameAt = {};
      // What each variant is compared by: weight ('peso', the section's own criterion), or, when there is no weight to compare,
      // reps or seconds with bestSet's criterion. Seconds are never compared with kilos.
      const setsByKey = new Map();
      for (const session of recent) {
        for (const ex of (Array.isArray(session.exercises) ? session.exercises : [])) {
          if (!ex?.name || resolveExerciseTag(ex) !== 'main_lift') continue;
          const { key } = vIndex.keyOf(ex);
          if (!setsByKey.has(key)) setsByKey.set(key, { name: ex.name, sets: [] });
          setsByKey.get(key).sets.push(...(Array.isArray(ex.sets) ? ex.sets : []).filter(s => parseFloat(s?.reps) > 0 || parseFloat(s?.weight) > 0 || parseFloat(s?.seconds) > 0));
        }
      }
      // «Mejor» uses done sets only (completed !== false; old data without the field counts, like the 1RM). Warmup and drop
      // only compete when the variant has no other done set in the window.
      const isDone = (s) => s?.completed !== false;
      const isWork = (s) => s?.type !== 'warmup' && s?.type !== 'drop';
      const eligibleByKey = new Map([...setsByKey].map(([key, { name, sets }]) => {
        const done = sets.filter(isDone);
        const work = done.filter(isWork);
        return [key, { name, sets: work.length ? work : done, onlyWork: work.length > 0 }];
      }));
      const kindOf = (key) => {
        const { name, sets } = eligibleByKey.get(key);
        if (isTimedExercise(name, sets)) return 'tiempo';
        return sets.some(s => parseFloat(s.weight) > 0) ? 'peso' : 'reps';
      };
      const noWeight = {}; // 'reps' and 'tiempo' variants: listed after the loaded ones, so they never push one out
      for (const session of recent) {
        const sessionTime = Date.parse(session.completedAt || session.createdAt || '') || 0;
        for (const ex of (Array.isArray(session.exercises) ? session.exercises : [])) {
          if (!ex?.name || resolveExerciseTag(ex) !== 'main_lift') continue;
          const { key, equipment: variantEq } = vIndex.keyOf(ex);
          if (!(key in latestNameAt) || sessionTime >= latestNameAt[key].t) latestNameAt[key] = { name: ex.name, t: sessionTime, equipment: variantEq };
          const kind = kindOf(key);
          if (kind !== 'peso') {
            const timed = kind === 'tiempo';
            const top = bestSet({ name: ex.name, sets: (Array.isArray(ex.sets) ? ex.sets : [])
              .filter(s => s?.completed !== false && parseFloat(timed ? s.seconds : s.reps) > 0).map(s => ({ ...s, completed: true })) });
            if (!top) continue;
            const iso = session.completedAt || session.createdAt;
            const cur = noWeight[key];
            const diff = cur ? compareSets(top, cur, timed) : 1;
            if (diff > 0 || (diff === 0 && sessionTime > cur.t)) noWeight[key] = { ...top, t: sessionTime, iso };
            if (top.type !== 'warmup' && top.type !== 'drop' && (!lastTopByEx[key] || sessionTime > lastTopByEx[key].t)) lastTopByEx[key] = { set: top, t: sessionTime, iso };
            continue;
          }
          const target = topByEx;
          let sessionTop = null;
          for (const s of (Array.isArray(ex.sets) ? ex.sets : [])) {
            const value = parseFloat(s.weight) || 0;
            if (value <= 0 || !isDone(s)) continue;
            if (isWork(s)) {
              const r = parseInt(s.reps, 10) || 0;
              if (!sessionTop || value > sessionTop.value || (value === sessionTop.value && r > sessionTop.repsNum)) {
                sessionTop = { value, repsNum: r, t: sessionTime, set: s, iso: session.completedAt || session.createdAt };
              }
            }
            if (!isWork(s) && eligibleByKey.get(key).onlyWork) continue;
            // Best = heaviest; same weight -> more reps; same reps -> most recent. The
            // history array comes in key order, not chronological, so without the
            // explicit tiebreak the winner of a tie was whichever session came first.
            const reps = parseInt(s.reps, 10) || 0;
            const cur = target[key];
            const better = !cur || value > cur.value
              || (value === cur.value && (reps > cur.repsNum || (reps === cur.repsNum && sessionTime > cur.t)));
            if (better) {
              target[key] = {
                value, repsNum: reps, t: sessionTime, weight: s.weight, reps: s.reps, rpe: s.rpe, seconds: s.seconds, companionValue: s.companionValue,
                iso: session.completedAt || session.createdAt,
              };
            }
          }
          if (sessionTop && (!lastTopByEx[key] || sessionTime > lastTopByEx[key].t)) lastTopByEx[key] = sessionTop;
        }
      }
      for (const [key, top] of [...Object.entries(topByEx), ...Object.entries(noWeight)]) {
        const { name, equipment } = latestNameAt[key];
        top.name = name;
        top.equipment = equipment;
        top.tag = implementTag(name, equipment, eligibleByKey.get(key).sets);
      }

      const rankedEntries = (byEx) => Object.entries(byEx)
        .sort((a, b) => b[1].value - a[1].value)
        .slice(0, 10);

      // Per main lift: the best set (criterion above), plus the LAST top when it is a
      // different set — "best" can sit weeks back and hide where the lift is today. Then
      // the 1RM estimate, reusing computeExercise1RM (12-week window, not the 8 of this
      // section — said in the text).
      const entries = [...rankedEntries(topByEx), ...Object.entries(noWeight).sort((a, b) => b[1].t - a[1].t)];
      if (entries.length > 0) {
        lines.push('## Top sets recientes (últimas 8 semanas)');
        for (const [key, s] of entries) {
          const best = `${formatSetSummary(s, 'kg', getCompanion(s.name))} (${formatShortDate(s.iso)})`;
          const last = lastTopByEx[key];
          lines.push(last && last.t !== s.t
            ? `  - ${canonicalExerciseName(s.name)}: ${s.tag}mejor ${best} · último ${formatPlainSet(last.set)} (${formatShortDate(last.iso)})`
            : `  - ${canonicalExerciseName(s.name)}: ${s.tag}${best}`);
          const orm = computeExercise1RM(s.name, allHistory, { weeksBack: 12, equipment: s.equipment });
          // Contrato §5: el 1RM se escribe solo con carga externa comparable, como en el reporte de sesión.
          if (isComparable1RMEquipment(s.equipment) && orm.current1RM != null && orm.sampleSize >= 1) {
            lines.push(`    1RM est. ${Math.round(orm.current1RM * 2) / 2} kg (confianza ${confianza1RM(orm.sampleSize)}, N=${orm.sampleSize}, ventana 12 semanas)`);
          }
        }
        lines.push('');
      }
    }
  } catch { lines.push('(Error leyendo top sets)\n'); }

  // ── Últimos registros por ejercicio (8 semanas) ────────────────────────────
  // Everything that is NOT a main lift (accessories, secondary): the Coach only saw main
  // lifts above and had to guess accessory loads. One line per exercise with its latest
  // appearance, grouped under the session type of that appearance. Cap: none, for now.
  try {
    const sinceMs = Date.now() - 56 * 24 * 60 * 60 * 1000;
    const allHistory = await db.history.toArray();
    const byKey = collectAppearances(allHistory, {
      sinceMs,
      include: (ex) => resolveExerciseTag(ex) !== 'main_lift',
    });
    if (byKey.size > 0) {
      const groups = new Map(); // sessionTypeKey -> { label, entries: [{ time, text }] }
      for (const apps of byKey.values()) {
        const latest = apps[0];
        const gKey = sessionTypeKey(latest.sessionName);
        if (!groups.has(gKey)) groups.set(gKey, { label: classifySessionType(latest.sessionName), entries: [] });
        groups.get(gKey).entries.push({
          time: latest.time,
          text: `${canonicalExerciseName(latest.name)} — ${implementTag(latest.name, latest.equipment, latest.sets)}${formatLatestEntry(apps, getCompanion(latest.name))}`,
        });
      }
      lines.push('## Últimos registros por ejercicio (últimas 8 semanas, sin main lifts)');
      for (const g of [...groups.values()].sort((a, b) => b.entries.length - a.entries.length)) {
        lines.push(`${g.label}:`);
        for (const e of g.entries.sort((a, b) => b.time - a.time)) lines.push(`  - ${e.text}`);
      }
      lines.push('');
    }
  } catch { lines.push('(Error leyendo últimos registros por ejercicio)\n'); }

  // ── Bloques activos ────────────────────────────────────────────────────────
  try {
    const [activeBlocks, sessionCounts, allHistoryForBlocks] = await Promise.all([
      getActiveBlocks(),
      getSessionCountsByBlock(),
      db.history.toArray(),
    ]);
    if (activeBlocks.length > 0) {
      lines.push('## Bloques de entrenamiento activos');
      for (const b of activeBlocks) {
        const p = b.params || {};
        const repsStr = p.repsRange ? `${p.repsRange[0]}-${p.repsRange[1]} reps` : '';
        const rpeStr = p.rpeRange ? `RPE ${p.rpeRange[0]}-${p.rpeRange[1]}` : '';
        const logged = sessionCounts.get(b.id) || 0;
        const sessStr = b.sessionsTarget ? `${logged}/${b.sessionsTarget} sesiones` : `${logged} ${logged === 1 ? 'sesión' : 'sesiones'}`;
        const faseStr = b.fase ? `fase ${b.fase}` : '';
        const lastSessionNum = getLastSessionNum(b.id, allHistoryForBlocks);
        const sessionNumStr = lastSessionNum != null ? `última sesión: #${lastSessionNum}` : '';
        const parts = [repsStr, rpeStr, sessStr, faseStr, sessionNumStr].filter(Boolean).join(', ');
        lines.push(`  - ${b.name} (${b.type})${parts ? `: ${parts}` : ''}`);
        if (Array.isArray(b.appliesTo) && b.appliesTo.length) {
          lines.push(`    Tags: ${b.appliesTo.join(', ')}`);
        }
      }
      lines.push('');

      // Descriptive only: reports what was done, per session type, within each
      // active block. Never suggests what's next — that's the Coach's call.
      for (const b of activeBlocks) {
        const sortedTypes = getSessionTypeBreakdown(b.id, allHistoryForBlocks);
        const outside = getSessionsOutsideBlock(b, allHistoryForBlocks);
        if (sortedTypes.length === 0 && outside.length === 0) continue;

        if (sortedTypes.length > 0) {
          lines.push(activeBlocks.length > 1 ? `## Sesiones por tipo — ${b.name}` : '## Sesiones del bloque por tipo');
          for (const { label, count, lastDate } of sortedTypes) {
            lines.push(`  - ${label}: ${count} (última: ${formatShortDate(lastDate)})`);
          }
        }
        if (outside.length > 0) {
          lines.push(`Fuera del bloque (sin ejercicios de aplica_a), desde el inicio del bloque${activeBlocks.length > 1 ? ` — ${b.name}` : ''}:`);
          for (const { label, count, lastDate } of outside) {
            lines.push(`  - ${label}: ${count} (última: ${formatShortDate(lastDate)})`);
          }
        }
        lines.push('');
      }
    }
  } catch { lines.push('(Error leyendo bloques)\n'); }

  // ── Series por ejercicio (7 y 8–14 días) ───────────────────────────────────
  try {
    const seriesLines = buildSeriesPorEjercicio(await db.history.toArray(), Date.now());
    lines.push(...seriesLines);
  } catch { lines.push('(Error leyendo series por ejercicio)\n'); }

  // ── Frecuencia ─────────────────────────────────────────────────────────────
  try {
    const allHistory = await db.history.toArray();
    const now = Date.now();
    const last7  = allHistory.filter(s => now - new Date(s.completedAt || 0).getTime() < 7  * 86400000).length;
    const last14 = allHistory.filter(s => now - new Date(s.completedAt || 0).getTime() < 14 * 86400000).length;
    const sesiones = (n) => `${n} ${n === 1 ? 'sesión' : 'sesiones'}`;
    lines.push('## Frecuencia de entrenamiento');
    lines.push(`  - Últimos 7 días: ${sesiones(last7)}`);
    lines.push(`  - Últimas 2 semanas: ${sesiones(last14)}`);
    lines.push(`  - Total registrado: ${sesiones(allHistory.length)}`);
    lines.push('');
  } catch { /* ignore */ }

  lines.push('=== FIN CONTEXTO ===');
  return lines.join('\n');
};
