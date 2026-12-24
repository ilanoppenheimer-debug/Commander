// Editar una sesión guardada (zona 6, H4): el borrador, la fila que se escribiría y la comparación antes/después. Todo puro.
//
// El borrador envuelve la fila sin convertir nada: cada ejercicio y cada serie llevan `o`, su posición en la fila original (null si
// es nuevo), y `data`, el objeto tal cual. Cada operación anota en `tocados` qué quiso cambiar; antes de escribir se compara la
// fila original con la nueva y cualquier cambio que no esté anotado impide guardar.
import { swapExercise, dropSwapPlan } from './exerciseSwap';
import { getExerciseMeta } from '../constants/exerciseMetadata';
import { SET_TYPES } from '../constants/gymConstants';

const clonar = (v) => (v === undefined ? v : structuredClone(v));
const lista = (v) => (Array.isArray(v) ? v : []);
let serial = 0;
const clave = () => `n${++serial}`;
const nuevoId = (prefijo) => `${prefijo}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${++serial}`}`;

export const iguales = (a, b) => {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  const ka = Object.keys(a); const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && iguales(a[k], b[k]));
};

export const crearBorrador = (fila) => ({
  name: fila.name,
  tocados: [],
  ejercicios: lista(fila.exercises).map((ex, i) => {
    const { sets, ...data } = ex ?? {};
    return {
      k: clave(), o: i, data: ex ? clonar(data) : ex, conSeries: Array.isArray(sets),
      series: lista(sets).map((s, j) => ({ k: clave(), o: j, data: clonar(s) })),
    };
  }),
});

const filaDeEjercicio = (e) => (e.data == null && e.o != null && e.series.length === 0
  ? e.data
  : { ...e.data, ...(e.conSeries || e.series.length ? { sets: e.series.map((s) => s.data) } : {}) });

// La fila que se escribiría: la original más lo del borrador. `updatedAt` lo pone el guardado.
export const construirFila = (base, borrador) => {
  const fila = { ...base };
  if ((borrador.name ?? '') !== (base.name ?? '')) fila.name = borrador.name;
  if (Array.isArray(base.exercises) || borrador.ejercicios.length) fila.exercises = borrador.ejercicios.map(filaDeEjercicio);
  return fila;
};

// Empareja por id cuando es único en los dos lados; si no, por la posición original que anotó el borrador.
const emparejar = (antes, despues, origenes) => {
  const unico = (arr, id) => arr.filter((x) => x?.id === id).length === 1;
  const usados = new Set();
  return despues.map((el, j) => {
    let i = el?.id != null && unico(antes, el.id) && unico(despues, el.id) ? antes.findIndex((x) => x?.id === el.id) : origenes[j];
    if (i == null || i < 0 || i >= antes.length || usados.has(i)) i = null;
    else usados.add(i);
    return i;
  });
};

const campos = (a, b) => [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])]
  .filter((k) => !iguales(a?.[k], b?.[k]) || Object.prototype.hasOwnProperty.call(a ?? {}, k) !== Object.prototype.hasOwnProperty.call(b ?? {}, k));

// [{ clave, ruta }] de todo lo que difiere. `clave` es lo que se compara con `tocados`; `ruta` es lo que se puede registrar en el
// logger: nombres de campo y posiciones, nunca valores.
export const comparar = (base, fila, borrador) => {
  const cambios = [];
  const anota = (c, ruta) => cambios.push({ clave: c, ruta });
  for (const k of campos(base, fila)) if (k !== 'exercises' && k !== 'updatedAt') anota(k, k);
  if (!Array.isArray(base.exercises) || !Array.isArray(fila.exercises)) {
    if (!iguales(base.exercises, fila.exercises) && (lista(base.exercises).length || lista(fila.exercises).length)) {
      if (!Array.isArray(base.exercises)) fila.exercises.forEach((_, j) => anota(`+${borrador.ejercicios[j]?.k}`, `ejercicios[+${j}]`));
      else anota('exercises', 'ejercicios');
    }
    return cambios;
  }
  const antes = base.exercises; const despues = fila.exercises;
  const par = emparejar(antes, despues, borrador.ejercicios.map((e) => e.o));
  antes.forEach((_, i) => { if (!par.includes(i)) anota(`e${i}.-`, `ejercicios[${i}] (quitado)`); });
  let ultimo = -1;
  despues.forEach((ex, j) => {
    const i = par[j];
    if (i == null) { anota(`+${borrador.ejercicios[j]?.k}`, `ejercicios[+${j}]`); return; }
    if (i < ultimo) anota('orden', `ejercicios[${i}] (cambió de orden)`);
    ultimo = i;
    const a = antes[i];
    if (a == null || ex == null) { if (!iguales(a, ex)) anota(`e${i}`, `ejercicios[${i}]`); return; }
    for (const k of campos(a, ex)) if (k !== 'sets') anota(`e${i}.${k}`, `ejercicios[${i}].${k}`);
    if (!Array.isArray(a.sets)) {
      if (ex.sets !== undefined && !iguales(a.sets, ex.sets)) lista(ex.sets).forEach((_, n) => anota(`e${i}.+${borrador.ejercicios[j].series[n]?.k}`, `ejercicios[${i}].series[+${n}]`));
      return;
    }
    const sa = a.sets; const sd = lista(ex.sets);
    const ps = emparejar(sa, sd, lista(borrador.ejercicios[j]?.series).map((s) => s.o));
    sa.forEach((_, n) => { if (!ps.includes(n)) anota(`e${i}.s${n}.-`, `ejercicios[${i}].series[${n}] (quitada)`); });
    let previa = -1;
    sd.forEach((s, m) => {
      const n = ps[m];
      if (n == null) { anota(`e${i}.+${borrador.ejercicios[j].series[m]?.k}`, `ejercicios[${i}].series[+${m}]`); return; }
      if (n < previa) anota('orden', `ejercicios[${i}].series[${n}] (cambió de orden)`);
      previa = n;
      if (sa[n] == null || s == null) { if (!iguales(sa[n], s)) anota(`e${i}.s${n}`, `ejercicios[${i}].series[${n}]`); return; }
      for (const k of campos(sa[n], s)) anota(`e${i}.s${n}.${k}`, `ejercicios[${i}].series[${n}].${k}`);
    });
  });
  return cambios;
};

export const inesperados = (base, fila, borrador) => {
  const pedidos = new Set(borrador.tocados);
  return comparar(base, fila, borrador).filter((c) => !pedidos.has(c.clave)).map((c) => c.ruta);
};
export const hayCambios = (base, borrador) => comparar(base, construirFila(base, borrador), borrador).length > 0;

// ── Operaciones: cada una devuelve un borrador nuevo ────────────────────────
const conTocados = (b, ...claves) => ({ ...b, tocados: [...new Set([...b.tocados, ...claves])] });
const cambiaEjercicio = (b, ek, fn) => ({ ...b, ejercicios: b.ejercicios.map((e) => (e.k === ek ? fn(e) : e)) });
const marca = (e, resto) => (e.o == null ? [] : [`e${e.o}.${resto}`]); // lo nuevo ya está cubierto por su «+»

export const cambiarNombre = (b, name) => conTocados({ ...b, name }, 'name');

const vacio = (v) => v === undefined || v === null || v === '';
const mismo = (a, b) => (vacio(a) && vacio(b)) || (!vacio(a) && !vacio(b) && (String(a) === String(b) || Number(a) === Number(b)));

// Escribe `campo` en una serie. Vacío se guarda como lo guarda la sesión (''), nunca 0. Si lo escrito vale lo mismo que había, queda
// exactamente lo que había (un 60 numérico no se vuelve texto).
export const cambiarSerie = (b, ek, sk, campo, valor) => {
  const e = b.ejercicios.find((x) => x.k === ek); const s = e?.series.find((x) => x.k === sk);
  if (!s) return b;
  const original = s.original !== undefined ? s.original : s.data;
  const limpio = typeof valor === 'string' ? valor.replace(/\.$/, '') : valor;
  const data = { ...s.data };
  if (mismo(limpio, original?.[campo])) {
    if (original && Object.prototype.hasOwnProperty.call(original, campo)) data[campo] = original[campo]; else delete data[campo];
  } else if (vacio(limpio)) data[campo] = '';
  else data[campo] = typeof original?.[campo] === 'number' && campo !== 'companionValue' ? Number(limpio) : limpio;
  const nuevo = cambiaEjercicio(b, ek, (ej) => ({ ...ej, series: ej.series.map((x) => (x.k === sk ? { ...x, data, original } : x)) }));
  return s.o == null ? nuevo : conTocados(nuevo, ...marca(e, `s${s.o}.${campo}`));
};

export const cambiarTipo = (b, ek, sk) => {
  const s = b.ejercicios.find((x) => x.k === ek)?.series.find((x) => x.k === sk);
  const orden = Object.values(SET_TYPES).map((t) => t.id);
  return cambiarSerie(b, ek, sk, 'type', orden[(orden.indexOf(s?.data?.type || 'normal') + 1) % orden.length]);
};

export const quitarSerie = (b, ek, sk) => {
  const e = b.ejercicios.find((x) => x.k === ek); const s = e?.series.find((x) => x.k === sk);
  if (!s) return b;
  const nuevo = cambiaEjercicio(b, ek, (ej) => ({ ...ej, series: ej.series.filter((x) => x.k !== sk) }));
  return s.o == null ? nuevo : conTocados(nuevo, ...marca(e, `s${s.o}.-`));
};

// «+ Serie»: igual a la última (sin su nota ni su plan) y completada, para que aparezca en el reporte.
export const agregarSerie = (b, ek) => {
  const e = b.ejercicios.find((x) => x.k === ek);
  const ultima = e?.series.at(-1)?.data;
  const data = { type: 'normal', weight: '', reps: '', rpe: '' };
  for (const k of ['type', 'weight', 'reps', 'rpe', 'seconds', 'companionValue']) if (ultima?.[k] !== undefined) data[k] = ultima[k];
  data.completed = true;
  if (ultima?.id != null) data.id = nuevoId('set-edit');
  const k = clave();
  const nuevo = cambiaEjercicio(b, ek, (ej) => ({ ...ej, series: [...ej.series, { k, o: null, data }] }));
  return { borrador: e.o == null ? nuevo : conTocados(nuevo, `e${e.o}.+${k}`), sk: k };
};

export const cambiarEjercicio = (b, ek, campo, valor) => {
  const e = b.ejercicios.find((x) => x.k === ek);
  if (!e || iguales(e.data?.[campo], valor) || (vacio(valor) && vacio(e.data?.[campo]))) return b;
  return conTocados(cambiaEjercicio(b, ek, (ej) => ({ ...ej, data: { ...ej.data, [campo]: valor } })), ...marca(e, campo));
};

export const quitarEjercicio = (b, ek) => {
  const e = b.ejercicios.find((x) => x.k === ek);
  if (!e) return b;
  const nuevo = { ...b, ejercicios: b.ejercicios.filter((x) => x.k !== ek) };
  return e.o == null ? nuevo : conTocados(nuevo, `e${e.o}.-`);
};

export const agregarEjercicio = (b, name, equipment) => {
  const meta = getExerciseMeta(name);
  const k = clave();
  const data = { id: nuevoId('edit-ex'), name, equipment: equipment !== undefined ? equipment : (meta.equipment ?? null), tag: meta.defaultTag || null };
  const serie = { k: clave(), o: null, data: { type: 'normal', weight: '', reps: '', rpe: '', completed: true } };
  return conTocados({ ...b, ejercicios: [...b.ejercicios, { k, o: null, data, conSeries: true, series: [serie] }] }, `+${k}`);
};

// Lo que `swapExercise` puede cambiar, y nada más.
const DEL_EJERCICIO = ['name', 'equipment', 'tag', 'notes', 'decisionAdaptativa', 'backoffPct', 'coachPlan', 'replacedFrom'];
const DE_LA_SERIE = ['planned', 'plannedRpe', 'targetSeconds', 'placeholder', 'goalSeconds', 'weight', 'reps', 'rpe'];
export const reemplazarEjercicio = (b, ek, name) => {
  const e = b.ejercicios.find((x) => x.k === ek);
  if (!e) return b;
  const meta = getExerciseMeta(name) || {};
  const antes = filaDeEjercicio(e);
  const despues = dropSwapPlan(swapExercise(antes, name, { equipment: meta.equipment ?? null, tag: meta.defaultTag || null }));
  if (despues === antes) return b;
  const { sets, ...data } = despues;
  const nuevo = cambiaEjercicio(b, ek, (ej) => ({ ...ej, data, series: ej.series.map((s, i) => ({ ...s, data: lista(sets)[i] ?? s.data, original: undefined })) }));
  return e.o == null ? nuevo : conTocados(nuevo, ...DEL_EJERCICIO.flatMap((c) => marca(e, c)),
    ...e.series.flatMap((s) => (s.o == null ? [] : DE_LA_SERIE.flatMap((c) => marca(e, `s${s.o}.${c}`)))));
};
