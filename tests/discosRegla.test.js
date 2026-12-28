// @vitest-environment jsdom
// TECLADO.md §1: «hay o no hay», límites compartidos, landmine y lastre por extremo, y la portada sin límites.
import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import { LoadDrawing } from '../src/components/session-new/LoadDrawing.jsx';
import { BarraCargada } from '../src/components/portada/BarraCargada.jsx';
import { useCalculatorStore, calculatorInitial, SIN_USO_MS } from '../src/stores/calculatorStore.js';
import { discosUsables } from '../src/utils/discos.js';

const KG = { 25: 1, 20: 3, 15: 0, 10: 2, 5: 2, 2.5: 2, 1.25: 2 };
const h = React.createElement;
const limitar = (kg) => act(() => { useCalculatorStore.getState().usar({ limites: { kg, lb: {} } }); });
const discos = (c) => [...c.querySelectorAll('[data-plate]')].map((e) => Number(e.dataset.plate));
const dibujo = (equipment, weight, name = 'Press') => render(h(LoadDrawing, { equipment, weight, name, barWeight: 20, inventory: { kg: KG } })).container;
afterEach(() => { cleanup(); vi.useRealTimers(); useCalculatorStore.setState(calculatorInitial()); });

describe('discosUsables', () => {
  it('con cantidad mayor que 0 es de sobra; 0 no está; el límite es por lado o por extremo; el inventario no cambia', () => {
    const antes = JSON.stringify(KG);
    expect(discosUsables({ 25: 1, 20: 3, 15: 0, 10: -2 })).toEqual({ 25: Infinity, 20: Infinity });
    expect(discosUsables({ 25: 1 }, { 25: 3 })).toEqual({ 25: 6 });
    expect(discosUsables({ 25: 1 }, { 25: 3 }, 1)).toEqual({ 25: 3 });
    expect(JSON.stringify(KG)).toBe(antes);
  });
});

describe('dibujo de la serie en curso', () => {
  it('barra: usa los límites, y se actualiza al cambiarlos', () => {
    const c = dibujo('barbell', 170); expect(discos(c)).toEqual([25, 25, 25]);
    limitar({ 25: 1 }); expect(discos(c)).toEqual([25, 20, 20, 10]);
    limitar({ 25: 0 }); expect(discos(c)).toEqual([20, 20, 20, 10, 5]);
  });
  it.each([['landmine', 'Press'], ['bodyweight', 'Dominadas']])('%s: el límite cuenta los de UN extremo (1 y 3)', (equipment, name) => {
    const c = dibujo(equipment, 100, name); expect(discos(c)).toEqual([25, 25, 25, 25]);
    limitar({ 25: 1 }); expect(discos(c)).toEqual([25, 20, 20, 20, 10, 5]);
    limitar({ 25: 3 }); expect(discos(c)).toEqual([25, 25, 25, 20, 5]);
  });
});

describe('portada', () => {
  it('hay o no hay, sin los límites de ese rato; si no se arma exacto, se acerca sin pasarse', () => {
    limitar({ 25: 0 });
    const c = render(h(BarraCargada, { peso: 171, barra: 20, stock: KG })).container;
    expect(discos(c)).toEqual([25, 25, 25, 25, 25, 25]); // tres por lado, dibujados a los dos
    expect(c.textContent).toContain('171');
  });
});

describe('6 horas', () => {
  it('la sesión revisa sin contar como uso; vencidas, se van los límites y la barra escrita', () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-28T08:00:00'));
    const st = () => useCalculatorStore.getState();
    st().usar({ limites: { kg: { 25: 1 }, lb: {} }, barra: { valor: '30', unit: 'kg' } });
    vi.setSystemTime(Date.now() + SIN_USO_MS - 1000); st().revisar(false);
    expect(st().limites.kg).toEqual({ 25: 1 }); expect(st().barra.valor).toBe('30');
    vi.setSystemTime(Date.now() + 2000); st().revisar(false);
    expect(st().limites.kg).toEqual({}); expect(st().barra).toBeNull();
  });
});
