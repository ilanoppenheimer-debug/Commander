import { normalizeExerciseName } from './exerciseName';
import { getExerciseMeta, getMeasurement } from '../constants/exerciseMetadata';
import { getFamilyEntry } from '../constants/exerciseFamilies';

// Exercise VARIANT = normalized name + equipment (implement). Numbers (1RM, top set,
// placeholders, previous performance, PRs) are computed per variant. Read-only: nothing
// here writes or rewrites stored data.
//
// Matching rule for "current exercise = (name, equipment)" against a history exercise:
//   - names must be the same exercise (normalizeExerciseName);
//   - current equipment null/undefined ("sin definir") -> by name only (today's behavior,
//     so no history is lost);
//   - history equipment unknown (not stored and no metadata) -> counts for ANY implement;
//   - bodyweight is one variant: the added load (lastre) is just the set weight, nothing
//     else is separated;
//   - otherwise equipment must be equal.

// Time-measured exercises (measurement 'time': Plancha, Cardio, Handstand...) are NEVER
// split by implement: the implement is irrelevant to the hold/duration, so they stay one
// variant per name everywhere (placeholders, seconds, Coach context, block report, share).
export const isTimeMeasured = (name) => getMeasurement(name) === 'time';

// Equipment of a history exercise: the value saved on the session wins, the exercise
// metadata is the fallback for old sessions (same chain as sessionExport / Mode1List).
export const resolveHistoryEquipment = (ex) =>
  ex?.equipment || getExerciseMeta(ex?.name).equipment || null;

// Equipment of the exercise being worked on now: exactly what the implement selector
// shows (no metadata fallback), so "Sin definir" on screen = null = match by name only.
export const currentEquipment = (ex) => ex?.equipment || null;

export const equipmentMatches = (currentEquipment, historyEquipment) => {
  if (!currentEquipment) return true;
  if (!historyEquipment) return true;
  return currentEquipment === historyEquipment;
};

// Predicate factory: matchesVariant(historyEx) for a fixed (name, equipment). Metadata is
// only consulted for history exercises that have no equipment of their own.
export const makeVariantMatcher = (name, equipment) => {
  const key = normalizeExerciseName(name);
  const eq = isTimeMeasured(name) ? null : (equipment || null);
  return (histEx) => {
    if (!histEx?.name || key === '' || normalizeExerciseName(histEx.name) !== key) return false;
    if (!eq) return true;
    return equipmentMatches(eq, histEx.equipment || getExerciseMeta(histEx.name).equipment || null);
  };
};

export const matchesVariant = (histEx, name, equipment) => makeVariantMatcher(name, equipment)(histEx);

// Spanish label of an implement, used wherever a variant is printed.
export const EQUIPMENT_LABEL_ES = {
  barbell: 'barra', dumbbell: 'mancuerna', machine: 'máquina', cable: 'polea',
  smith: 'smith', kettlebell: 'kettlebell', bodyweight: 'peso corporal',
  landmine: 'landmine', band: 'banda elástica', other: 'otro',
};

// "Curl de Bíceps · barra"; just the name when the implement is unknown.
export const variantLabel = (name, equipment) => {
  if (isTimeMeasured(name)) return name;
  const label = equipment ? (EQUIPMENT_LABEL_ES[equipment] || equipment) : null;
  return label ? `${name} · ${label}` : name;
};

// ── Variant grouping for REPORTS (Coach context, Enviar al Coach, block report) ──────
// Groups a set of history exercises into variants (normalized name + implement) and
// decides how each one is printed. Pure, read-only.
//   - equipment = what the exercise itself says, else the exercise metadata (history).
//   - An exercise with NO known implement joins the name's group when the name has exactly
//     one implement in this scope (nothing is lost, nothing is guessed); otherwise it
//     stays in its own implement-less group.
//   - A variant is printed "Nombre · implemento" ONLY when its name has more than one
//     variant in this scope; single-implement names print exactly as before.
export const createVariantIndex = (exercises) => {
  const eqByName = new Map();   // normalized name -> Set(equipment)
  const timeByName = new Map();
  const isTime = (norm, name) => { if (!timeByName.has(norm)) timeByName.set(norm, isTimeMeasured(name)); return timeByName.get(norm); };
  const nullNames = new Set();  // names that have at least one exercise without implement
  for (const ex of exercises) {
    if (!ex?.name) continue;
    const n = normalizeExerciseName(ex.name);
    if (isTime(n, ex.name)) continue;
    const eq = resolveHistoryEquipment(ex);
    if (eq) { if (!eqByName.has(n)) eqByName.set(n, new Set()); eqByName.get(n).add(eq); }
    else nullNames.add(n);
  }
  const keyOf = (ex) => {
    const norm = normalizeExerciseName(ex?.name);
    if (isTime(norm, ex?.name)) return { key: `${norm}|`, norm, equipment: null };
    let eq = resolveHistoryEquipment(ex);
    if (!eq) { const s = eqByName.get(norm); if (s && s.size === 1) eq = [...s][0]; }
    return { key: `${norm}|${eq || ''}`, norm, equipment: eq || null };
  };
  const variantCount = (norm) => {
    if (timeByName.get(norm)) return 1; // time-measured: one variant
    const size = eqByName.get(norm)?.size || 0;
    return size + (nullNames.has(norm) && size !== 1 ? 1 : 0);
  };
  const isMulti = (norm) => variantCount(norm) > 1;
  const labelFor = (name, equipment) =>
    (equipment && isMulti(normalizeExerciseName(name))) ? variantLabel(name, equipment) : name;
  return { keyOf, isMulti, labelFor };
};

// Label of each exercise of ONE session (a report of a single session): a name done with more than one
// implement in that session always carries it ("Elevaciones Laterales · polea" / "· mancuerna"); anything else
// keeps its name. Time-measured exercises never split. `nameOf` lets a caller print another spelling of the
// name (display only). Returns (ex) => label.
export const makeSessionLabeler = (exercises, nameOf = (n) => n) => {
  const implementsByName = new Map();
  for (const e of Array.isArray(exercises) ? exercises : []) {
    if (!e?.name || isTimeMeasured(e.name)) continue;
    const eq = resolveHistoryEquipment(e);
    if (!eq) continue;
    const k = normalizeExerciseName(e.name);
    implementsByName.set(k, (implementsByName.get(k) || new Set()).add(eq));
  }
  return (e) => {
    const eq = resolveHistoryEquipment(e);
    const name = nameOf(e.name);
    return eq && (implementsByName.get(normalizeExerciseName(e.name))?.size || 0) > 1 ? variantLabel(name, eq) : name;
  };
};

// ── Implement offered / default when ADDING an exercise ──────────────────────────────
// Implements most recently used on every variant of the history: normalized name -> [implement] (newest first, unique).
// A list that asks for many names builds it once and passes it to defaultImplement.
export const implementsUsed = (history) => {
  const byName = new Map();
  for (const s of Array.isArray(history) ? history : []) {
    const t = Date.parse(s?.completedAt || s?.createdAt || '') || 0;
    for (const ex of (Array.isArray(s?.exercises) ? s.exercises : [])) {
      if (!ex?.equipment) continue;
      const key = normalizeExerciseName(ex.name);
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push([t, ex.equipment]);
    }
  }
  for (const [key, dated] of byName) byName.set(key, [...new Set(dated.sort((a, b) => b[0] - a[0]).map(([, eq]) => eq))]);
  return byName;
};
const usedImplements = (name, history) => implementsUsed(history).get(normalizeExerciseName(name)) ?? [];

// Implement a variant starts with when it is added to a session:
//   last one used on that variant (only if the variant offers it) -> first one the families table offers -> the exercise's own
//   metadata (custom exercises) -> null ("sin definir"). Never a guess.
// Un implemento que la variante de la tabla no ofrece (p. ej. Remo Mancuerna guardado como peso corporal) no es válido: se usa el primero
// que ofrece. Una variante que no ofrece ninguno ("sin definir") o que no está en la tabla deja pasar lo que venga.
export const fitImplement = (name, equipment) => {
  const offered = getFamilyEntry(name)?.equipment;
  return Array.isArray(offered) && offered.length && !offered.includes(equipment) ? offered[0] : equipment;
};

export const defaultImplement = (name, history, used = implementsUsed(history)) => {
  const last = (used.get(normalizeExerciseName(name)) ?? []).find((eq) => fitImplement(name, eq) === eq); // el último usado QUE la variante ofrece
  if (last) return last;
  const entry = getFamilyEntry(name);
  // A variant of the table: what it offers decides ("sin definir" when it offers nothing, e.g.
  // Tibial Anterior); the metadata is only the fallback of exercises that are not in the table.
  if (entry) return entry.equipment[0] ?? null;
  return getExerciseMeta(name).equipment || null;
};

// Implements to list first ("Esta variante") in the session's implement select: what the table
// offers for the variant; for a variant that is not in the table, what it was used with.
export const offeredImplements = (name, history) => {
  const offered = getFamilyEntry(name)?.equipment;
  if (offered && offered.length) return [...offered];
  const own = getExerciseMeta(name).equipment;
  const out = usedImplements(name, history);
  if (own && !out.includes(own)) out.push(own);
  return out;
};
