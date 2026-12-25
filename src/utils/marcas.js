// Zona 8 · A1: las marcas y el total, calculados del historial al mostrar. Puro, de solo lectura y sin nada guardado.
// Una marca es un hecho (se levantó más que antes), no una opinión. Reglas: docs/design/zona8-ahora/PLAN.md, sección 1.
import { buildDisplayNameIndex, displayNameFor, normalizeExerciseName } from './exerciseName';
import { canonicalExerciseName } from '../constants/exerciseFamilies';
import { createVariantIndex } from './exerciseVariant';
import { isTimedExercise } from './bestSet';
import { estimate1RM } from './strengthMath';
import { ejercicios, entradaDe, fijados, numeroDelCoach } from './progresoData';

export const LEVANTAMIENTOS = ['sentadilla', 'press banca', 'peso muerto'].map(canonicalExerciseName); // los del catálogo, con barra y sin variantes
export const REPS_TABLA = [1, 2, 3, 4, 5, 6, 8, 10, 12];
export const MAX_REPS = 12; // con peso; sin lastre no hay tope
export const ESCALONES = 6;

const lista = (v) => (Array.isArray(v) ? v : []);
const num = (v) => parseFloat(v) || 0;
const tiempo = (s) => Date.parse(s?.completedAt || s?.createdAt || '') || 0;
// Hecha (`completed` ausente, como en Strong, cuenta) y sin calentamiento. Las reps o el tiempo se piden donde toca.
const cuenta = (s) => !!s && s.completed !== false && s.type !== 'warmup';

// Del más antiguo al más nuevo; con la misma hora, por orden de guardado, para que el resultado no dependa de cómo llegue.
const enOrden = (history) => lista(history).filter(Boolean).map((s, i) => [s, i])
  .sort(([a, i], [b, j]) => tiempo(a) - tiempo(b) || (a._id ?? i) - (b._id ?? j)).map(([s]) => s);

// Un grupo por ejercicio (nombre + implemento, con la regla de los informes: sin implemento se suma al único que tenga el
// nombre, y si tiene varios queda aparte) con sus sesiones en orden: [{ sesion, t, series }].
const agrupar = (sesiones) => {
  const indice = createVariantIndex(sesiones.flatMap((s) => lista(s.exercises)));
  const grupos = new Map();
  for (const sesion of sesiones) {
    for (const ex of lista(sesion.exercises)) {
      if (!ex?.name) continue;
      const series = lista(ex.sets).filter(cuenta);
      if (!series.length) continue;
      const { key, norm, equipment } = indice.keyOf(ex);
      if (!grupos.has(key)) grupos.set(key, { key, norm, equipment, sesiones: [] });
      const g = grupos.get(key);
      const ultima = g.sesiones.at(-1);
      if (ultima?.sesion === sesion) ultima.series.push(...series);
      else g.sesiones.push({ sesion, t: tiempo(sesion), series });
    }
  }
  return { grupos, indice };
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

const total = (history, grupos, entradas, ultimaSesion) => {
  const levantamientos = LEVANTAMIENTOS.map((name) => {
    const n = normalizeExerciseName(name);
    // Sin ningún implemento conocido en el nombre, el grupo sin implemento es el de la barra.
    const sinOtro = ![...grupos.values()].some((g) => g.norm === n && g.equipment);
    const grupo = grupos.get(`${n}|barbell`) ?? (sinOtro ? grupos.get(`${n}|`) : undefined);
    const tabla = tablaDe(grupo, ultimaSesion);
    const mejor = tabla[0] ?? null; // la de 1 rep o más es el mayor peso levantado
    const entrada = mejor ? entradaDe(entradas, { name, equipment: 'barbell' }) : null;
    return {
      name, equipment: 'barbell', peso: mejor?.peso ?? null, t: mejor?.t ?? null, sesion: mejor?.sesion ?? null, tabla,
      estimado: entrada ? numeroDelCoach(history, entrada) : null,
    };
  });
  const suma = (campo) => (levantamientos.every((l) => l[campo] != null) ? levantamientos.reduce((a, l) => a + l[campo], 0) : null);
  return { levantamientos, kg: suma('peso'), estimado: suma('estimado') };
};

// ── Marcas ──────────────────────────────────────────────────────────────────
// La mejor de las marcas de una sesión: la de mayor 1RM estimado y, si no hay, la de más peso (y después más reps).
const mejorDe = (candidatas) => candidatas.reduce((m, c) => (!m || (c.est - m.est || c.peso - m.peso || c.reps - m.reps) > 0 ? c : m), null);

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
      const antes = menor != null ? { peso: menor, reps, masReps: false }
        : previas.has(peso) ? { peso, reps: previas.get(peso), masReps: true } : null;
      if (antes) candidatas.push({ peso, reps, antes, est: estimate1RM(peso, reps, s.rpe) ?? 0 });
    }
    const marca = mejorDe(candidatas);
    if (marca) {
      const { est, ...datos } = marca;
      salida.push({ ...datos, tipo: cuerpo && marca.peso === 0 ? 'cuerpo' : 'peso', sesion: sesion.sesion, t: sesion.t });
    }
    for (const s of series) {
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
    previa = Math.max(previa, segundos);
  }
  return salida;
};

/**
 * Los escalones de una marca: los récords sucesivos a esas reps o más (por tiempo, de duración), del más antiguo al más nuevo,
 * hasta ella. Los últimos `ESCALONES`; con menos de dos no hay escalera.
 */
export const escalera = (marca) => {
  const pasos = [];
  let record = 0;
  for (const { sesion, t, series } of marca.grupo.sesiones) {
    const valor = Math.max(0, ...series.map((s) => (marca.tipo === 'tiempo' ? num(s.seconds) : num(s.reps) >= marca.reps ? num(s.weight) : 0)));
    if (valor > record) { record = valor; pasos.push({ valor, t, sesion }); }
    if (sesion === marca.sesion) break;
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
  const { grupos, indice } = agrupar(sesiones);
  const entradas = ejercicios(history);
  const nombres = buildDisplayNameIndex(history);
  const conEstrella = new Set(fijados(history, entradas).map((e) => normalizeExerciseName(e.name)));
  const marcas = [...grupos.values()].filter((g) => conEstrella.has(g.norm)).flatMap((grupo) => {
    const name = canonicalExerciseName(displayNameFor(nombres, grupo.norm));
    const porTiempo = isTimedExercise(name, grupo.sesiones.flatMap((s) => s.series));
    const comun = { key: grupo.key, name, equipment: grupo.equipment, label: indice.labelFor(name, grupo.equipment), grupo };
    return (porTiempo ? marcasDeTiempo(grupo) : marcasDeRepeticiones(grupo)).map((m) => ({ ...comun, ...m, nueva: m.sesion === ultimaSesion }));
  });
  marcas.sort((a, b) => b.t - a.t || a.label.localeCompare(b.label, 'es'));
  return { total: total(history, grupos, entradas, ultimaSesion), marcas };
};
