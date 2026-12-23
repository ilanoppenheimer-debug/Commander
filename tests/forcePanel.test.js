// @vitest-environment jsdom
// Zona 2 · G3b: tabla de fuerza del teclado de «Diseño nuevo».
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { ForcePanel } from '../src/components/session-new/ForcePanel.jsx';
import { tableReps, openingRpe, forceRow } from '../src/components/session-new/forceTable.js';
import { calcWorkWeight, computeExercise1RM } from '../src/utils/strengthMath.js';
import { roundToEquipment } from '../src/utils/blocksMath.js';
import { boot, T0 } from './helpers/activeSessionHarness.js';

afterEach(() => cleanup());

describe('la tabla', () => {
  it.each([
    ['', [1, 2, 3, 4, 5]], [undefined, [1, 2, 3, 4, 5]], ['0', [1, 2, 3, 4, 5]], ['1', [1, 2, 3, 4, 5]], ['3', [1, 2, 3, 4, 5]],
    ['4', [2, 3, 4, 5, 6]], ['8', [6, 7, 8, 9, 10]], ['10', [8, 9, 10, 11, 12]], ['11', [8, 9, 10, 11, 12]], ['12', [8, 9, 10, 11, 12]], ['30', [8, 9, 10, 11, 12]],
  ])('reps «%s» → %j', (reps, expected) => expect(tableReps(reps)).toEqual(expected));

  it.each([['7', 7], ['8', 8], ['9', 9], ['', 8], [undefined, 8], ['6', 8], ['6.5', 8], ['7.5', 8], ['8.5', 8], ['10', 8]])('RPE de la serie «%s» → abre en @%s', (rpe, expected) => expect(openingRpe(rpe)).toBe(expected));

  it('cada carga es calcWorkWeight redondeada al paso del implemento, en todas las filas y RPE', () => {
    for (const equipment of ['barbell', 'dumbbell', 'smith', 'landmine']) {
      for (const oneRM of [37.3, 123, 241.9]) {
        for (let reps = 1; reps <= 12; reps++) {
          for (const rpe of [7, 8, 9]) {
            for (const cell of forceRow({ oneRM, reps: String(reps), rpe, equipment })) {
              expect(cell.weight).toBe(roundToEquipment(calcWorkWeight(oneRM, cell.reps, rpe), equipment));
            }
          }
        }
      }
    }
    expect(forceRow({ oneRM: 123, reps: '1', rpe: 8, equipment: 'barbell' }).map((c) => c.weight)).toEqual([112.5, 110, 107.5, 105, 102.5]);
  });

  it('en pantalla: 1RM, cargas con coma, cambio de RPE y lo que entrega al tocar', () => {
    const onPick = vi.fn();
    render(React.createElement(ForcePanel, { oneRM: 123.4, reps: '1', rpe: '7', equipment: 'barbell', onPick }));
    const loads = () => [...document.querySelectorAll('[data-reps]')].map((b) => b.textContent);
    expect(screen.getByTestId('one-rm').textContent).toBe('123');
    expect(screen.getByRole('button', { name: '@7' }).getAttribute('aria-pressed')).toBe('true');
    expect(loads()[0]).toBe('1 rep110');
    fireEvent.click(screen.getByRole('button', { name: '@9' }));
    expect(loads()[0]).toBe('1 rep117,5');
    fireEvent.click(document.querySelector('[data-reps="1"]'));
    expect(onPick).toHaveBeenCalledWith('117.5');
    expect(screen.getByTestId('force-panel').textContent).not.toMatch(/récord|mejor|peor|sobre|bajo/i);
  });
});

describe('en la vista nueva', () => {
  let a;
  const history = (equipment) => [{ historyId: 'h', completedAt: '2026-12-07T15:00:00.000Z', exercises: [{ id: 'x', name: 'Press', equipment, sets: [{ type: 'top', weight: '100', reps: '5', rpe: '8', completed: true }] }] }];
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
  afterAll(() => vi.useRealTimers());
  afterEach(async () => {
    a?.stop(); a = null;
    const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
    cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
  });
  const start = async (equipment, { past = history(equipment), set = {} } = {}) => {
    const s = { id: 's', type: 'normal', weight: '150', reps: '1', rpe: '7', completed: false, ...set };
    a = await boot({ routine: { name: 'T', exercises: [{ id: 'e', name: 'Press', equipment, sets: [s] }] }, view: 'new', history: past, props: { inventory: { kg: { 20: 8 }, lb: {} }, barWeight: 20 } });
    await a.click(screen.getAllByLabelText('Editar serie 1')[0]); await a.wait(30);
  };
  const pad = () => within(screen.getByRole('dialog', { name: 'Teclado' }));
  const calc = () => pad().queryByLabelText('Calculadora');
  const press = async (el) => { fireEvent.click(el); await a.settle(); };
  const field = (f) => document.body.querySelector(`[data-field="${f}"]`);
  const stored = () => { const s = a.store().exercises[0].sets[0]; return [s.weight, s.reps, s.rpe]; };

  it.each(['reps', 'rpe'])('%s: el 1RM sale del historial, no de la serie que se escribe', async (f) => {
    await start('barbell');
    await press(field(f)); await press(calc());
    const expected = computeExercise1RM('Press', history('barbell'), { equipment: 'barbell' }).current1RM;
    expect(screen.getByTestId('one-rm').textContent).toBe(String(Math.round(expected)));
    expect(expected).toBeLessThan(150); // la serie en curso pesa 150: no cuenta
    expect(screen.queryByTestId('disc-panel')).toBeNull();
  });

  it('tocar una carga escribe solo KG, devuelve el foco a KG y el panel pasa a discos', async () => {
    await start('barbell');
    await press(field('reps')); await press(calc());
    const cell = document.querySelector('[data-reps="3"]'); const load = cell.lastChild.textContent.replace(',', '.');
    const [, reps, rpe] = stored();
    await press(cell);
    expect(stored()).toEqual([load, reps, rpe]); // reps y RPE quedan como estaban
    expect(reps).not.toBe('');
    expect(field('weight').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('disc-panel')).toBeTruthy(); expect(screen.queryByTestId('force-panel')).toBeNull();
  });

  it('sobre un KG sugerido: la carga le quita la marca y la siguiente tecla agrega detrás', async () => {
    await start('dumbbell', { set: { weight: '', reps: '', rpe: '' } });
    await press(field('reps')); await press(calc()); await press(document.querySelector('[data-reps]'));
    const load = stored()[0];
    expect(screen.queryByTestId('force-panel')).toBeNull(); // mancuerna: en KG no hay panel
    expect(calc()).toBeNull();
    fireEvent.click(pad().getAllByRole('button').find((b) => b.textContent === ',')); fireEvent.click(pad().getAllByRole('button').find((b) => b.textContent === '5')); await a.settle();
    expect(stored()[0]).toBe(load.includes('.') ? load : `${load}.5`);
  });

  it.each(['machine', 'cable', 'kettlebell', 'band', 'bodyweight', null])('%s: sin ícono aunque haya historial', async (equipment) => {
    await start(equipment); await press(field('reps')); expect(calc()).toBeNull(); await press(field('rpe')); expect(calc()).toBeNull();
  });
  it('sin historial del ejercicio (o solo de otro implemento): sin ícono en REPS ni RPE', async () => {
    await start('barbell', { past: history('dumbbell') });
    await press(field('reps')); expect(calc()).toBeNull(); await press(field('rpe')); expect(calc()).toBeNull();
  });
});
