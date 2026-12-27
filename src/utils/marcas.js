// Zona 8 · A1: las marcas y el total, calculados del historial al mostrar. Puro, de solo lectura y sin nada guardado.
// Una marca es un hecho (se levantó más que antes), no una opinión. Reglas: docs/design/zona8-ahora/PLAN.md, sección 1.
import { buildDisplayNameIndex, displayNameFor, normalizeExerciseName } from './exerciseName';
import { canonicalExerciseName } from '../constants/exerciseFamilies';
import { resolveHistoryEquipment, variantLabel, isTimeMeasured } from './exerciseVariant';
import { isTimedExercise } from './bestSet';
import { estimate1RM } from './strengthMath';
import { ejercicios, entradaDe, fijados, numeroDelCoach } from './progresoData';

export const LEVANTAMIENTOS = ['sentadilla', 'press banca', 'peso muerto'].map(canonicalExerciseName); // los del catálogo, con barra y sin variantes
export const REPS_TABLA = [1, 2, 3, 4, 5, 6, 8, 10, 12];
export const MAX_REPS = 12; // con peso; sin lastre no hay tope
export const ESCALONES = 6;
export const REPS_HOJA = Array.from({ length: MAX_REPS }, (_, i) => i + 1); // los del selector de la hoja de un levantamiento

const lista = (v) => (Array.isArray(v) ? v : []);
const num = (v) => parseFloat(v) || 0;
const tiempo = (s) => Date.parse(s?.completedAt || s?.createdAt || '') || 0;
// Hecha (`completed` ausente, como en Strong, cuenta) y sin calentamiento. Las reps o el tiempo se piden donde toca.
const cuenta = (s) => !!s && s.completed !== false && s.type !== 'warmup';

// Del más antiguo al más nuevo; con la misma hora, por orden de guardado, para que el resultado no dependa de cómo llegue.
const enOrden = (history) => lista(history).filter(Boolean).map((s, i) => [s, i])
  .sort(([a, i], [b, j]) => tiempo(a) - tiempo(b) || (a._id ?? i) - (b._id ?? j)).map(([s]) => s);

const esLevantamiento = new Set(LEVANTAMIENTOS.map(normalizeExerciseName));

/**
 * Un grupo por ejercicio (nombre + implemento) con sus sesiones en orden: [{ sesion, t, series, ajenas }].
 * Una aparición sin implemento:
 *   · en Sentadilla, Press Banca y Peso Muerto es siempre de barra;
 *   · en los demás, va al único implemento del nombre; si el nombre tiene varios, queda en `ajenas` de todos: sirve de
 *     serie anterior y no da marcas.
 * Por tiempo no se separa por implemento.
 */
const agrupar = (sesiones) => {
  const implemento = (ex, norm) => (isTimeMeasured(ex.name) ? null : resolveHistoryEquipment(ex) || (esLevantamiento.has(norm) ? 'barbell' : null));
  const apariciones = sesiones.flatMap((sesion) => lista(sesion.exercises).filter((ex) => ex?.name).map((ex) => {
    const norm = normalizeExerciseName(ex.name);
    return { sesion, norm, eq: implemento(ex, norm), series: lista(ex.sets).filter(cuenta) };
  })).filter((a) => a.series.length);
  const implementos = new Map(); // nombre -> Set
  for (const { norm, eq } of apariciones) {
    if (!implementos.has(norm)) implementos.set(norm, new Set());
    if (eq) implementos.get(norm).add(eq);
  }
  const grupos = new Map();
  for (const { sesion, norm, eq, series } of apariciones) {
    const suyos = [...implementos.get(norm)];
    const destinos = eq ? [eq] : suyos.length ? suyos : [null];
    const ajena = !eq && suyos.length > 1;
    for (const equipment of destinos) {
      const key = `${norm}|${equipment || ''}`;
      if (!grupos.has(key)) grupos.set(key, { key, norm, equipment, varios: suyos.length > 1, sesiones: [] });
      const g = grupos.get(key);
      let fila = g.sesiones.at(-1);
      if (fila?.sesion !== sesion) { fila = { sesion, t: tiempo(sesion), series: [], ajenas: [] }; g.sesiones.push(fila); }
      (ajena ? fila.ajenas : fila.series).push(...series);
    }
  }
  return grupos;
};
const todasDe = (fila) => [...fila.series, ...fila.ajenas];
// El RPE anotado en la serie de ese peso y esas reps; si hay varias, el menor. null sin anotar. Solo informa: no decide nada.
const rpeDe = (series, peso, reps) => {
  const anotados = series.filter((s) => num(s.weight) === peso && num(s.reps) === reps).map((s) => num(s.rpe)).filter((v) => v > 0);
  return anotados.length ? Math.min(...anotados) : null;
};

// ── Total y tabla ───────────────────────────────────────────────────────────
// Para cada número de reps de la tabla, el mayor peso con esas reps o más, y la primera vez que se logró.
const tablaDe = (grupo, ultimaSesion) => REPS_TABLA.flatMap((reps) => {
  let mejor = null;
  for (const { sesion, t, series } of grupo?.sesiones ?? []) {
    for (const s of series) {
      const peso = num(s.weight);
      if (peso > 0 && num(s.reps) >= reps && peso > (mejor?.peso ?? 0)) mejor = { reps, peso, t, sesion, ultima: sesion === ultimaSesion };
    }
  }
  return mejor ? [mejor] : [];
});

/**
 * La escalera en el tiempo de un levantamiento a `reps` exactas: cada récord de peso en series de ese número de reps, del
 * primero al último: [{ peso, hechas, rpe, t, sesion, ultima }]. El último es el mayor peso levantado a esas reps.
 */
export const recordsDe = (levantamiento, reps) => {
  const salida = [];
  let record = 0;
  for (const { sesion, t, series } of levantamiento?.grupo?.sesiones ?? []) {
    const peso = Math.max(0, ...series.filter((s) => num(s.reps) === reps).map((s) => num(s.weight)));
    if (peso <= record) continue;
    record = peso;
    salida.push({ peso, hechas: reps, rpe: rpeDe(series, peso, reps), t, sesion, ultima: sesion === levantamiento.ultimaSesion });
  }
  return salida;
};

/** Las reps con que abre la hoja: las de la serie del mayor peso (si hay varias, la de más reps); con más de 12 o sin datos, 1. */
export const repsDelMaximo = (levantamiento) => {
  const series = (levantamiento?.grupo?.sesiones ?? []).flatMap((f) => f.series);
  const reps = Math.max(0, ...series.filter((s) => num(s.weight) === levantamiento.peso).map((s) => num(s.reps)));
  return REPS_HOJA.includes(reps) ? reps : 1;
};

const total = (history, grupos, entradas, ultimaSesion) => {
  const levantamientos = LEVANTAMIENTOS.map((name) => {
    const grupo = grupos.get(`${normalizeExerciseName(name)}|barbell`);
    const tabla = tablaDe(grupo, ultimaSesion);
    const mejor = tabla[0] ?? null; // la de 1 rep o más es el mayor peso levantado
    const entrada = mejor ? entradaDe(entradas, { name, equipment: 'barbell' }) : null;
    return {
      name, equipment: 'barbell', peso: mejor?.peso ?? null, t: mejor?.t ?? null, sesion: mejor?.sesion ?? null, tabla,
      estimado: entrada ? numeroDelCoach(history, entrada) : null,
      grupo: grupo ?? null, ultimaSesion,
    };
  });
  const suma = (campo) => (levantamientos.every((l) => l[campo] != null) ? levantamientos.reduce((a, l) => a + l[campo], 0) : null);
  return { levantamientos, kg: suma('peso'), estimado: suma('estimado') };
};

// ── Marcas ──────────────────────────────────────────────────────────────────
// La marca de una sesión: si alguna supera el mayor peso que se había levantado en el ejercicio, la más pesada; si no, la
// de mayor 1RM estimado (y, sin estimado, la de más peso y después más reps).
const mejorDe = (candidatas, tope) => {
  const pesadas = candidatas.filter((c) => c.peso > tope);
  const comparar = pesadas.length ? (c, m) => c.peso - m.peso || c.reps - m.reps : (c, m) => c.est - m.est || c.peso - m.peso || c.reps - m.reps;
  return (pesadas.length ? pesadas : candidatas).reduce((m, c) => (!m || comparar(c, m) > 0 ? c : m), null);
};

// Las marcas de un grupo. `previas` guarda, de las sesiones anteriores, las reps más altas hechas con cada peso: basta para
// saber si algo ya se igualó (mismo peso o más, con las mismas reps o más) y con qué compararlo.
const marcasDeRepeticiones = (grupo) => {
  const cuerpo = !grupo.equipment || grupo.equipment === 'bodyweight';
  const previas = new Map();
  const salida = [];
  for (const sesion of grupo.sesiones) {
    const series = sesion.series.filter((s) => num(s.reps) > 0 && (cuerpo || num(s.weight) > 0));
    const candidatas = [];
    for (const s of series) {
      const peso = num(s.weight);
      const reps = num(s.reps);
      if (peso > 0 && reps > MAX_REPS) continue;
      let igualada = false;
      let menor = null; // el mayor peso, menor que este, hecho con esas reps o más
      for (const [w, r] of previas) {
        if (r < reps) continue;
        if (w >= peso) { igualada = true; break; }
        if (menor == null || w > menor) menor = w;
      }
      if (igualada) continue;
      // «Antes» es una serie real: su peso y sus reps (con ese peso, las más altas).
      const antes = menor != null ? { peso: menor, reps: previas.get(menor), masReps: false }
        : previas.has(peso) ? { peso, reps: previas.get(peso), masReps: true } : null;
      if (antes) candidatas.push({ peso, reps, antes, est: estimate1RM(peso, reps, s.rpe) ?? 0 });
    }
    const marca = mejorDe(candidatas, Math.max(0, ...previas.keys()));
    if (marca) {
      const { est, ...datos } = marca;
      salida.push({ ...datos, rpe: rpeDe(series, marca.peso, marca.reps), tipo: cuerpo && marca.peso === 0 ? 'cuerpo' : 'peso', sesion: sesion.sesion, t: sesion.t });
    }
    for (const s of todasDe(sesion).filter((x) => num(x.reps) > 0 && (cuerpo || num(x.weight) > 0))) {
      const w = num(s.weight);
      previas.set(w, Math.max(previas.get(w) ?? 0, num(s.reps)));
    }
  }
  return salida;
};

const marcasDeTiempo = (grupo) => {
  let previa = 0;
  const salida = [];
  for (const sesion of grupo.sesiones) {
    const segundos = Math.max(0, ...sesion.series.map((s) => num(s.seconds)));
    if (previa > 0 && segundos > previa) salida.push({ tipo: 'tiempo', segundos, antes: { segundos: previa }, sesion: sesion.sesion, t: sesion.t });
    previa = Math.max(previa, segundos, ...sesion.ajenas.map((s) => num(s.seconds)));
  }
  return salida;
};

// Qué cuenta una escalera: peso; reps en «mismo peso, más reps» (también el peso corporal sin lastre, que siempre es ese
// caso); segundos por tiempo.
export const unidadDe = (marca) => (marca.tipo === 'tiempo' ? 'segundos' : marca.antes.masReps ? 'reps' : 'peso');

/**
 * Los escalones de una marca, del más antiguo al más nuevo, hasta ella: récords de peso a esas reps o más; de reps con ese
 * peso o más; o de duración (`unidadDe`). Los últimos `ESCALONES`; con menos de dos no hay escalera.
 */
export const escalera = (marca) => {
  const unidad = unidadDe(marca);
  const valorDe = unidad === 'segundos' ? (s) => num(s.seconds)
    : unidad === 'reps' ? (s) => (num(s.weight) >= marca.peso ? num(s.reps) : 0)
      : (s) => (num(s.reps) >= marca.reps ? num(s.weight) : 0);
  const pasos = [];
  let record = 0;
  for (const fila of marca.grupo.sesiones) {
    const valor = Math.max(0, ...todasDe(fila).map(valorDe));
    if (valor > record) { record = valor; pasos.push({ valor, t: fila.t, sesion: fila.sesion }); }
    if (fila.sesion === marca.sesion) break;
  }
  return pasos.length < 2 ? [] : pasos.slice(-ESCALONES);
};

/**
 * Todo lo de la portada: { total: { levantamientos, kg, estimado }, marcas }. `marcas` son las de los ejercicios con estrella
 * (la misma regla de Progreso), de la más nueva a la más antigua; `nueva` es la de la última sesión del historial.
 */
export const resumenDeMarcas = (history) => {
  const sesiones = enOrden(history);
  const ultimaSesion = sesiones.at(-1) ?? null;
  const grupos = agrupar(sesiones);
  const entradas = ejercicios(history);
  const nombres = buildDisplayNameIndex(history);
  const conEstrella = new Set(fijados(history, entradas).map((e) => normalizeExerciseName(e.name)));
  const marcas = [...grupos.values()].filter((g) => conEstrella.has(g.norm)).flatMap((grupo) => {
    const name = canonicalExerciseName(displayNameFor(nombres, grupo.norm));
    const porTiempo = isTimedExercise(name, grupo.sesiones.flatMap(todasDe));
    const comun = { key: grupo.key, name, equipment: grupo.equipment, label: grupo.varios ? variantLabel(name, grupo.equipment) : name, grupo };
    return (porTiempo ? marcasDeTiempo(grupo) : marcasDeRepeticiones(grupo)).map((m) => ({ ...comun, ...m, nueva: m.sesion === ultimaSesion }));
  });
  marcas.sort((a, b) => b.t - a.t || a.label.localeCompare(b.label, 'es'));
  return { total: total(history, grupos, entradas, ultimaSesion), marcas };
};
