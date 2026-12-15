// The Coach's plan per set (`set.planned = { weight, reps, rpeText }`, raw text exactly as
// the YAML table had it: "100", "5", "7–8", "35s"). Written once at import and never
// recomputed; it is data on the side — placeholders and real values don't read it.

import { parsePlannedTime, isMaxPlan } from './timedPlan';

const TYPE_LABELS = { warmup: 'W', top: 'Top', back: 'Back', backoff: 'Back', normal: 'Normal', amrap: 'AMRAP', drop: 'Drop', myo: 'Myo' };
// The chip summarizes only these set types; warm-ups (and drop/myo) keep their plan in
// set.planned but are not shown there.
const SUMMARY_TYPES = new Set(['top', 'back', 'backoff', 'normal', 'amrap']);
const inSummary = (s) => SUMMARY_TYPES.has((s?.type || 'normal').toLowerCase());
export const typeLabel = (t) => TYPE_LABELS[(t || 'normal').toLowerCase()] || (t || 'Normal');

const NUM = /^\d+(?:\.\d+)?$/;

// "100×5 @7–8" · "5 reps @8" (no planned weight: the app derives it) · "35s"
export const formatPlannedSet = (planned) => {
  if (!planned) return '';
  const w = planned.weight || '';
  const r = planned.reps || '';
  const rpe = planned.rpeText ? ` @${planned.rpeText}` : '';
  if (parsePlannedTime(r) || isMaxPlan(r)) return `${r}${rpe}`; // time plans: no "reps" suffix
  if (!w && !r) return rpe.trim();
  const head = w ? `${w}×${r || '?'}` : `${r} reps`;
  return `${head}${rpe}`;
};

export const hasPlannedSets = (sets) => (Array.isArray(sets) ? sets : []).some(s => inSummary(s) && s?.planned && formatPlannedSet(s.planned));

/**
 * Plan summary grouped by set type, in the routine's order of first appearance:
 * [{ label: 'Top', text: '100×5 @7–8', count: 1 }, { label: 'Back', text: '94×5 @8', count: 2 }]
 * Consecutive-or-not sets of one type with the same text collapse into one entry with count.
 */
export const summarizePlannedSets = (sets) => {
  const groups = [];
  for (const s of (Array.isArray(sets) ? sets : [])) {
    if (!inSummary(s)) continue;
    const text = formatPlannedSet(s?.planned);
    if (!text) continue;
    const label = typeLabel(s.type);
    const hit = groups.find(g => g.label === label && g.text === text);
    if (hit) hit.count++;
    else groups.push({ label, text, count: 1 });
  }
  return groups;
};

// Lo que el import deja ESCRITO en las casillas a partir del plan del Coach (routineImport/parser.js parseSet): peso numérico o PC+N → N,
// reps solo si son un número, RPE solo si es un número (un rango no se escribe). Son valores reales de la serie, no placeholders.
const PC_LOAD = /^PC(?:\s*\+\s*(\d+(?:\.\d+)?))?$/i;
export const prefillFromPlan = (planned) => {
  const out = { weight: '', reps: '', rpe: '' };
  if (!planned) return out;
  const w = String(planned.weight ?? '').trim();
  if (NUM.test(w)) out.weight = w; else { const pc = PC_LOAD.exec(w); if (pc) out.weight = pc[1] || ''; }
  const r = String(planned.reps ?? '').trim(); if (/^\d+$/.test(r)) out.reps = r;
  const p = String(planned.rpeText ?? '').trim(); if (NUM.test(p)) out.rpe = p;
  return out;
};
