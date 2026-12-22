// @vitest-environment jsdom
// Zona 1 · dibujos de carga, PR 2 (README §3-4): siluetas de peso corporal y lastre colgado/apoyado, comparados con los SVG aprobados.
import 'fake-indexeddb/auto';
import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { LoadDrawing } from '../src/components/session-new/LoadDrawing.jsx';
import { LastreDrawing } from '../src/components/session-new/LastreDrawing.jsx';
import { Silhouette } from '../src/components/session-new/Silhouette.jsx';
import { SILHOUETTES } from '../src/components/session-new/silhouettes.js';
import { SILHOUETTE_BY_NAME } from '../src/constants/exerciseFamilies.js';
import { platesForLoad } from '../src/utils/lastre.js';
import { platesPerSide } from '../src/utils/plateDrawing.js';
import { setLine } from '../src/components/session-new/format.js';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const h = React.createElement;
const DIR = 'docs/design/zona1-sesion/dibujos-carga/svg';
const file = (n) => new DOMParser().parseFromString(readFileSync(`${DIR}/${n}.svg`, 'utf8'), 'image/svg+xml').documentElement;
const KG = { 25: 4, 20: 2, 15: 2, 10: 2, 5: 2, 2.5: 2 };
afterEach(() => cleanup());

// Geometría + color de cada trazo; los números con 1 decimal (los SVG traen más en la cadena).
const COLORS = { '#EDEFF2': 'ic-text', '#646A72': 'ic-faint', '#1A1D22': 'ic-surface', '#D7262B': 'int-red', '#2563C9': 'int-blue', '#E8B10E': 'int-yellow', '#2E9E4F': 'int-green' };
const round = (v) => (v == null ? v : v.replace(/-?\d+(\.\d+)?/g, (n) => String(Math.round(Number(n) * 10) / 10)));
const color = (e) => {
  const cls = e.getAttribute('class');
  if (cls) return cls.replace(/^(fill|stroke|text)-/, '');
  const fill = e.getAttribute('fill'); return COLORS[fill && fill !== 'none' ? fill : e.getAttribute('stroke')];
};
const geo = (svg) => [...svg.children].map((e) => [e.tagName, color(e), ...['points', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx', 'stroke-width', 'transform'].map((a) => round(e.getAttribute(a)))]);

describe('siluetas', () => {
  const files = readdirSync(DIR).filter((f) => f.startsWith('silueta-')).map((f) => f.slice(8, -4));
  it('hay una por cada SVG', () => { expect(Object.keys(SILHOUETTES).sort()).toEqual(files.sort()); });
  it.each(files)('%s: mismos trazos y colores que el SVG', (id) => {
    const { container } = render(h(Silhouette, { id, size: 138 }));
    expect(geo(container.querySelector('svg'))).toEqual(geo(file(`silueta-${id}`)));
  });
  it.each([
    ['Push-Ups', 'push-ups'], ['push-ups en paralelas', 'push-ups'], ['Decline Push-Ups', 'push-ups-declinadas'], ['Decline Push-Ups en Paralelas', 'push-ups-declinadas'],
    ['Dominadas', 'dominadas'], ['dominadas supinas', 'dominadas'], ['FONDOS', 'fondos'], ['Muscle-Up', 'muscle-up'], ['Knee Raises', 'knee-raises'], ['Leg Raises', 'leg-raises'], ['Ab Wheel', 'ab-wheel'], ['Crunch Abdominal', 'crunch'],
    ['Dragon Flag', 'dragon-flag'], ['Nordic Curl', 'nordic-curl'], ['Sissy Squat', 'sissy-squat'], ['Hip Thrust', 'hip-thrust'], ['SENTADILLA BULGARA', 'sentadilla-bulgara'],
  ])('%s → %s (por variante canónica)', (name, id) => {
    render(h(LoadDrawing, { equipment: 'bodyweight', name }));
    expect(screen.getByTestId('load-silhouette').dataset.silhouette).toBe(id);
  });
  it('ejercicio propio sin silueta; con otro implemento tampoco', () => {
    const a = render(h(LoadDrawing, { equipment: 'bodyweight', name: 'Mi invento' })); expect(a.container.innerHTML).toBe('');
    const b = render(h(LoadDrawing, { equipment: 'barbell', name: 'Hip Thrust' })); expect(b.container.innerHTML).toBe('');
    expect(Object.keys(SILHOUETTE_BY_NAME)).toHaveLength(17);
  });
});

describe('lastre: discos completos y por unidad', () => {
  it('+20 con solo dos discos de 20 → uno de 20; +40 → los dos', () => {
    expect(platesForLoad({ load: 20, inventory: { 20: 2 } })).toEqual([20]);
    expect(platesForLoad({ load: 40, inventory: { 20: 2 } })).toEqual([20, 20]);
    expect(platesForLoad({ load: '17.5', inventory: KG })).toEqual([15, 2.5]);
    expect(platesForLoad({ load: 5, inventory: { 5: 1 } })).toEqual([5]); // un solo disco: no hacen falta pares
  });
  it('lo que no se puede armar → null', () => {
    expect(platesForLoad({ load: 60, inventory: { 20: 2 } })).toBeNull();
    expect(platesForLoad({ load: 12.25, inventory: KG })).toBeNull();
    expect(platesForLoad({ load: 0, inventory: KG })).toBeNull();
    expect(platesForLoad({ load: 10, inventory: undefined })).toBeNull();
  });
  it('la barra no cambia: sigue por lado y en pares', () => {
    expect(platesPerSide({ weight: 60, barWeight: 20, inventory: { 20: 2 } })).toEqual([20]);
    expect(platesPerSide({ weight: 60, barWeight: 20, inventory: { 20: 1 } })).toBeNull();
  });
  it('lastre imposible → silueta; posible → discos sin persona', () => {
    const a = render(h(LoadDrawing, { equipment: 'bodyweight', name: 'Dominadas', weight: 12.25, inventory: { kg: KG } }));
    expect(a.container.querySelector('[data-silhouette="dominadas"]')).toBeTruthy(); expect(a.container.querySelector('[data-plate]')).toBeNull();
    const b = render(h(LoadDrawing, { equipment: 'bodyweight', name: 'Dominadas', weight: 10, inventory: { kg: KG } }));
    expect(b.container.querySelector('[data-testid="load-silhouette"]')).toBeNull(); expect(b.container.querySelectorAll('[data-plate]')).toHaveLength(1);
  });
  it('chica (fila plegada): la silueta, aunque haya lastre que se puede armar', () => {
    render(h(LoadDrawing, { equipment: 'bodyweight', name: 'Dominadas', weight: 10, inventory: { kg: KG }, small: true }));
    expect(screen.getByTestId('load-silhouette').getAttribute('width')).toBe('34'); expect(document.querySelector('[data-plate]')).toBeNull();
  });
  it.each(['Dominadas', 'Muscle-Up', 'Knee Raises', 'Leg Raises'])('%s: colgado', (name) => {
    render(h(LoadDrawing, { equipment: 'bodyweight', name, weight: 10, inventory: { kg: KG } })); expect(screen.getByTestId('lastre-colgado')).toBeTruthy();
  });
  it.each(['Push-Ups', 'Sissy Squat', 'Mi invento'])('%s: apoyado', (name) => {
    render(h(LoadDrawing, { equipment: 'bodyweight', name, weight: 10, inventory: { kg: KG } })); expect(screen.getByTestId('lastre-apoyado')).toBeTruthy();
  });
  it.each([['lastre-colgado-10', [10], true], ['lastre-colgado-17_5', [15, 2.5], true], ['lastre-colgado-35', [20, 10, 5], true], ['lastre-apoyado-20', [20], false], ['lastre-apoyado-35', [20, 10, 5], false]])(
    '%s: mismos trazos y colores que el SVG', (name, plates, hung) => {
      const { container } = render(h(LastreDrawing, { plates, hung }));
      // 0,11 px de tolerancia: el SVG redondea los medios hacia abajo en un eslabón (37,25 → 37,2)
      const split = (g) => ({ text: JSON.stringify(g).replace(/-?\d+(\.\d+)?/g, '#'), nums: (JSON.stringify(g).match(/-?\d+(\.\d+)?/g) || []).map(Number) });
      const a = split(geo(container.querySelector('svg'))); const b = split(geo(file(name)));
      expect(a.text).toBe(b.text); a.nums.forEach((n, i) => expect(Math.abs(n - b.nums[i])).toBeLessThanOrEqual(0.11));
    });
  it('muchos discos no se salen de la caja', () => {
    const many = Array(9).fill(20);
    for (const hung of [true, false]) {
      const { container } = render(h(LastreDrawing, { plates: many, hung }));
      for (const r of container.querySelectorAll('[data-plate]')) {
        const [x, y, w, hh] = ['x', 'y', 'width', 'height'].map((a) => Number(r.getAttribute(a)));
        expect(x).toBeGreaterThanOrEqual(0); expect(x + w).toBeLessThanOrEqual(138); expect(y).toBeGreaterThanOrEqual(0); expect(y + hh).toBeLessThanOrEqual(146);
      }
      cleanup();
    }
  });
});

describe('en la tarjeta', () => {
  const st = (id, o = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...o });
  const routine = (weight) => ({ id: null, name: 'PULL', exercises: [
    { id: 'e1', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('a1', { weight, reps: '6' })] },
    { id: 'e2', name: 'Push-Ups', equipment: 'bodyweight', restSeconds: 90, sets: [st('b1', { weight: '20', reps: '10' })] },
  ] });
  let design;
  beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); design = await import('../src/stores/designStore.js'); });
  afterAll(() => vi.useRealTimers());
  afterEach(async () => { const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js'); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); design.useDesignStore.setState({ newDesign: false }); });

  it('«+10» en grande y discos; la lista sigue «PC+10 × 6»; la fila plegada lleva la silueta de 34 px aunque tenga lastre', async () => {
    design.useDesignStore.setState({ newDesign: true });
    const a = await boot({ routine: routine('10'), view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(screen.getByTestId('big-number').textContent).toBe('+10');
    expect(screen.getByTestId('lastre-colgado')).toBeTruthy();
    expect(document.body.textContent).toContain('PC+10 × 6'); expect(document.body.textContent).toContain('PC+20 × 10');
    const small = screen.getByTestId('load-silhouette'); expect(small.dataset.silhouette).toBe('push-ups'); expect(small.getAttribute('width')).toBe('34');
    expect(setLine({ weight: '10', reps: '6', rpe: '8' }, 'bodyweight')).toBe('PC+10 × 6 @8');
    a.stop();
  }, 60000);
  it('sin lastre: silueta grande y las reps en grande (sin «+»)', async () => {
    design.useDesignStore.setState({ newDesign: true });
    const a = await boot({ routine: routine(''), view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(screen.getByTestId('big-number').textContent).toBe('6');
    expect(document.querySelector('[data-silhouette="dominadas"]').getAttribute('width')).toBe('138');
    a.stop();
  }, 60000);
});

describe('lastre: apoyado es el estándar; colgado, solo la lista', () => {
  const draw = (name) => { cleanup(); render(h(LoadDrawing, { equipment: 'bodyweight', name, weight: 10, inventory: { kg: KG } })); return ['colgado', 'apoyado'].filter((k) => screen.queryByTestId(`lastre-${k}`)); };
  it.each(['Fondos', 'Fondos en Paralelas', 'Dips', 'Chin-Ups', 'Dominadas Supinas'])('%s → colgado, con cualquier mayúscula o tilde', (name) => {
    for (const v of [name, name.toUpperCase(), name.toLowerCase(), `  ${name.replace('o', 'ó')} `]) expect(draw(v), v).toEqual(['colgado']);
  });
  it.each(['Mi invento', 'Sentadilla pistola', 'Push-Ups en Paralelas', 'Decline Push-Ups en Paralelas', 'Fondos en banco'])('%s → apoyado', (name) => {
    expect(draw(name)).toEqual(['apoyado']);
  });
  it.each(['Chin Ups', 'Chinups', 'chin-ups', 'Muscle Up', 'MuscleUp', 'Knee-Raises'])('%s → colgado: guiones y espacios no importan', (name) => {
    expect(draw(name)).toEqual(['colgado']);
  });
  it('eso no cambia la identidad del historial, y «Dips», «Chin-Ups» y «Fondos en Paralelas» no entran a la tabla', async () => {
    const { getFamilyEntry } = await import('../src/constants/exerciseFamilies.js');
    const { sameExercise } = await import('../src/utils/exerciseName.js');
    expect(sameExercise('Chin Ups', 'Chin-Ups')).toBe(false); expect(sameExercise('Muscle Up', 'Muscle-Up')).toBe(false);
    for (const n of ['Dips', 'Chin-Ups', 'Fondos en Paralelas']) expect(getFamilyEntry(n), n).toBeUndefined();
  });
});
