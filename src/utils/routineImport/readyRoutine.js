// Zona 5, F3: la rutina lista para después. Vive en localStorage (no en Dexie: no viaja en el respaldo) y es lo ÚNICO que se
// escribe al dejarla lista: el texto original, las decisiones del atleta y lo que se le mostró, para comparar al tocarla.
import { measurementNotices, resolvedName } from './flow';
import { parseRoutineMarkdown } from './parser';
import { cleanRoutineText } from './cleanText';
import { matchRoutineExercises, literalNames } from './exerciseMatching';
import { splitImplementSuffix } from '../coachImplement';
import { normalizeExerciseName, sameExercise } from '../exerciseName';
import { writeVerified } from '../verifiedStorage';
import { DEFAULT_EXERCISE_DB } from '../../constants/gymConstants';
import { FAMILY_TABLE } from '../../constants/exerciseFamilies';
import { db } from '../../db/database';

export const READY_KEY = 'iron_ready_routine';
const VERSION = 1;
const CHANGED = 'iron-ready-routine';

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Un dato ilegible o de otra versión se ignora.
export const readReady = () => {
  try {
    const d = JSON.parse(localStorage.getItem(READY_KEY));
    const ok = isObject(d) && d.v === VERSION && [d.id, d.text, d.name, d.routineId].every((s) => typeof s === 'string' && s)
      && Number.isFinite(d.count) && isObject(d.decisions) && isObject(d.seen) && Array.isArray(d.seen.names)
      && Array.isArray(d.seen.conflicts) && Array.isArray(d.seen.archive);
    return ok ? d : null;
  } catch { return null; }
};

const announce = () => { try { window.dispatchEvent(new Event(CHANGED)); } catch { /* sin ventana */ } };

// Devuelve true solo si de verdad quedó guardada.
export const writeReady = (data) => {
  const raw = JSON.stringify({ v: VERSION, ...data });
  try { localStorage.setItem(READY_KEY, raw); if (localStorage.getItem(READY_KEY) !== raw) return false; } catch { return false; }
  announce();
  return true;
};

/**
 * El cambio de nombre de un ejercicio en la rutina lista, sin tocar el texto del Coach: cada nombre suyo que terminaba en
 * `from` pasa a apuntar a `to` en los reemplazos (decisions.overrides). Solo lee; se calcula ANTES de renombrar. Devuelve el
 * texto nuevo para `READY_KEY`, o null si la rutina lista no usa ese ejercicio.
 */
export const readyAfterRename = async (from, to) => {
  const stored = readReady();
  const result = stored && parseRoutineMarkdown(cleanRoutineText(stored.text), { literalNames: await literalNames() });
  if (!result?.success) return null;
  const { mappings } = await matchRoutineExercises(result.routine);
  const overrides = { ...stored.decisions.overrides };
  const names = [...stored.seen.names];
  let touched = false;
  result.routine.exercises.forEach((e, i) => {
    const shown = names[i] != null && sameExercise(names[i], from);
    if (!shown && !sameExercise(resolvedName(e.name, mappings, overrides), from)) return;
    overrides[e.name] = to;
    // Un nombre literal con el implemento pegado deja de serlo al renombrarlo: la próxima lectura lo parte.
    const base = splitImplementSuffix(e.name)?.name;
    if (base && !result.routine.exercises.some((o) => o !== e && sameExercise(o.name, base))) overrides[base] = to;
    if (shown) names[i] = to;
    touched = true;
  });
  if (!touched) return null;
  const rename = (n) => (sameExercise(n, from) ? to : n);
  const measurement = stored.decisions.measurement
    && Object.fromEntries(Object.entries(stored.decisions.measurement).map(([n, v]) => [rename(n), v]));
  const conflicts = stored.seen.conflicts.map((c) => { const i = c.lastIndexOf(':'); return `${rename(c.slice(0, i))}${c.slice(i)}`; });
  return JSON.stringify({ ...stored, decisions: { ...stored.decisions, overrides, ...(measurement ? { measurement } : {}) }, seen: { ...stored.seen, names, conflicts } });
};

/** Escribe lo que dio `readyAfterRename`, comprobado; { ok, revert }. */
export const writeReadyRaw = (raw) => {
  const written = writeVerified(READY_KEY, raw);
  announce();
  return { ok: written.ok, revert: () => { const back = written.revert(); announce(); return back; } };
};

// Con `id`, borra solo si la guardada sigue siendo esa.
export const clearReady = (id) => {
  if (id && readReady()?.id !== id) return;
  try { localStorage.removeItem(READY_KEY); } catch { /* sin almacenamiento: no había nada guardado */ }
  announce();
};

export const subscribeReady = (fn) => {
  const onVisible = () => { if (!document.hidden) fn(); };
  window.addEventListener(CHANGED, fn);
  window.addEventListener('storage', fn); // otra copia de la app
  document.addEventListener('visibilitychange', onVisible);
  return () => { window.removeEventListener(CHANGED, fn); window.removeEventListener('storage', fn); document.removeEventListener('visibilitychange', onVisible); };
};

// Dos copias de la app no la inician a la vez (Web Locks; sin esa API queda la relectura).
export const withReadyLock = (fn) => (globalThis.navigator?.locks?.request
  ? navigator.locks.request(CHANGED, { ifAvailable: true }, (lock) => (lock ? fn() : { ok: false, reason: 'busy' }))
  : fn());

// Lo que el atleta tiene a la vista al revisar, reducido a lo que se compara. `routineId`: una plantilla con ese id la guardó un
// intento anterior de ESTA rutina, no es «otra plantilla».
export const shownState = (reading, { overrides = {}, routineId }) => {
  const { parsed, mappings, existing, close, blockClosed, duplicate } = reading;
  const archives = !blockClosed && close?.target && close.target.status !== 'completed';
  return {
    names: parsed.exercises.map((e) => resolvedName(e.name, mappings, overrides)),
    conflicts: measurementNotices(parsed.exercises, mappings, overrides).filter((n) => n.type === 'conflict')
      .map((n) => `${n.exerciseName}:${n.currentMeasurement}>${n.measurementDetected}`),
    blockClosed: !!blockClosed,
    duplicate: !blockClosed && !!duplicate,
    closes: !!archives, // aunque no tenga plantillas: iniciar cerraría ese bloque
    archive: archives ? close.templates.map((t) => t._id).sort() : [],
    missingClose: !blockClosed && !!close && !close.target,
    existing: existing && existing.id !== routineId ? existing._id : null,
  };
};

// ¿Cambió algo que el atleta tendría que ver? (un conflicto que desapareció no lo es)
export const needsReview = (seen, now) => {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  return !same(seen.names, now.names) || now.conflicts.some((c) => !seen.conflicts.includes(c))
    || seen.blockClosed !== now.blockClosed || (now.closes && !seen.closes) || (now.duplicate && !seen.duplicate) || !same(seen.archive, now.archive)
    || (now.missingClose && !seen.missingClose) || seen.existing !== now.existing;
};

// Las decisiones guardadas que todavía valen. Un ejercicio elegido que ya no existe, o «Reemplazar» sin plantilla, no se aplican.
export const validDecisions = async (reading, decisions) => {
  const known = new Set([...DEFAULT_EXERCISE_DB, ...FAMILY_TABLE.map((r) => r.name), ...(await db.customExercises.toArray()).map((r) => r.name)]
    .filter(Boolean).map(normalizeExerciseName));
  const all = Object.entries(decisions.overrides || {});
  const overrides = Object.fromEntries(all.filter(([coach, name]) => name === coach || known.has(normalizeExerciseName(name))));
  const lost = all.length !== Object.keys(overrides).length || (decisions.saveMode === 'replace' && !reading.existing);
  const saveMode = decisions.saveMode === 'replace' && !reading.existing ? 'new' : decisions.saveMode;
  return { decisions: { ...decisions, overrides, saveMode }, lost };
};
