// Helpers compartidos de "Revisar datos". PURO: nada de esto escribe ni lee la base (los detectores reciben una foto).
import { normalizeExerciseName } from '../exerciseName';
import { localDateStr } from '../localDate';
import { fmtDate } from '../dateFormat';
import { getFamilyEntry } from '../../constants/exerciseFamilies';

// Umbrales de los detectores (todo lo que sale de aquí es "Revisar", nunca "error"). Aprobados con el atleta.
export const THRESHOLDS = Object.freeze({
  maxReps: 50,                      // en ejercicios que no son de tiempo
  maxSeconds: 10800,                // una serie de más de 3 h (el tope del teclado de segundos)
  minRpe: 0, maxRpe: 10,
  shortSessionSec: 5 * 60,          // menos de 5 min ...
  shortSessionMinSets: 3,           // ... con 3 o más series con datos
  longSessionSec: 4 * 3600,         // más de 4 h
  duplicateGapMs: 30 * 60 * 1000,   // duplicados "fuertes": menos de 30 min entre sí (o mismo startTime)
  futureToleranceMs: 5 * 60 * 1000, // un cierre "en el futuro" necesita más que esto
  earliestYear: 2020,
});

export const norm = normalizeExerciseName;
export const arr = (v) => (Array.isArray(v) ? v : []);
export const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
export const ms = (iso) => { const t = iso ? Date.parse(iso) : NaN; return Number.isFinite(t) ? t : null; };

// Una serie "con datos": peso, reps o segundos mayores que 0 (igual criterio que el cierre al decidir qué se guarda).
export const setHasData = (s) => !!s && typeof s === 'object' && (num(s.weight) > 0 || num(s.reps) > 0 || num(s.seconds) > 0);
export const sessionHasData = (s) => arr(s?.exercises).some((ex) => arr(ex?.sets).some(setHasData));
export const dataSetCount = (s) => arr(s?.exercises).reduce((n, ex) => n + arr(ex?.sets).filter(setHasData).length, 0);

// ── ficha propia del ejercicio (metadata de localStorage, pasada en la foto) ──
export const metaOf = (name, metadata) => {
  const target = norm(name);
  if (!target || !metadata || typeof metadata !== 'object') return {};
  const keys = Object.keys(metadata).filter((k) => norm(k) === target);
  return keys.length ? Object.assign({}, ...keys.map((k) => metadata[k] || {})) : {};
};
export const isTimeExercise = (ex, metadata) => (metaOf(ex?.name, metadata).measurement ?? getFamilyEntry(ex?.name)?.measurement) === 'time';
// Peso corporal (con o sin lastre) o banda elástica: el peso 0 es normal ("PC"). Sin implemento guardado se mira lo que la tabla ofrece.
export const isBodyweightLike = (ex, metadata) => {
  const eq = ex?.equipment ?? metaOf(ex?.name, metadata).equipment ?? null;
  if (eq) return eq === 'bodyweight' || eq === 'band';
  const offered = getFamilyEntry(ex?.name)?.equipment ?? [];
  return offered.includes('bodyweight') || offered.includes('band');
};

// ── etiquetas ──
export const dayOf = (s) => localDateStr(s?.completedAt);
export const whenLabel = (iso) => (ms(iso) == null ? 'sin fecha' : fmtDate(iso));
export const sessionLabel = (s) => `${s?.name || 'Sin nombre'} · ${whenLabel(s?.completedAt)}`;
export const sessionId = (s) => (s?.historyId ? String(s.historyId) : `_id:${s?._id}`);
export const sessionRef = (s) => ({ id: sessionId(s), label: sessionLabel(s) });
export const minutesText = (sec) => {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60); const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};

// Id estable de un hallazgo (FNV-1a de 32 bits en hex): detector + referencias. Sirve para enlazar acciones en el PR 2.
export const stableId = (detector, parts) => {
  let h = 0x811c9dc5;
  const s = `${detector}|${parts.join('|')}`;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${detector}:${h.toString(16).padStart(8, '0')}`;
};
// `lines`: detalle opcional (una línea por cambio) para hallazgos que resumen varios, como la limpieza de nombres.
export const finding = (detector, { severity = 'revisar', what, why = null, where, evidence = null, key, lines = null }) => ({
  id: stableId(detector, key ?? where.refs.map((r) => r.id)),
  detector, severity, what, why, where, evidence, lines,
});

// Similitud entre nombres (Levenshtein normalizado, 0..1): para sugerir "¿será X?" en ejercicios fuera del catálogo.
export const similarity = (a, b) => {
  const x = norm(a); const y = norm(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i += 1) {
    let diag = prev[0]; prev[0] = i;
    for (let j = 1; j <= y.length; j += 1) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (x[i - 1] === y[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
};
