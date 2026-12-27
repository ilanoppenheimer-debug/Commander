// @vitest-environment jsdom
// Zona 8 · A1: las marcas y el total. Historiales inventados.
import { describe, it, expect, beforeEach } from 'vitest';
import { resumenDeMarcas, escalera, unidadDe, REPS_TABLA } from '../src/utils/marcas.js';
import { numeroDelCoach, ejercicios, entradaDe } from '../src/utils/progresoData.js';
import { saveExerciseMeta, setTracked1RM } from '../src/constants/exerciseMetadata.js';

const DIA = 86400000;
const BASE = Date.parse('2026-12-20T18:00:00-03:00');
const s = (weight, reps, extra = {}) => ({ type: 'normal', weight, reps, rpe: 8, completed: true, ...extra });
const ex = (name, equipment, ...sets) => ({ name, ...(equipment ? { equipment } : {}), sets });
// `d`: días antes de la última.
const sesion = (d, ...exercises) => ({ historyId: `h${d}`, completedAt: new Date(BASE - d * DIA).toISOString(), exercises });
const banca = (d, ...sets) => sesion(d, ex('Press Banca', 'barbell', ...sets));
const de = (history) => resumenDeMarcas(history).marcas;
const corta = (m) => [m.peso, m.reps, m.antes.peso, m.antes.reps];
const valores = (m) => escalera(m).map((x) => x.valor);
const lift = (history, name) => resumenDeMarcas(history).total.levantamientos.find((l) => l.name === name);

beforeEach(() => localStorage.clear?.());

describe('qué es marca', () => {
  it('más peso con esas reps: «antes» es el mayor de los de esas reps o más, con su peso y sus reps reales', () => {
    const [m] = de([banca(9, s(75, 8), s(80, 6), s(90, 2)), banca(2, s(82.5, 5))]);
    expect(corta(m)).toEqual([82.5, 5, 80, 6]);
    expect(m.antes.masReps).toBe(false);
  });
  it('«antes 40 × 10»: las reps son las de esa serie, y con ese peso las más altas', () => {
    expect(corta(de([banca(20, s(40, 9)), banca(9, s(40, 10), s(100, 5)), banca(2, s(80, 8))])[0])).toEqual([80, 8, 40, 10]);
  });
  it('mismo peso con más reps: «antes × N»', () => {
    const [m] = de([banca(9, s(80, 8)), banca(2, s(80, 10))]);
    expect(corta(m)).toEqual([80, 10, 80, 8]);
    expect(m.antes.masReps).toBe(true);
  });
  it('empatar, o hacer menos que algo ya hecho, no es marca', () => {
    expect(de([banca(9, s(80, 5)), banca(2, s(80, 5))])).toEqual([]);
    expect(de([banca(9, s(90, 5)), banca(2, s(80, 5), s(85, 3))])).toEqual([]);
  });
  it('la primera vez y lo que no tiene con qué compararse no son marca', () => {
    expect(de([banca(2, s(80, 5))])).toEqual([]);
    expect(de([banca(9, s(80, 5)), banca(2, s(100, 8))])).toEqual([]); // nada con 8 reps o más, ni con 100 kg
  });
  it('dentro de una sesión no se compara consigo misma; queda una', () => {
    const m = de([banca(9, s(60, 10)), banca(2, s(80, 5), s(90, 2), s(70, 8))]);
    expect(m).toHaveLength(1);
    expect(corta(m[0])).toEqual([90, 2, 60, 10]);
  });
  it('si una supera el mayor peso de toda la historia, gana la más pesada aunque otra estime más', () => {
    const [m] = de([banca(20, s(70, 8), s(85, 3)), banca(2, s(90, 1, { rpe: 10 }), s(80, 8))]);
    expect(corta(m)).toEqual([90, 1, 85, 3]);
  });
  it('con dos candidatas y ninguna sobre el récord, manda el estimado aunque otra pese más', () => {
    const [m] = de([banca(20, s(100, 1), s(70, 5), s(60, 8)), banca(2, s(90, 3, { rpe: 10 }), s(80, 8))]);
    expect(corta(m)).toEqual([80, 8, 60, 8]);
  });
  it('si ninguna lo supera, la de mayor 1RM estimado', () => {
    const [m] = de([banca(20, s(70, 8), s(95, 1)), banca(2, s(90, 1, { rpe: 10 }), s(80, 8))]);
    expect(corta(m)).toEqual([80, 8, 70, 8]);
  });
  it('no cuentan: calentamiento, sin marcar, sin reps; con peso, más de 12 reps no es marca (pero sí antecedente)', () => {
    expect(de([banca(9, s(60, 5)), banca(2, s(100, 5, { type: 'warmup' }), s(100, 5, { completed: false }), s(100, ''))])).toEqual([]);
    expect(de([banca(9, s(60, 15)), banca(2, s(70, 15))])).toEqual([]);
    expect(de([banca(20, s(60, 5)), banca(9, s(80, 15)), banca(2, s(80, 5))])).toEqual([]);
  });
  it('importada de Strong (sin `completed` ni implemento) cuenta', () => {
    const strong = { historyId: 'st', completedAt: new Date(BASE - 50 * DIA).toISOString(), exercises: [{ name: 'Press Banca', sets: [{ weight: '70', reps: '5' }] }] };
    expect(corta(de([strong, banca(2, s(80, 5))])[0])).toEqual([80, 5, 70, 5]);
  });
  it('corregir o borrar una sesión antigua corrige las marcas solas', () => {
    const h = [banca(9, s(200, 5)), banca(2, s(80, 5))];
    expect(de(h)).toEqual([]);
    expect(corta(de([banca(9, s(75, 5)), h[1]])[0])).toEqual([80, 5, 75, 5]);
    expect(de([h[1]])).toEqual([]);
  });
});

describe('RPE de la marca', () => {
  const rpe = (v) => ({ rpe: v });
  it('es el de su serie; con dos iguales el menor, y una con RPE gana a una sin', () => {
    const uno = (...series) => de([banca(9, s(75, 5)), banca(2, ...series)])[0];
    expect(uno(s(80, 5, rpe(9)), s(70, 5, rpe(6))).rpe).toBe(9);
    for (const par of [[9, '8.5'], ['8.5', 9], [0, 8.5], [8.5, '']]) expect(uno(...par.map((v) => s(80, 5, rpe(v)))).rpe).toBe(8.5);
    for (const sin of [0, '', undefined]) expect(uno(s(80, 5, rpe(sin))).rpe).toBeNull();
  });
  it('no cambia qué es marca ni el orden: igualar con menos RPE no cuenta', () => {
    expect(de([banca(9, s(80, 5, rpe(10))), banca(2, s(80, 5, rpe(6)))])).toEqual([]);
    const h = (v) => [banca(20, s(70, 5, rpe(v))), banca(9, s(75, 5, rpe(v))), banca(2, s(80, 5, rpe(v)))];
    expect(de(h(6)).map(corta)).toEqual(de(h(0)).map(corta));
  });
  it('peso corporal lleva RPE; por tiempo, no', () => {
    setTracked1RM('Dominadas', true); setTracked1RM('Plancha', true); saveExerciseMeta('Plancha', { measurement: 'time' });
    const dom = (d, reps) => sesion(d, ex('Dominadas', 'bodyweight', s('', reps, rpe(9))));
    expect(de([dom(9, 8), dom(2, 10)])[0].rpe).toBe(9);
    const p = (d, seconds) => sesion(d, ex('Plancha', 'bodyweight', { seconds, completed: true, rpe: 8 }));
    expect(de([p(9, 60), p(2, 90)])[0].rpe).toBeUndefined();
  });
});

describe('orden y «nueva»', () => {
  it('de la más nueva a la más antigua; solo la última sesión del historial es nueva, también el mismo día', () => {
    const h = [banca(9, s(60, 5)), banca(2.1, s(70, 5)), banca(2, s(75, 5))];
    expect(de(h).map((m) => [m.peso, m.nueva])).toEqual([[75, true], [70, false]]);
    expect(de([...h, sesion(0, ex('Curl', 'barbell', s(20, 8)))]).map((m) => m.nueva)).toEqual([false, false]);
  });
  it('dos sesiones con la misma hora: manda el orden de guardado, llegue como llegue la lista', () => {
    const a = { ...banca(2, s(60, 5)), _id: 1 }; const b = { ...banca(2, s(70, 5)), _id: 2 };
    for (const h of [[a, b], [b, a]]) expect(de(h).map((m) => [m.peso, m.antes.peso, m.nueva])).toEqual([[70, 60, true]]);
  });
});

describe('peso corporal y tiempo', () => {
  const dom = (d, ...sets) => sesion(d, ex('Dominadas', 'bodyweight', ...sets));
  beforeEach(() => setTracked1RM('Dominadas', true));
  it('sin lastre compiten las reps, sin tope', () => {
    const [m] = de([dom(9, s('', 14)), dom(2, s('', 16))]);
    expect([m.tipo, m.peso, m.reps, m.antes.reps]).toEqual(['cuerpo', 0, 16, 14]);
  });
  it('escalera sin lastre: reps (una serie con lastre también las suma)', () => {
    const [m] = de([dom(20, s('', 8)), dom(15, s(5, 9)), dom(9, s('', 10)), dom(2, s('', 12))]);
    expect([unidadDe(m), valores(m)]).toEqual(['reps', [8, 9, 10, 12]]);
  });
  it('con lastre compite el lastre, hasta 12 reps', () => {
    expect(corta(de([dom(9, s('', 8)), dom(2, s(5, 6))])[0])).toEqual([5, 6, 0, 8]);
    expect(de([dom(9, s(5, 8)), dom(2, s('', 8))])).toEqual([]);
    expect(de([dom(9, s(5, 14)), dom(2, s(10, 14))])).toEqual([]);
  });
  it('por tiempo: la serie más larga, si supera a todas las anteriores', () => {
    saveExerciseMeta('Plancha', { measurement: 'time' }); setTracked1RM('Plancha', true);
    const p = (d, seconds) => sesion(d, ex('Plancha', 'bodyweight', { seconds, completed: true }));
    expect(de([p(9, 60), p(5, 60), p(2, 45)])).toEqual([]);
    const [m] = de([p(9, 60), p(5, 90), p(2, 75)]);
    expect([m.tipo, m.segundos, m.antes.segundos]).toEqual(['tiempo', 90, 60]);
    expect(escalera(m).map((x) => x.valor)).toEqual([60, 90]);
  });
});

describe('quién entra en «Últimas marcas»', () => {
  const h = [
    sesion(9, ex('Press Banca', 'barbell', s(60, 5)), ex('Sentadilla', 'barbell', s(80, 5)), ex('Curl', 'barbell', s(20, 5)), ex('Remo', 'cable', s(40, 5))),
    sesion(5, ex('Press Banca', 'barbell', s(60, 5)), ex('Sentadilla', 'barbell', s(80, 5)), ex('Curl', 'barbell', s(20, 5))),
    sesion(2, ex('Press Banca', 'barbell', s(65, 5)), ex('Sentadilla', 'barbell', s(85, 5)), ex('Curl', 'barbell', s(22, 5)), ex('Remo', 'cable', s(45, 5)), ex('Militar', 'barbell', s(40, 5))),
  ];
  it('sin estrellas, los tres más repetidos de barra o mancuerna; con estrellas, solo esos', () => {
    expect(de(h).map((m) => m.label)).toEqual(['Curl', 'Press Banca', 'Sentadilla']);
    setTracked1RM('Remo', true);
    expect(de(h).map((m) => m.label)).toEqual(['Remo']);
  });
  it('cada implemento es su propio ejercicio', () => {
    setTracked1RM('Curl', true);
    const c = [sesion(9, ex('Curl', 'barbell', s(30, 8))), sesion(5, ex('Curl', 'dumbbell', s(12, 8))), sesion(2, ex('Curl', 'dumbbell', s(14, 8)))];
    expect(de(c).map((m) => [m.label, m.antes.peso])).toEqual([['Curl · mancuerna', 12]]);
  });
});

describe('escalera', () => {
  it('récords sucesivos a esas reps o más, hasta la marca, los últimos 6', () => {
    const h = [40, 45, 45, 50, 48, 55, 60, 65, 70].map((w, i) => banca(30 - i, s(w, 5), s(w + 40, 1)));
    const m = de(h).find((x) => x.peso === 70 && x.reps === 5) ?? de([...h.map((x) => ({ ...x, exercises: [ex('Press Banca', 'barbell', x.exercises[0].sets[0])] }))])[0];
    expect(escalera(m).map((x) => x.valor)).toEqual([45, 50, 55, 60, 65, 70]);
  });
  it('la de una marca antigua no incluye lo que vino después', () => {
    const marcas = de([banca(9, s(60, 5)), banca(5, s(70, 5)), banca(2, s(80, 5))]);
    expect(escalera(marcas[1]).map((x) => x.valor)).toEqual([60, 70]);
  });
  it('«mismo peso, más reps»: los escalones son reps con ese peso o más', () => {
    const [m] = de([banca(30, s(80, 5)), banca(25, s(60, 9)), banca(20, s(85, 6)), banca(9, s(80, 8)), banca(2, s(80, 10))]);
    expect([unidadDe(m), valores(m)]).toEqual(['reps', [5, 6, 8, 10]]);
  });
  it('toda marca tiene al menos dos escalones: su «antes» es uno', () => {
    const azar = Array.from({ length: 80 }, (_, i) => banca(80 - i, s(40 + ((i * 37) % 60), 1 + ((i * 7) % 12)), s(60, 1 + ((i * 5) % 12))));
    const marcas = de(azar);
    expect(marcas.length).toBeGreaterThan(10);
    for (const m of marcas) expect(escalera(m).length).toBeGreaterThanOrEqual(2);
  });
});

describe('total y tabla', () => {
  const tres = [
    sesion(300, ex('Sentadilla', 'barbell', s(140, 1)), ex('Press Banca', 'barbell', s(100, 1)), ex('Peso Muerto', 'barbell', s(180, 2))),
    sesion(20, ex('Sentadilla', 'barbell', s(120, 5), s(140, 1)), ex('Press Banca', 'barbell', s(85, 5)), ex('Peso Muerto', 'barbell', s(150, 5))),
    sesion(2, ex('Sentadilla', 'barbell', s(125, 4), s(60, 12, { type: 'warmup' })), ex('Press Banca', 'barbell', s(80, 8)), ex('Press Banca con Pausa', 'barbell', s(130, 1)), ex('Sentadilla', 'smith', s(200, 3))),
  ];
  it('el mayor peso de cada uno, la primera vez que se logró; sin variantes ni otros implementos', () => {
    const { total } = resumenDeMarcas(tres);
    expect(total.levantamientos.map((l) => [l.name, l.peso])).toEqual([['Sentadilla', 140], ['Press Banca', 100], ['Peso Muerto', 180]]);
    expect(total.kg).toBe(420);
    expect(total.levantamientos[0].sesion).toBe(tres[0]);
  });
  it('tabla: mayor peso con esas reps o más, nunca sube con las reps, y sin inventar las que faltan', () => {
    const tabla = lift(tres, 'Sentadilla').tabla;
    expect(tabla.map((p) => [p.reps, p.peso, p.ultima])).toEqual([[1, 140, false], [2, 125, true], [3, 125, true], [4, 125, true], [5, 120, false]]);
    for (const l of resumenDeMarcas(tres).total.levantamientos) {
      l.tabla.forEach((p, i) => { expect(REPS_TABLA).toContain(p.reps); if (i) expect(p.peso).toBeLessThanOrEqual(l.tabla[i - 1].peso); });
    }
  });
  it('el estimado es la suma de lo que recibe el Coach; si falta uno, no hay', () => {
    const { total } = resumenDeMarcas(tres);
    const entradas = ejercicios(tres);
    const coach = total.levantamientos.map((l) => numeroDelCoach(tres, entradaDe(entradas, l)));
    expect(total.levantamientos.map((l) => l.estimado)).toEqual(coach);
    expect(total.estimado).toBe(coach.every((v) => v != null) ? coach.reduce((a, b) => a + b, 0) : null);
    expect(coach.every((v) => v != null)).toBe(true);
  });
  it('si falta un levantamiento, el total y el estimado no están; los otros sí', () => {
    const dos = [sesion(2, ex('Sentadilla', 'barbell', s(100, 5)), ex('Press Banca', 'barbell', s(70, 5)))];
    const { total } = resumenDeMarcas(dos);
    expect([total.kg, total.estimado]).toEqual([null, null]);
    expect(total.levantamientos.map((l) => l.peso)).toEqual([100, 70, null]);
  });
});

describe('sin implemento', () => {
  const caso = [
    sesion(30, ex('Press Banca', null, s(100, 5))),
    sesion(20, ex('Press Banca', 'barbell', s(80, 5))),
    sesion(10, ex('Press Banca', 'dumbbell', s(30, 8))),
    sesion(2, ex('Press Banca', 'barbell', s(85, 5))),
  ];
  it('en los tres levantamientos es barra: total, tabla y sin marcas de barra falsas', () => {
    const l = lift(caso, 'Press Banca');
    expect(l.peso).toBe(100);
    expect(l.tabla.find((p) => p.reps === 5).peso).toBe(100);
    expect(de(caso).filter((m) => m.equipment === 'barbell')).toEqual([]);
  });
  it('en los tres levantamientos es barra también para marcas y escalera', () => {
    const h = [sesion(30, ex('Press Banca', null, s(70, 5))), sesion(20, ex('Press Banca', 'dumbbell', s(30, 8))), sesion(2, ex('Press Banca', 'barbell', s(85, 5)))];
    const [m] = de(h);
    expect([m.label, ...corta(m)]).toEqual(['Press Banca · barra', 85, 5, 70, 5]);
    expect(valores(m)).toEqual([70, 85]);
  });
  it('en los demás ejercicios con varios implementos es serie anterior de todas las variantes, y no da marcas propias', () => {
    setTracked1RM('Curl', true);
    const h = [
      sesion(30, ex('Curl', null, s(30, 8))),
      sesion(20, ex('Curl', 'barbell', s(25, 8))),
      sesion(15, ex('Curl', 'dumbbell', s(12, 8))),
      sesion(10, ex('Curl', 'barbell', s(28, 8)), ex('Curl', 'dumbbell', s(14, 8))),
      sesion(5, ex('Curl', null, s(50, 8))),
      sesion(2, ex('Curl', 'barbell', s(40, 8)), ex('Curl', 'dumbbell', s(55, 8))),
    ];
    expect(de(h).map((m) => [m.label, ...corta(m)])).toEqual([['Curl · mancuerna', 55, 8, 50, 8]]);
    expect(valores(de(h)[0])).toEqual([30, 50, 55]);
  });
  it('con un solo implemento en el nombre se suma a él, como antes', () => {
    setTracked1RM('Curl', true);
    const [m] = de([sesion(30, ex('Curl', null, s(20, 8))), sesion(9, ex('Curl', 'dumbbell', s(22, 8))), sesion(2, ex('Curl', 'dumbbell', s(24, 8)))]);
    expect([m.label, ...corta(m)]).toEqual(['Curl', 24, 8, 22, 8]);
  });
});

it('no escribe nada', () => {
  const h = [banca(9, s(60, 5)), banca(2, s(70, 5))];
  const antes = JSON.stringify([h, { ...localStorage }]);
  resumenDeMarcas(h).marcas.forEach(escalera);
  expect(JSON.stringify([h, { ...localStorage }])).toBe(antes);
  expect(resumenDeMarcas([])).toMatchObject({ marcas: [], total: { kg: null, estimado: null } });
});
