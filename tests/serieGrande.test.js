// @vitest-environment jsdom
// Zona 1 · dibujos de carga, PR 1 (docs/design/zona1-sesion/dibujos-carga/README.md §1-2): serie actual en dos zonas, número según largo que nunca se sale, dibujos grandes.
import 'fake-indexeddb/auto';
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { CurrentSet } from '../src/components/session-new/CurrentSet.jsx';
import { LoadDrawing } from '../src/components/session-new/LoadDrawing.jsx';
import { KettlebellIcon } from '../src/components/session-new/KettlebellIcon.jsx';
import { baseSize, fitSize } from '../src/components/session-new/fitNumber.js';

const h = React.createElement;
const KG = { 25: 20, 20: 2, 15: 2, 10: 2, 5: 2, 2.5: 2, 1.25: 2 };
const set = (o = {}) => ({ id: 's', type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...o });
const show = (s, props = {}) => render(h(CurrentSet, { set: s, index: 1, onEdit: () => {}, ...props }));
const big = () => screen.getByTestId('big-number');
afterEach(() => cleanup());

describe('número grande', () => {
  it.each([['5', 118], ['24', 118], ['255', 108], ['+10', 108], ['1000', 82], ['102,5', 82], ['21,75', 82], ['+17,5', 82], ['122,25', 82], ['+12,25', 82]])('%s → %i px de base', (t, px) => { expect(baseSize(t)).toBe(px); });
  it('si no cabe, se achica lo justo; si cabe, no cambia', () => {
    expect(fitSize(108, 160, 149)).toBe(100); expect(fitSize(82, 200, 149)).toBe(61); expect(fitSize(118, 100, 149)).toBe(118); expect(fitSize(82, 0, 0)).toBe(82);
  });
  it.each(['255', '102,5', '21,75', '122,25', '+17,5', '+12,25'])('%s: con la zona de 149 px el texto medido queda dentro', (t) => {
    const proto = window.HTMLElement.prototype;
    const ow = Object.getOwnPropertyDescriptor(proto, 'offsetWidth'); const cw = Object.getOwnPropertyDescriptor(window.Element.prototype, 'clientWidth');
    const width = (el) => el.textContent.length * parseFloat(el.style.fontSize) * 0.5;
    Object.defineProperty(proto, 'offsetWidth', { configurable: true, get() { return width(this); } });
    Object.defineProperty(window.Element.prototype, 'clientWidth', { configurable: true, get() { return 149; } });
    try { show(set({ weight: t.replace(',', '.').replace('+', '') })); const el = big(); el.textContent = t; fireEvent(window, new Event('resize')); expect(width(el)).toBeLessThanOrEqual(149); }
    finally { Object.defineProperty(proto, 'offsetWidth', ow); Object.defineProperty(window.Element.prototype, 'clientWidth', cw); }
  });
});

describe('disposición en dos zonas', () => {
  it('con dibujo: zona de 138×146 a la izquierda; número y línea (insignia · × reps · @rpe) centrados a la derecha; mismos toques y etiquetas', () => {
    const picked = [];
    show(set({ type: 'top', weight: '175', reps: '5', rpe: '8' }), { drawing: h(LoadDrawing, { equipment: 'dumbbell' }), onEdit: (f) => picked.push(f) });
    const zone = screen.getByTestId('drawing-zone'); expect(zone.className).toContain('w-[138px]'); expect(zone.className).toContain('h-[146px]');
    expect(big().textContent).toBe('175'); expect(big().style.fontSize).toBe('108px');
    const reps = screen.getByRole('button', { name: 'Editar reps de la serie 1' });
    expect(reps.textContent).toBe('× 5@8'); expect(reps.className).toContain('text-[38px]'); expect(within(reps).getByText('@8').className).toContain('text-[27px]');
    expect(reps.parentElement.textContent).toBe('T× 5@8'); expect(reps.parentElement.className).toContain('justify-center');
    fireEvent.click(screen.getByRole('button', { name: 'Editar serie 1' })); fireEvent.click(reps); expect(picked).toEqual(['weight', 'reps']);
  });
  it('sin peso: el número grande son las reps y debajo «reps @rpe»', () => {
    const picked = []; show(set({ reps: '8', rpe: '6' }), { onEdit: (f) => picked.push(f) });
    expect(big().textContent).toBe('8'); expect(screen.getByRole('button', { name: /Editar reps/ }).textContent).toBe('reps@6');
    fireEvent.click(screen.getByRole('button', { name: /Editar reps/ })); expect(picked).toEqual(['rpe']);
  });
  it('sin dibujo la zona queda vacía y se oculta (número centrado en la tarjeta)', () => {
    show(set({ weight: '10', reps: '5' }), { drawing: h(LoadDrawing, { equipment: 'other' }) });
    const zone = screen.getByTestId('drawing-zone'); expect(zone.childNodes.length).toBe(0); expect(zone.className).toContain('empty:hidden');
  });
});

describe('dibujos grandes', () => {
  const box = (p) => render(h(LoadDrawing, p)).container;
  const plates = (c) => [...c.querySelectorAll('[data-plate]')];
  const total = (c) => [...c.querySelector('[data-testid="load-barbell"]').children].reduce((a, e) => a + parseFloat(e.style.width) + parseFloat(e.style.marginLeft || 0), 0);
  it('barra: discos a escala 1,4', () => {
    const c = box({ equipment: 'barbell', weight: 60, barWeight: 20, inventory: { kg: KG } });
    expect(plates(c).map((p) => [p.dataset.plate, p.style.height])).toEqual([['20', '140px']]); expect(parseFloat(plates(c)[0].style.width)).toBeCloseTo(19.6);
  });
  it('barra cargada: si no caben se comprime solo el ancho', () => {
    const c = box({ equipment: 'barbell', weight: 255, barWeight: 20, inventory: { kg: KG } });
    expect(total(c)).toBeLessThanOrEqual(138.01); expect(total(c)).toBeGreaterThan(130);
    expect(plates(c)[0].style.height).toBe('140px'); expect(parseFloat(plates(c)[0].style.width)).toBeLessThan(19.6);
  });
  it('mancuerna ~134 px; pila de 118 px con barras de 19 y separación 6; pesa rusa 136 px', () => {
    expect(box({ equipment: 'dumbbell' }).querySelector('svg').getAttribute('width')).toBe('134');
    const stack = box({ equipment: 'cable' }).querySelector('[data-testid="load-stack"]');
    expect([stack.style.width, stack.style.gap, stack.firstChild.style.height]).toEqual(['118px', '6px', '19px']);
    expect(box({ equipment: 'kettlebell' }).querySelector('svg').getAttribute('width')).toBe('136');
  });
  it('los trazos de la pesa rusa y la mancuerna son los de los SVG aprobados', () => {
    const file = (n) => new DOMParser().parseFromString(readFileSync(`docs/design/zona1-sesion/dibujos-carga/svg/${n}.svg`, 'utf8'), 'image/svg+xml').documentElement;
    const geo = (svg) => [...svg.children].map((e) => [e.tagName, ...['d', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx', 'stroke-width'].map((a) => e.getAttribute(a))]);
    expect(geo(render(h(KettlebellIcon)).container.querySelector('svg'))).toEqual(geo(file('pesa-rusa')));
    expect(geo(box({ equipment: 'dumbbell' }).querySelector('svg'))).toEqual(geo(file('mancuerna')));
  });
});
