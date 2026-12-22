// @vitest-environment jsdom
// Zona 2 · G3a: panel de discos del teclado de «Diseño nuevo».
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { DiscPanel } from '../src/components/session-new/DiscPanel.jsx';
import { useDiscsOffStore, offOf } from '../src/stores/discsOffStore.js';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const KG = { 25: 4, 20: 4, 15: 2, 10: 2, 5: 2, 2.5: 2, 1.25: 0 };
const h = React.createElement;
const draw = (props) => { cleanup(); return render(h(DiscPanel, { equipment: 'barbell', weight: '110', inventory: { kg: KG }, barWeight: 20, off: [], onToggle: () => {}, ...props })); };
const list = () => screen.queryByTestId('disc-list')?.textContent.replace(/\u00a0/g, ' ') ?? null;
const drawn = () => [...document.querySelectorAll('[data-plate]')].map((e) => Number(e.dataset.plate));
afterEach(() => cleanup());

describe('DiscPanel', () => {
  it('barra: por lado, restando la barra; chips solo de los discos que hay en Equipo', () => {
    draw(); expect(list()).toBe('25 · 20'); expect(drawn()).toEqual([25, 20]); expect(screen.getByText('por lado · barra 20')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['25', '20', '15', '10', '5', '2,5']);
  });
  it('un disco apagado se quita del cálculo y queda tachado; tocarlo avisa', () => {
    const onToggle = vi.fn(); draw({ off: [25], onToggle });
    expect(list()).toBe('20 · 20 · 5');
    const chip = screen.getByLabelText('Disco de 25'); expect(chip.getAttribute('aria-pressed')).toBe('false'); expect(chip.innerHTML).toContain('line-through');
    fireEvent.click(chip); expect(onToggle).toHaveBeenCalledWith(25);
  });
  it('si no se arma exacto: sin dibujo y el aviso', () => {
    for (const weight of ['111', '10', '999']) { draw({ weight }); expect(screen.getByText('No se arma con estos discos'), weight).toBeTruthy(); expect(drawn()).toEqual([]); expect(screen.queryByTestId('panel-barbell')).toBeNull(); }
  });
  it('sin peso escrito no dice nada; el peso de la barra sola se nombra', () => {
    draw({ weight: '' }); expect(list()).toBeNull(); expect(screen.queryByText('No se arma con estos discos')).toBeNull();
    draw({ weight: '20' }); expect(list()).toBe('Solo la barra');
  });
  it('landmine: discos completos en un extremo, sin restar la barra, también con discos apagados', () => {
    draw({ equipment: 'landmine', weight: '45' }); expect(list()).toBe('25 · 20'); expect(screen.getByText('en un extremo')).toBeTruthy(); expect(screen.getByTestId('load-landmine')).toBeTruthy();
    draw({ equipment: 'landmine', weight: '45', off: [25] }); expect(list()).toBe('20 · 20 · 5');
    draw({ equipment: 'landmine', weight: '0.3' }); expect(screen.getByText('No se arma con estos discos')).toBeTruthy();
  });
});

describe('discos apagados: en memoria y por sesión', () => {
  it('alterna, se separa por unidad y otra sesión parte limpia', () => {
    const st = () => useDiscsOffStore.getState();
    st().toggle('s1', 'kg', 25); st().toggle('s1', 'lb', 45); st().toggle('s1', 'kg', 20); st().toggle('s1', 'kg', 20);
    expect(offOf(st(), 's1', 'kg')).toEqual([25]); expect(offOf(st(), 's1', 'lb')).toEqual([45]); expect(offOf(st(), 's2', 'kg')).toEqual([]);
    st().toggle('s2', 'kg', 15); expect(offOf(st(), 's2', 'kg')).toEqual([15]); expect(offOf(st(), 's2', 'lb')).toEqual([]);
  });
});

describe('en la vista nueva', () => {
  let a; const inventory = { kg: KG, lb: {} };
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
  afterAll(() => vi.useRealTimers());
  afterEach(async () => {
    a?.stop(); a = null;
    const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
    cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); useDiscsOffStore.setState({ sessionId: null, off: {} });
  });
  const start = async (equipment) => {
    const set = { id: 's', type: 'normal', weight: '110', reps: '5', rpe: '8', completed: false };
    a = await boot({ routine: { name: 'T', exercises: [{ id: 'e', name: 'Press', equipment, sets: [set] }] }, view: 'new', props: { inventory, barWeight: 20 } });
    await openPad();
  };
  const openPad = async () => { await a.click(screen.getAllByLabelText('Editar serie 1')[0]); await a.wait(30); };
  const pad = () => within(screen.getByRole('dialog', { name: 'Teclado' }));
  const calc = () => pad().queryByLabelText('Calculadora');
  const press = async (el) => { fireEvent.click(el); await a.settle(); };
  const panel = () => screen.queryByTestId('disc-panel');
  const field = (f) => document.body.querySelector(`[data-field="${f}"]`);

  it('cerrado por defecto; el ícono abre sin cambiar de campo; sigue al campo y reabrir el teclado lo cierra', async () => {
    await start('barbell');
    expect(panel()).toBeNull(); expect(calc().getAttribute('aria-expanded')).toBe('false');
    await press(calc()); expect(panel()).toBeTruthy(); expect(field('weight').getAttribute('aria-pressed')).toBe('true');
    expect(calc().innerHTML).toContain('bg-volt');
    await press(field('reps')); expect(panel()).toBeNull(); expect(calc()).toBeNull();
    await press(field('weight')); expect(panel()).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' }); await a.wait(320); await openPad(); expect(panel()).toBeNull();
  });

  it('apagar un disco recalcula, se recuerda al reabrir y no toca Equipo ni el dibujo de la tarjeta', async () => {
    await start('barbell');
    const card = () => screen.getByTestId('load-barbell').innerHTML;
    const before = card();
    await press(calc()); await press(pad().getByLabelText('Disco de 25'));
    expect(list()).toBe('20 · 20 · 5'); expect(card()).toBe(before); expect(inventory.kg).toEqual(KG);
    fireEvent.keyDown(window, { key: 'Escape' }); await a.wait(320); await openPad(); await press(calc());
    expect(list()).toBe('20 · 20 · 5');
  });

  it.each(['smith', 'dumbbell', 'machine', 'cable', 'kettlebell', 'band', 'bodyweight', null])('%s: sin ícono', async (equipment) => {
    await start(equipment); expect(calc()).toBeNull();
  });
  it('landmine sí lo tiene', async () => { await start('landmine'); await press(calc()); expect(screen.getByText('en un extremo')).toBeTruthy(); });
});
