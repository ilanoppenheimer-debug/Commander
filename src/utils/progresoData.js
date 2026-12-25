// Pestaña Progreso del diseño nuevo (zona 7, P1): qué ejercicios hay, cuáles van fijados, el número del Coach y las listas.
// Puro y de solo lectura, salvo `alternarEstrella`. No calcula 1RM por su cuenta: usa trendData, strengthMath y el texto del Coach.
import { buildDisplayNameIndex, displayNameFor, normalizeExerciseName } from './exerciseName';
import { canonicalExerciseName } from '../constants/exerciseFamilies';
import { makeVariantMatcher, resolveHistoryEquipment, variantLabel, isTimeMeasured } from './exerciseVariant';
import { trendKind, buildTrendPoints } from './trendData';
import { buildExerciseShareText } from './exerciseHistoryLines';
import { estimate1RM } from './strengthMath';
import { formatNum } from './weightUtils';
import { isTimedExercise } from './bestSet';
import { favoritosDe1RM, plano } from './historyView';
import { getTracked1RM, setTracked1RM, hasAnyTracked1RMSelection, getExerciseMeta } from '../constants/exerciseMetadata';
import { isComparable1RMEquipment } from '../constants/gymConstants';

const lista = (v) => (Array.isArray(v) ? v : []);
const num = (v) => parseFloat(v) || 0;
const fecha = (s) => s?.completedAt || s?.createdAt || '';
const tiempo = (s) => Date.parse(fecha(s)) || 0;

// Solo series hechas y con algo anotado. `completed` ausente (sesiones antiguas, Strong) cuenta como hecha.
const hecha = (s) => !!s && s.completed !== false && (num(s.reps) > 0 || num(s.seconds) > 0 || num(s.weight) > 0);

/**
 * Todos los ejercicios del historial, por número de sesiones: [{ key, name, equipment, label, kind, count }].
 * Un nombre con más de un implemento va separado (como trendEntries); con uno o ninguno, `equipment` es null (por nombre, igual
 * que hoy al graficar y al enviar al Coach). `kind`: 'comparable' | 'reference' | 'corporal' | 'tiempo' | 'otro'.
 */
export const ejercicios = (history) => {
  const nombres = buildDisplayNameIndex(history);
  const porNombre = new Map(); // nombre normalizado -> { apariciones: [{ eq, ex, sesion }] }
  for (const sesion of lista(history)) {
    for (const ex of lista(sesion?.exercises)) {
      if (!ex?.name || !lista(ex.sets).some(hecha)) continue;
      const n = normalizeExerciseName(ex.name);
      if (!porNombre.has(n)) porNombre.set(n, []);
      porNombre.get(n).push({ eq: resolveHistoryEquipment(ex), ex, sesion });
    }
  }
  const salida = [];
  for (const [n, apariciones] of porNombre) {
    const name = canonicalExerciseName(displayNameFor(nombres, n));
    const porTiempo = isTimeMeasured(name);
    const implementos = porTiempo ? [] : [...new Set(apariciones.map((a) => a.eq).filter(Boolean))];
    const variantes = implementos.length > 1 ? implementos : [null];
    for (const equipment of variantes) {
      const coincide = makeVariantMatcher(name, equipment);
      const suyas = apariciones.filter((a) => coincide(a.ex));
      const series = suyas.flatMap((a) => a.ex.sets.filter(hecha));
      const implemento = equipment ?? implementos[0] ?? null;
      const kind = porTiempo || isTimedExercise(name, series) ? 'tiempo'
        : implemento === 'bodyweight' ? 'corporal' : trendKind(implemento) || 'otro';
      salida.push({
        key: `${n}|${equipment || ''}`, name, equipment, kind, implemento,
        label: equipment ? variantLabel(name, equipment) : name,
        count: new Set(suyas.map((a) => a.sesion)).size,
      });
    }
  }
  return salida.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
};

// La entrada de un ejercicio de una sesión: la de su implemento si el nombre va separado; si no, la del nombre.
export const entradaDe = (entradas, ex) => {
  const suyas = entradas.filter((e) => e.key.startsWith(`${normalizeExerciseName(ex.name)}|`));
  const eq = resolveHistoryEquipment(ex);
  return suyas.find((e) => e.equipment === eq) || suyas[0] || null;
};

export const buscar = (entradas, texto) => {
  const q = plano(texto).trim();
  return q ? entradas.filter((e) => plano(e.label).includes(q)) : entradas;
};

// ── Fijados ─────────────────────────────────────────────────────────────────
const comparable = (ex) => isComparable1RMEquipment(ex.equipment || getExerciseMeta(ex.name)?.equipment || null);
const nombresFijados = (history) => favoritosDe1RM(history, { tracked: getTracked1RM, hasSelection: hasAnyTracked1RMSelection(), comparable });

// Las variantes de los nombres fijados, en el orden de favoritosDe1RM.
export const fijados = (history, entradas = ejercicios(history)) => nombresFijados(history)
  .flatMap((n) => entradas.filter((e) => normalizeExerciseName(e.name) === normalizeExerciseName(n)));

// Lo único que se escribe en Progreso. La primera vez, los que se mostraban por defecto quedan marcados también.
export const alternarEstrella = (history, name) => {
  const antes = nombresFijados(history);
  const estaba = antes.some((n) => normalizeExerciseName(n) === normalizeExerciseName(name));
  if (!hasAnyTracked1RMSelection()) antes.forEach((n) => setTracked1RM(n, true));
  setTracked1RM(name, !estaba);
  return !estaba;
};

// ── El número grande ────────────────────────────────────────────────────────
// El mismo que recibe el Coach, porque sale de su texto: null si ese texto no trae la línea de 1RM.
export const numeroDelCoach = (history, { name, equipment }) => {
  const texto = buildExerciseShareText(name, history, { count: 6, equipment });
  const m = texto?.match(/^1RM estimado: ([\d.]+) kg/m);
  return m ? Number(m[1]) : null;
};

// ── Curva ───────────────────────────────────────────────────────────────────
export const PERIODOS_CURVA = [['3m', '3 meses', 91], ['1a', '1 año', 365], ['todo', 'Todo', null]];
export const curva = (history, entrada) => (entrada.kind === 'comparable' || entrada.kind === 'reference'
  ? buildTrendPoints(entrada.name, entrada.equipment, history) : []);
export const enPeriodo = (puntos, periodo, now = Date.now()) => {
  const dias = PERIODOS_CURVA.find(([id]) => id === periodo)?.[2];
  return dias ? puntos.filter((p) => now - p.date.getTime() <= dias * 86400000) : puntos;
};
// El punto más alto de toda la historia; a igualdad, el más reciente.
export const mejorPunto = (puntos) => puntos.reduce((m, p) => (!m || p.est1RM >= m.est1RM ? p : m), null);

// ── Listas ──────────────────────────────────────────────────────────────────
const porPeso = (a, b) => num(a.weight) - num(b.weight) || num(a.reps) - num(b.reps);
const mayor = (series, comparar) => series.reduce((m, s) => (!m || comparar(s, m) >= 0 ? s : m), null);

/**
 * Una fila por sesión, la más reciente primero: { sesion, t, series, mejor, est, rpe }.
 * `series`: las hechas (las de solo peso no, si hay alguna con reps o tiempo), sin calentamiento salvo que no haya otra cosa. `mejor`: la del estimado del día (la misma cuenta de la
 * curva); sin estimado, la de más peso y reps; por tiempo, la más larga.
 */
export const filas = (history, entrada, puntos = curva(history, entrada)) => {
  const coincide = makeVariantMatcher(entrada.name, entrada.equipment);
  const estimados = new Map(puntos.map((p) => [p.date.getTime(), p.est1RM]));
  const salida = [];
  for (const sesion of lista(history)) {
    const todas = lista(sesion?.exercises).filter((ex) => ex?.name && coincide(ex)).flatMap((ex) => lista(ex.sets).filter(hecha));
    if (!todas.length) continue;
    const conRepsOTiempo = todas.filter((s) => num(s.reps) > 0 || num(s.seconds) > 0);
    const validas = conRepsOTiempo.length ? conRepsOTiempo : todas;
    const trabajo = validas.filter((s) => s.type !== 'warmup');
    const series = trabajo.length ? trabajo : validas;
    let est = estimados.get(tiempo(sesion)) ?? null;
    let mejor;
    if (entrada.kind === 'tiempo') mejor = mayor(series, (a, b) => num(a.seconds) - num(b.seconds));
    else {
      mejor = est != null ? series.find((s) => formatNum(estimate1RM(s.weight, s.reps, s.rpe)) === est) : null;
      if (!mejor) { mejor = mayor(series, porPeso); est = null; }
    }
    const rpes = series.map((s) => num(s.rpe)).filter((v) => v > 0);
    salida.push({ sesion, t: tiempo(sesion), series, mejor, est, rpe: rpes.length ? Math.max(...rpes) : null });
  }
  return salida.sort((a, b) => b.t - a.t);
};

// Las 10 mejores: con 1RM por estimado; por tiempo, por duración; el resto por lastre o peso y después reps. A igualdad, la
// más reciente.
export const mejores = (todas, entrada, n = 10) => {
  const porEstimado = entrada.kind === 'comparable' || entrada.kind === 'reference';
  const comparar = porEstimado ? (a, b) => (a.est ?? -1) - (b.est ?? -1) || porPeso(a.mejor, b.mejor)
    : entrada.kind === 'tiempo' ? (a, b) => num(a.mejor.seconds) - num(b.mejor.seconds)
      : (a, b) => porPeso(a.mejor, b.mejor);
  return [...todas].sort((a, b) => comparar(b, a) || b.t - a.t).slice(0, n);
};

// ── Textos de las filas (solo pantalla) ─────────────────────────────────────
const es = (v) => String(v).replace('.', ',');
export const redondo = (v) => es(Math.round(v * 2) / 2); // como el número grande
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
// Igual que el detalle: «PC» es peso corporal (o equipo sin definir); en cualquier otro equipo, sin peso es «—».
const carga = (set, implemento) => {
  const w = num(set.weight);
  if (implemento === 'bodyweight') return w > 0 ? `PC+${es(w)}` : 'PC';
  return w > 0 ? es(w) : implemento ? '—' : 'PC';
};
const hecho = (set) => (num(set.reps) > 0 ? es(num(set.reps)) : num(set.seconds) > 0 ? mmss(parseInt(set.seconds, 10)) : '—');
export const textoSerie = (set, implemento) => `${carga(set, implemento)} × ${hecho(set)}`;
// «PC × 8 · 8 · 7»; cada cambio de lastre lleva el suyo.
export const textoSeries = (series, implemento) => series.reduce((partes, set, i) => {
  const c = carga(set, implemento);
  partes.push(i > 0 && c === carga(series[i - 1], implemento) ? hecho(set) : `${c} × ${hecho(set)}`);
  return partes;
}, []).join(' · ');

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const fechaCorta = (t, now = Date.now()) => {
  const d = new Date(t || NaN);
  if (Number.isNaN(d.getTime())) return '—';
  const año = d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${String(d.getFullYear()).slice(2)}`;
  return `${d.getDate()} ${MESES[d.getMonth()]}${año}`;
};
export const mesDe = (t, conAño) => { const d = new Date(t); const m = MESES[d.getMonth()]; return `${m[0].toUpperCase()}${m.slice(1)}${conAño ? ` ${String(d.getFullYear()).slice(2)}` : ''}`; };
