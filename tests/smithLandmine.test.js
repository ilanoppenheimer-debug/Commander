// @vitest-environment jsdom
// Zona 1 §5: Smith (dibujo fijo) y landmine (discos reales en un extremo); «Multipower» pasa a llamarse «Smith» (el id `smith` no cambia).
import 'fake-indexeddb/auto';
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { LoadDrawing } from '../src/components/session-new/LoadDrawing.jsx';
import { SmithDrawing } from '../src/components/session-new/SmithDrawing.jsx';
import { LandmineDrawing } from '../src/components/session-new/LandmineDrawing.jsx';
import { EQUIPMENT_TYPES } from '../src/constants/gymConstants.js';
import { EQUIPMENT_LABEL_ES, variantLabel } from '../src/utils/exerciseVariant.js';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const h = React.createElement;
const DIR = 'docs/design/zona1-sesion/dibujos-carga/svg';
const file = (n) => new DOMParser().parseFromString(readFileSync(`${DIR}/${n}.svg`, 'utf8'), 'image/svg+xml').documentElement;
const KG = { 25: 4, 20: 4, 15: 2, 10: 2, 5: 2, 2.5: 2 };
afterEach(() => cleanup());

// Trazos en orden de dibujo (los grupos se recorren), con geometría, transformación heredada y color.
const COLOR = { '#646A72': 'ic-faint', '#EDEFF2': 'ic-text', '#9AA0A8': 'ic-muted', '#D7262B': 'int-red', '#2563C9': 'int-blue' };
const geo = (root) => {
  const out = [];
  const walk = (el, color, tr) => {
    const own = el.getAttribute('class')?.replace(/^fill-/, '') || COLOR[el.getAttribute('fill')] || color;
    const t = el.getAttribute('transform') || tr;
    if (el.tagName === 'g' || el.tagName === 'svg') { [...el.children].forEach((c) => walk(c, own, t)); return; }
    out.push([el.tagName, own, t || '', ...['d', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx'].map((a) => { const v = el.getAttribute(a); return v == null || a === 'd' ? v : Math.round(Number(v) * 10) / 10; })]);
  };
  walk(root, undefined, undefined);
  return out;
};
const draw = (el) => render(el).container.querySelector('svg');

describe('Smith: dibujo fijo', () => {
  it('mismos trazos y colores que smith.svg', () => { expect(geo(draw(h(SmithDrawing, { size: 138 })))).toEqual(geo(file('smith'))); });
  it('no calcula discos: igual con cualquier peso o inventario; 138 px en la serie y 34 en la fila', () => {
    const a = render(h(LoadDrawing, { equipment: 'smith', weight: 100, inventory: { kg: KG } })).container.innerHTML; cleanup();
    expect(render(h(LoadDrawing, { equipment: 'smith' })).container.innerHTML).toBe(a);
    expect(a).not.toContain('data-plate'); expect(a).toContain('width="138"'); cleanup();
    expect(draw(h(LoadDrawing, { equipment: 'smith', small: true })).getAttribute('width')).toBe('34');
  });
});

describe('landmine: discos en la punta', () => {
  it.each([['landmine-20', [20]], ['landmine-45', [20, 20, 5]], ['landmine-77_5', [25, 25, 20, 5, 2.5]]])('%s: mismos trazos y colores que el SVG', (name, plates) => {
    expect(geo(draw(h(LandmineDrawing, { plates, size: 138 })))).toEqual(geo(file(name)));
  });
  const plates = (weight, inventory = KG) => [...render(h(LoadDrawing, { equipment: 'landmine', weight, barWeight: 20, inventory: { kg: inventory } })).container.querySelectorAll('[data-plate]')].map((p) => Number(p.dataset.plate));
  it('el peso son solo los discos, por unidad y sin restar la barra; el más grande junto al pivote', () => {
    expect(plates(20)).toEqual([20]); cleanup();
    expect(plates(20, { 20: 1 })).toEqual([20]); cleanup();
    expect(plates(45)).toEqual([25, 20]); cleanup();
    expect(plates(77.5)).toEqual([25, 25, 25, 2.5]);
  });
  it('sin peso o inventario que no alcanza: barra sin discos', () => {
    for (const [w, inv] of [[null], [12.3], [45, { 25: 0, 20: 0 }]]) { expect(plates(w, inv)).toEqual([]); expect(screen.queryByTestId('load-landmine')).toBeTruthy(); cleanup(); }
    expect(draw(h(LandmineDrawing, { plates: [], size: 138 })).querySelector('g[transform] rect').getAttribute('width')).toBe('67');
  });
  it('fila plegada: barra con un disco genérico a 34 px, sin depender del peso ni del inventario', () => {
    const c = render(h(LoadDrawing, { equipment: 'landmine', weight: 77.5, small: true })).container;
    expect(c.querySelector('svg').getAttribute('width')).toBe('34'); expect([...c.querySelectorAll('[data-plate]')].map((p) => p.dataset.plate)).toEqual(['20']);
  });
  it('con muchos discos se comprime solo el ancho y nada sale de la caja de 138', () => {
    const svg = draw(h(LandmineDrawing, { plates: Array(12).fill(25), size: 138 }));
    const c = Math.cos((38 * Math.PI) / 180); const s = Math.sin((38 * Math.PI) / 180);
    const boxes = [...svg.querySelectorAll('[data-plate]')].map((r) => ['x', 'width', 'height'].map((a) => Number(r.getAttribute(a))));
    expect(boxes).toHaveLength(12);
    for (const [x, w, hh] of boxes) {
      expect(hh).toBe(84); expect(w).toBeLessThan(13);
      expect(32 + (x + w) * c + (hh / 2) * s).toBeLessThanOrEqual(138.01); expect(110 - (x + w) * s - (hh / 2) * c).toBeGreaterThanOrEqual(-0.01);
    }
  });
});

describe('«Multipower» → «Smith»', () => {
  it('etiquetas y textos con variante; el id sigue siendo smith', () => {
    expect(EQUIPMENT_TYPES.find((e) => e.id === 'smith').label).toBe('Smith');
    expect(EQUIPMENT_LABEL_ES.smith).toBe('smith'); expect(variantLabel('RDL', 'smith')).toBe('RDL · smith');
  });
});

describe('en la tarjeta', () => {
  const st = (id, o = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...o });
  const routine = { id: null, name: 'PIERNA', exercises: [
    { id: 'e1', name: 'RDL', equipment: 'smith', restSeconds: 90, sets: [st('a1', { weight: '100', reps: '8' })] },
    { id: 'e2', name: 'Remo Landmine', equipment: 'landmine', restSeconds: 90, sets: [st('b1', { weight: '20', reps: '10' })] },
  ] };
  let design;
  beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); design = await import('../src/stores/designStore.js'); });
  afterAll(() => vi.useRealTimers());
  afterEach(async () => { const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js'); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); design.useDesignStore.setState({ newDesign: false }); });
  it('serie actual de Smith con su dibujo y fila plegada de landmine con el suyo', async () => {
    design.useDesignStore.setState({ newDesign: true });
    const a = await boot({ routine, view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(screen.getByTestId('load-smith').getAttribute('width')).toBe('138');
    expect(screen.getByTestId('load-landmine').getAttribute('width')).toBe('34');
    a.stop();
  }, 60000);
  it('al revés: landmine en la serie actual y Smith en la fila plegada', async () => {
    design.useDesignStore.setState({ newDesign: true });
    const a = await boot({ routine: { ...routine, exercises: [...routine.exercises].reverse() }, view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(screen.getByTestId('load-landmine').getAttribute('width')).toBe('138');
    expect(screen.getByTestId('load-smith').getAttribute('width')).toBe('34');
    a.stop();
  }, 60000);
});
