// @vitest-environment jsdom
// Zona 8 · A1: las marcas y el total. Historiales inventados.
import { describe, it, expect, beforeEach } from 'vitest';
import { resumenDeMarcas, escalera, REPS_TABLA } from '../src/utils/marcas.js';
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
const lift = (history, name) => resumenDeMarcas(history).total.levantamientos.find((l) => l.name === name);

beforeEach(() => localStorage.clear?.());

describe('qué es marca', () => {
  it('más peso con esas reps: «antes» es el mayor de los de esas reps o más, escrito con las reps de la marca', () => {
    const [m] = de([banca(9, s(75, 8), s(80, 6), s(90, 2)), banca(2, s(82.5, 5))]);
    expect(corta(m)).toEqual([82.5, 5, 80, 5]);
    expect(m.antes.masReps).toBe(false);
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
  it('dentro de una sesión no se compara consigo misma; queda una: la de mayor 1RM estimado', () => {
    const m = de([banca(9, s(60, 10)), banca(2, s(80, 5), s(90, 2), s(70, 8))]);
    expect(m).toHaveLength(1);
    expect(corta(m[0])).toEqual([90, 2, 60, 2]); // 100 estimado, contra 95 del 80×5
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
  it('con lastre compite el lastre, hasta 12 reps', () => {
    expect(corta(de([dom(9, s('', 8)), dom(2, s(5, 6))])[0])).toEqual([5, 6, 0, 6]);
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
  it('con menos de dos escalones no hay; la de «más reps» no la tiene', () => {
    expect(escalera(de([banca(9, s(80, 8)), banca(2, s(80, 10))])[0])).toEqual([]);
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
  it('sin implemento: cuenta si el nombre no tiene otro, también mezclado con barra', () => {
    const solo = [sesion(9, ex('Sentadilla', null, s(150, 1)))];
    expect(lift(solo, 'Sentadilla').peso).toBe(150);
    expect(lift([...solo, sesion(2, ex('Sentadilla', 'barbell', s(100, 5)))], 'Sentadilla').peso).toBe(150);
    expect(lift([...solo, sesion(2, ex('Sentadilla', 'smith', s(100, 5)))], 'Sentadilla').peso).toBeNull();
    expect(lift([...solo, sesion(5, ex('Sentadilla', 'smith', s(100, 5))), sesion(2, ex('Sentadilla', 'machine', s(90, 5)))], 'Sentadilla').peso).toBeNull();
    expect(lift([...solo, sesion(5, ex('Sentadilla', 'barbell', s(100, 5))), sesion(2, ex('Sentadilla', 'smith', s(90, 5)))], 'Sentadilla').peso).toBe(100);
  });
});

it('no escribe nada', () => {
  const h = [banca(9, s(60, 5)), banca(2, s(70, 5))];
  const antes = JSON.stringify([h, { ...localStorage }]);
  resumenDeMarcas(h).marcas.forEach(escalera);
  expect(JSON.stringify([h, { ...localStorage }])).toBe(antes);
  expect(resumenDeMarcas([])).toMatchObject({ marcas: [], total: { kg: null, estimado: null } });
});
