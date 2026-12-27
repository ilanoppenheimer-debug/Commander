// La lógica del selector de ejercicios, compartida por los dos diseños. Pura: lee la metadata y el historial, no escribe nada.
import { DEFAULT_EXERCISE_DB, catalogMuscleFor } from '../constants/gymConstants';
import { SELECTOR_TABLE_NAMES, isHiddenFromSelector, familyGroup, getFamilyEntry } from '../constants/exerciseFamilies';
import { resolveFamily, resolveMuscleGroup } from '../constants/exerciseMetadata';
import { normalizeExerciseName, sameExercise } from './exerciseName';

const DIA = 86400000;
const SEMANAS_4 = 28 * DIA;
const ULTIMOS = 20;

/**
 * Los nombres del selector, en orden alfabético: catálogo + tabla de familias (las variantes nuevas solo están ahí) + los propios,
 * sin los que se sacaron (viejos, duplicados u ocultos: ver exerciseFamilies.js) y sin repetir el mismo escrito distinto.
 */
export const nombresDelSelector = (customExercises) => {
  // Uno propio que es el mismo ejercicio que una variante de la tabla ES esa variante: queda fuera.
  const propios = Array.isArray(customExercises) ? customExercises.filter(Boolean).filter((n) => !getFamilyEntry(n)) : [];
  const porIdentidad = new Map();
  for (const n of [...DEFAULT_EXERCISE_DB, ...SELECTOR_TABLE_NAMES, ...propios]) {
    const k = normalizeExerciseName(n);
    if (k && !porIdentidad.has(k) && !isHiddenFromSelector(n)) porIdentidad.set(k, n);
  }
  return [...porIdentidad.values()].sort((a, b) => a.localeCompare(b, 'es'));
};

// ── Grupo muscular ──────────────────────────────────────────────────────────
/** El grupo de un ejercicio: el de su familia si la tabla lo tiene; si no, el del catálogo y después el propio. */
export const grupoDe = (name) => {
  const { group, source } = resolveMuscleGroup(name);
  return source === 'familia' ? group : (catalogMuscleFor(name) || group || null);
};
export const GRUPOS = [
  { id: 'chest', label: 'Pecho' }, { id: 'back', label: 'Espalda' }, { id: 'legs', label: 'Piernas' }, { id: 'shoulders', label: 'Hombros' },
  { id: 'arms', label: 'Brazos' }, { id: 'core', label: 'Core' }, { id: 'cardio', label: 'Cardio' },
];
const TAMBIEN = { glutes: 'legs', hamstrings: 'legs' }; // grupos del catálogo que van en Piernas
/** El grupo del selector (un id de GRUPOS) al que pertenece un grupo muscular, o null. */
export const grupoDelSelector = (grupo) => GRUPOS.find((g) => g.id === (TAMBIEN[grupo] ?? grupo))?.id ?? null;
export const delGrupo = (nombres, id) => nombres.filter((n) => grupoDelSelector(grupoDe(n)) === id);

// ── Familias ────────────────────────────────────────────────────────────────
/** nombre -> su familia (la elegida, la de la tabla o el propio nombre). */
export const familiasDe = (nombres) => new Map(nombres.map((n) => [n, resolveFamily(n)]));
/** familia normalizada -> cuántos ejercicios de la lista tiene. */
export const tamanosDe = (familias) => {
  const tamanos = new Map();
  for (const f of familias.values()) { const k = normalizeExerciseName(f); tamanos.set(k, (tamanos.get(k) || 0) + 1); }
  return tamanos;
};
/** Los nombres por familia: [{ key, label, names, total, group }]. `total`: las variantes de toda la lista, no solo las de `nombres`. */
export const porFamilia = (nombres, familias, tamanos) => {
  const grupos = new Map();
  for (const n of nombres) {
    const label = familias.get(n) ?? n;
    const key = normalizeExerciseName(label);
    if (!grupos.has(key)) grupos.set(key, { key, label, names: [], total: tamanos.get(key) || 1 });
    grupos.get(key).names.push(n);
  }
  const lista = [...grupos.values()];
  for (const g of lista) {
    // El de la familia en la tabla; si no tiene, el más común entre sus variantes.
    const cuenta = new Map();
    for (const n of g.names) { const m = grupoDe(n); if (m) cuenta.set(m, (cuenta.get(m) || 0) + 1); }
    g.group = familyGroup(g.label) || [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  }
  return lista.sort((a, b) => a.label.localeCompare(b.label, 'es'));
};
/** Una familia de una sola variante es una fila normal. */
export const esFilaSola = (g) => g.total <= 1 && g.names.length === 1;

// ── Búsqueda ────────────────────────────────────────────────────────────────
/** Por el nombre Y por el de la familia («Split» encuentra Sentadilla Búlgara), sin tildes ni mayúsculas. */
export const buscarEjercicios = (nombres, familias, texto) => {
  const q = normalizeExerciseName(texto);
  return nombres.filter((n) => normalizeExerciseName(n).includes(q) || normalizeExerciseName(familias.get(n) ?? '').includes(q));
};
/** Los mismos resultados, primero los que empiezan con lo escrito. */
export const empiezanPrimero = (nombres, texto) => {
  const q = normalizeExerciseName(texto);
  const empieza = (n) => normalizeExerciseName(n).startsWith(q);
  return [...nombres.filter(empieza), ...nombres.filter((n) => !empieza(n))];
};

// ── Recientes ───────────────────────────────────────────────────────────────
/** Los nombres usados desde `corte`, tal como se guardaron, del más nuevo al más antiguo. */
export const usadosDesde = (history, corte) => {
  const vistos = new Set();
  if (!Array.isArray(history)) return [];
  for (const s of [...history].sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))) {
    if (new Date(s.completedAt).getTime() < corte) continue;
    for (const ex of (s.exercises || [])) if (ex?.name) vistos.add(ex.name);
  }
  return [...vistos];
};
export const corteDeRecientes = (ahora = Date.now()) => ahora - SEMANAS_4;
/** Los de las últimas 4 semanas, como están en la lista y sin repetir; si no hay, los últimos 20 distintos de todo el historial. */
export const recientesDe = (history, nombres, ahora = Date.now()) => {
  const conFecha = Array.isArray(history) ? history.filter((s) => Date.parse(s?.completedAt || '')) : [];
  const enLista = new Map(nombres.map((n) => [normalizeExerciseName(n), n]));
  const propios = (usados) => [...new Set(usados.map((n) => enLista.get(normalizeExerciseName(n))).filter(Boolean))];
  const nuevos = propios(usadosDesde(conFecha, corteDeRecientes(ahora)));
  return nuevos.length ? nuevos : propios(usadosDesde(conFecha, -Infinity)).slice(0, ULTIMOS);
};

/** Las filas propias que son este ejercicio (todas sus escrituras); vacío si es del catálogo o de la tabla: esos no se eliminan. */
export const propiosIguales = (name, customExercises) => (
  getFamilyEntry(name) || DEFAULT_EXERCISE_DB.some((n) => sameExercise(n, name)) || !Array.isArray(customExercises)
    ? [] : customExercises.filter((n) => sameExercise(n, name)));
