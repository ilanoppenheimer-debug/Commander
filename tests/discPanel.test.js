// @vitest-environment jsdom
// Zona 2 · G3a: panel de discos del teclado de «Diseño nuevo».
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { DiscPanel } from '../src/components/session-new/DiscPanel.jsx';
import { useCalculatorStore, calculatorInitial, SIN_USO_MS } from '../src/stores/calculatorStore.js';
import { db } from '../src/db/database.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const KG = { 25: 1, 20: 3, 15: 2, 10: 2, 5: 2, 2.5: 2, 1.25: 0 };
const h = React.createElement;
const onPick = vi.fn();
const draw = (props) => { cleanup(); return render(h(DiscPanel, { equipment: 'barbell', weight: '110', inventory: { kg: KG }, barWeight: 20, onPick, ...props })); };
const drawn = () => [...document.querySelectorAll('[data-plate]')].map((e) => Number(e.dataset.plate));
const disco = (p) => screen.getAllByRole('button', { name: new RegExp(`^Limitar disco de ${String(p).replace('.', ',')} `) }).at(-1);
const fila = () => screen.queryByRole('group', { name: /hoy$/ });
const opciones = () => within(fila()).getAllByRole('button').map((b) => b.textContent);
const elegir = (t) => fireEvent.click(within(fila()).getByRole('button', { name: t }));
const flecha = () => screen.queryByRole('button', { name: 'Usar todos los discos' });
const cercanos = () => screen.queryAllByTestId('peso-cercano').map((e) => e.textContent);
const limites = () => useCalculatorStore.getState().limites.kg;
afterEach(() => { cleanup(); onPick.mockClear(); useCalculatorStore.setState(calculatorInitial()); });

describe('DiscPanel', () => {
  it('barra: la de Cargar, con los discos que hay de sobra; sin lista ni chips', () => {
    draw(); expect(drawn()).toEqual([25, 20]); expect(screen.getByText('Por lado · barra 20')).toBeTruthy();
    draw({ weight: '170' }); expect(drawn()).toEqual([25, 25, 25]);
    expect(screen.queryByTestId('disc-list')).toBeNull(); expect(screen.queryByLabelText('Disco de 25')).toBeNull(); expect(flecha()).toBeNull();
  });
  it('tocar un disco: «De 25 por lado, hoy» con 0, los menores y Todos; la flecha vuelve a todos', () => {
    draw({ weight: '170' }); fireEvent.click(disco(25));
    expect(fila().getAttribute('aria-label')).toBe('De 25 por lado, hoy'); expect(opciones()).toEqual(['0', '1', '2', '3', 'Todos']);
    elegir('1'); expect(fila()).toBeNull(); expect(drawn()).toEqual([25, 20, 20, 10]); expect(limites()).toEqual({ 25: 1 });
    fireEvent.click(flecha()); expect(drawn()).toEqual([25, 25, 25]); expect(limites()).toEqual({});
  });
  it('con un disco puesto: 0 · 1 · Todos; elegir 1 no cambia el dibujo, deja el límite, sale la flecha y queda marcado', () => {
    const kg = { 25: 2, 20: 0, 15: 0, 10: 2, 5: 2, 2.5: 2, 1.25: 2 };
    for (const [equipment, peso, despues, antes, sin] of [['barbell', '142.5', '110', [25, 25, 10, 1.25], [25, 10, 10]], ['landmine', '61.25', '45', [25, 25, 10, 1.25], [25, 10, 10]]]) {
      const ver = (weight) => h(DiscPanel, { equipment, weight, inventory: { kg }, barWeight: 20, onPick });
      cleanup(); useCalculatorStore.setState(calculatorInitial());
      const v = render(ver(peso));
      const barra = () => [...screen.getByTestId('barra-discos').querySelectorAll('[data-plate]')].map((e) => Number(e.dataset.plate));
      expect(barra(), equipment).toEqual(antes); expect(flecha()).toBeNull();
      v.rerender(ver(despues)); expect(barra()).toEqual(sin);
      v.rerender(ver(peso)); fireEvent.click(disco(10));
      expect(opciones()).toEqual(['0', '1', 'Todos']); elegir('1');
      expect(barra()).toEqual(antes); expect(flecha()).toBeTruthy(); expect(limites()).toEqual({ 10: 1 });
      fireEvent.click(disco(10)); expect(within(fila()).getByRole('button', { name: '1' }).className).toContain('!bg-ic-text'); fireEvent.click(document.body);
      v.rerender(ver(despues)); expect(barra(), equipment).toEqual([25, 10, 5, 5]);
    }
  });
  it('la fila se cierra al elegir, al tocar el mismo disco, al tocar fuera y al cambiar el peso', () => {
    const v = draw();
    fireEvent.click(disco(25)); fireEvent.click(disco(25)); expect(fila()).toBeNull();
    fireEvent.click(disco(25)); fireEvent.click(document.body); expect(fila()).toBeNull();
    fireEvent.click(disco(25)); v.rerender(h(DiscPanel, { equipment: 'barbell', weight: '120', inventory: { kg: KG }, barWeight: 20, onPick })); expect(fila()).toBeNull();
  });
  it('no se arma: el texto y los más cercanos; tocar uno lo entrega como texto', () => {
    draw({ weight: '111' }); expect(screen.getByRole('status').textContent).toBe('No se arma con estos discos'); expect(drawn()).toEqual([]);
    expect(cercanos()).toEqual(['110', '115']); fireEvent.click(screen.getByText('115')); expect(onPick).toHaveBeenCalledWith('115');
    draw({ weight: '10' }); expect(cercanos()).toEqual(['20']);
  });
  it('sin peso o con la barra sola: barra vacía, sin aviso', () => {
    for (const weight of ['', '20']) { draw({ weight }); expect(screen.queryByRole('status')).toBeNull(); expect(drawn()).toEqual([]); expect(screen.getByTestId('barra-discos')).toBeTruthy(); }
  });
  it('landmine: un extremo, sin restar la barra; «De 25, hoy» y el límite cuenta los de ese extremo (1 y 3)', () => {
    draw({ equipment: 'landmine', weight: '100' });
    expect(screen.getByText('En un extremo')).toBeTruthy(); expect(screen.getByTestId('load-landmine')).toBeTruthy();
    const barra = () => [...screen.getByTestId('barra-discos').querySelectorAll('[data-plate]')].map((e) => Number(e.dataset.plate));
    expect(barra()).toEqual([25, 25, 25, 25]);
    fireEvent.click(disco(25)); expect(fila().getAttribute('aria-label')).toBe('De 25, hoy'); expect(opciones()).toEqual(['0', '1', '2', '3', '4', 'Todos']);
    elegir('3'); expect(barra()).toEqual([25, 25, 25, 20, 5]);
    fireEvent.click(disco(25)); elegir('1'); expect(barra()).toEqual([25, 20, 20, 20, 15]);
    draw({ equipment: 'landmine', weight: '0.3' }); expect(screen.getByRole('status')).toBeTruthy(); expect(cercanos()).toEqual(['2,5']);
  });
  it('no cambia el inventario', () => {
    const antes = JSON.stringify(KG); draw({ weight: '170' }); fireEvent.click(disco(25)); elegir('0'); expect(JSON.stringify(KG)).toBe(antes);
  });
});

describe('en la vista nueva', () => {
  let a; const inventory = { kg: KG, lb: {} };
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
  afterAll(() => vi.useRealTimers());
  afterEach(async () => {
    a?.stop(); a = null;
    const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
    cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); vi.setSystemTime(T0);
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

  it('limitar y volver: cambia el dibujo de la tarjeta, se recuerda al reabrir y deja la sesión idéntica en Zustand y en Dexie', async () => {
    await start('barbell');
    const card = () => screen.getByTestId('load-barbell').innerHTML;
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    const todo = async () => JSON.stringify([useSessionStore.getState().session, await Promise.all(db.tables.map((t) => t.toArray()))]);
    const conCalc = card();
    await press(calc()); await a.wait(1500);
    const antes = await todo();
    await press(disco(25)); await press(within(fila()).getByRole('button', { name: '0' }));
    expect(drawn()).toContain(20); expect(card()).not.toBe(conCalc); expect(await todo()).toBe(antes);
    fireEvent.keyDown(window, { key: 'Escape' }); await a.wait(320); await openPad(); await press(calc());
    expect(flecha()).toBeTruthy(); expect(screen.queryByRole('button', { name: /^Limitar disco de 25 / })).toBeNull();
    await press(flecha()); await a.wait(1500); expect(card()).toBe(conCalc); expect(await todo()).toBe(antes); expect(inventory.kg).toEqual(KG);
  });

  it('el peso cercano escribe en KG como una tecla: no marca la serie ni cambia de campo', async () => {
    await start('barbell'); await press(calc());
    for (const key of ['Backspace', 'Backspace', 'Backspace', '1', '1', '1']) { fireEvent.keyDown(window, { key }); await a.settle(); }
    await press(screen.getByText('115'));
    expect(field('weight').querySelector('[data-value]').textContent).toBe('115'); expect(field('weight').getAttribute('aria-pressed')).toBe('true');
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    const s = useSessionStore.getState().session.exercises[0].sets[0];
    expect(String(s.weight)).toBe('115'); expect(s.completed).toBe(false);
  });

  it('las 6 horas se revisan al abrir el teclado y al volver a la app', async () => {
    await start('barbell');
    fireEvent.keyDown(window, { key: 'Escape' }); await a.wait(320);
    act(() => { useCalculatorStore.getState().usar({ limites: { kg: { 25: 0 }, lb: {} } }); });
    vi.setSystemTime(Date.now() + SIN_USO_MS);
    await openPad(); expect(limites()).toEqual({});
    act(() => { useCalculatorStore.getState().usar({ limites: { kg: { 25: 0 }, lb: {} } }); });
    vi.setSystemTime(Date.now() + SIN_USO_MS);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); }); expect(limites()).toEqual({});
    // Volver a la app desde la sesión no cuenta como uso: dos mitades suman las 6 horas.
    act(() => { useCalculatorStore.getState().usar({ limites: { kg: { 25: 0 }, lb: {} } }); });
    for (const queda of [{ 25: 0 }, {}]) {
      vi.setSystemTime(Date.now() + SIN_USO_MS / 2);
      act(() => { document.dispatchEvent(new Event('visibilitychange')); }); expect(limites()).toEqual(queda);
    }
  });

  it('«atrás», en orden: el selector de saltos, la fila del disco y el teclado', async () => {
    let watcher = null;
    window.CloseWatcher = class { constructor() { watcher = this; } destroy() { watcher = null; } };
    useDesignStore.setState({ newDesign: true });
    try {
      await start('barbell'); await press(calc());
      const atras = async () => { await a.wait(20); act(() => { watcher.onclose(); }); await a.wait(320); };
      await press(disco(25)); expect(fila()).toBeTruthy();
      const chip = within(screen.getByRole('dialog', { name: 'Teclado' })).getByRole('button', { name: '+2,5' });
      fireEvent.mouseDown(chip); await a.wait(600); fireEvent.mouseUp(chip);
      expect(screen.getByRole('dialog', { name: 'Incremento chico' })).toBeTruthy();
      await atras(); expect(screen.queryByRole('dialog', { name: 'Incremento chico' })).toBeNull(); expect(fila()).toBeTruthy();
      await atras(); expect(fila()).toBeNull(); expect(panel()).toBeTruthy();
      await atras(); expect(screen.queryByRole('dialog', { name: 'Teclado' })).toBeNull();
    } finally { delete window.CloseWatcher; useDesignStore.setState({ newDesign: false }); }
  });

  it('un RPE sin anotar (0) se ve «—», con y sin el campo activo; el valor guardado no cambia', async () => {
    const set = { id: 's', type: 'normal', weight: '110', reps: '5', rpe: 0, completed: false };
    a = await boot({ routine: { name: 'T', exercises: [{ id: 'e', name: 'Press', equipment: 'barbell', sets: [set] }] }, view: 'new', props: { inventory, barWeight: 20 } });
    await openPad();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    const guardado = () => useSessionStore.getState().session.exercises[0].sets[0].rpe;
    const visto = () => field('rpe').querySelector('[data-value]').textContent;
    const antes = guardado();
    expect(visto()).toBe('—'); await press(field('rpe')); expect(visto()).toBe('—'); expect(guardado()).toBe(antes);
    fireEvent.keyDown(window, { key: '8' }); await a.settle(); expect(visto()).toBe('8'); expect(String(guardado())).toBe('8');
    expect(screen.getByRole('dialog', { name: 'Teclado' })).toBeTruthy();
  });

  it.each(['smith', 'dumbbell', 'machine', 'cable', 'kettlebell', 'band', 'bodyweight', null])('%s: sin ícono', async (equipment) => {
    await start(equipment); expect(calc()).toBeNull();
  });
  it('landmine sí lo tiene', async () => { await start('landmine'); await press(calc()); expect(screen.getByText('En un extremo')).toBeTruthy(); });
});
