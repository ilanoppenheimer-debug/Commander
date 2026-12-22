// @vitest-environment jsdom
// Zona 2 · G2: el teclado de «Diseño nuevo». Paridad de escrituras con el actual, los errores que corrige, «la primera tecla reemplaza», incrementos y papelera.
import 'fake-indexeddb/auto';
import React, { useState } from 'react';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { CustomNumPad } from '../src/components/keypad/CustomNumPad.jsx';
import { CustomNumPadNew } from '../src/components/session-new/CustomNumPadNew.jsx';
import { routineMd, exBlock } from './fixtures/builders.js';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const wait = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
let log; let set; const calls = {};
async function mount({ Pad = CustomNumPadNew, initial = {}, field = 'weight', equipment = 'barbell', overrides = {}, replaceOnType = [] } = {}) {
  cleanup(); log = []; set = { type: 'normal', weight: '', reps: '', rpe: '', ...initial };
  Object.assign(calls, { next: 0, save: 0, close: 0, del: 0, inc: [] });
  const Host = () => {
    const [s, setS] = useState(set);
    const [f, setF] = useState(field);
    const [marks, setMarks] = useState(replaceOnType);
    return React.createElement(Pad, {
      open: true, set: s, activeField: f, setIndex: 2, exerciseName: 'Press Banca', equipment, exerciseMeta: null, globalOverrides: overrides, replaceOnType: marks,
      onChange: (k, v) => { log.push([k, v]); setMarks((m) => m.filter((x) => x !== k)); set = { ...s, [k]: v }; setS(set); }, onSwitchField: setF,
      onNext: () => { calls.next += 1; }, onSave: () => { calls.save += 1; }, onClose: () => { calls.close += 1; },
      onDelete: () => { calls.del += 1; }, onSaveIncrement: (...a) => calls.inc.push(a),
    });
  };
  render(React.createElement(Host));
  await wait(20);
}
const btn = (text) => screen.getAllByRole('button').find((b) => b.textContent === text);
const tap = (...keys) => keys.forEach((k) => fireEvent.click(btn(k)));
const press = (...keys) => keys.map((key) => fireEvent.keyDown(window, { key }));
const bs = () => screen.queryByLabelText('Borrar') ?? screen.getByText('⌫');
const backspace = () => { fireEvent.pointerDown(bs()); fireEvent.pointerUp(bs()); };
const hold = async (text) => { fireEvent.mouseDown(btn(text)); await wait(550); fireEvent.mouseUp(btn(text)); fireEvent.click(btn(text)); };
const shown = (f) => document.body.querySelector(`[data-field="${f}"] [data-value]`).textContent;
afterEach(() => cleanup());

describe('paridad de escrituras con el teclado actual', () => {
  it.each([
    ['teclas y punto', 'weight', {}, ['1', '0', '0', '.', '5', '.', 'Backspace', '2']],
    ['punto en vacío', 'weight', {}, ['.', '5']],
    ['límites de peso', 'weight', {}, ['9', '9', '9', '9', '.', '5']],
    ['reps', 'reps', {}, ['9', '9', '1', '.']],
    ['rpe', 'rpe', {}, ['1', '0', '0', 'Backspace', 'Backspace', '8', '.', '5']],
    ['sobre un valor escrito', 'weight', { weight: '10' }, ['8']],
  ])('%s: las mismas teclas físicas dejan las mismas escrituras', async (_, field, initial, keys) => {
    await mount({ Pad: CustomNumPad, field, initial }); press(...keys); const old = log;
    await mount({ field, initial }); press(...keys);
    expect(log).toEqual(old); expect(log.length).toBeGreaterThan(0);
  });

  it('en pantalla: dígitos, coma, borrar, borrar largo, ± y SIG / listo / cerrar / fondo', async () => {
    await mount({ initial: { weight: '100' } });
    tap('0'); expect(set.weight).toBe('100'); // 1000 pasa de 999
    tap(',', '5'); expect(set.weight).toBe('100.5'); expect(shown('weight')).toBe('100,5');
    backspace(); expect(set.weight).toBe('100.');
    fireEvent.pointerDown(bs()); await wait(700); fireEvent.pointerUp(bs()); expect(set.weight).toBe('');
    tap('+5', '+2,5', '−5'); expect(set.weight).toBe('2.5'); tap('−2,5'); expect(set.weight).toBe('0');
    tap('SIG→'); fireEvent.click(screen.getByLabelText('Listo')); fireEvent.click(screen.getByLabelText('Cerrar')); fireEvent.click(screen.getByTestId('keypad-backdrop'));
    press('Tab', 'Enter', 'Escape'); expect(calls).toMatchObject({ next: 3, save: 1, close: 3 });
    fireEvent.click(document.body.querySelector('[data-field="reps"]')); tap('5'); expect(set.reps).toBe('5'); expect(btn(',').className).toContain('pointer-events-none');
  });
});

describe('errores que el teclado nuevo corrige', () => {
  it('«05» pasa a «5» y «0.5» se puede escribir', async () => {
    await mount(); tap('0'); expect(set.weight).toBe('0'); tap('5'); expect(set.weight).toBe('5');
    await mount(); tap('0', ',', '5'); expect(set.weight).toBe('0.5');
    await mount({ field: 'reps' }); tap('0', '0', '8'); expect(set.reps).toBe('8');
    await mount({ initial: { weight: '05' } }); tap('3'); expect(set.weight).toBe('53');
  });

  it('la coma del teclado físico también es el decimal', async () => { await mount(); press('2', ',', '5'); expect(set.weight).toBe('2.5'); });

  it('máximo 2 decimales en KG y 1 en RPE', async () => {
    await mount(); tap('1', ',', '2', '5', '9'); press('9'); expect(set.weight).toBe('1.25');
    await mount({ field: 'rpe' }); tap('8', ',', '5', '5'); expect(set.rpe).toBe('8.5');
  });

  it('un valor viejo con más decimales no se recorta si nadie lo edita: no crece, pero se puede borrar', async () => {
    await mount({ initial: { weight: '100.1234' } });
    expect(shown('weight')).toBe('100,1234'); tap('5'); expect(log).toEqual([]);
    backspace(); expect(set.weight).toBe('100.123');
  });

  it('selector de incrementos abierto: el teclado físico no escribe ni avanza; Escape cierra solo el selector', async () => {
    await mount({ initial: { weight: '10' } }); await hold('+5');
    expect(log).toEqual([]); expect(screen.getByRole('dialog', { name: 'Incremento grande' })).toBeTruthy();
    press('7', '.', 'Backspace', 'Tab', 'Enter'); expect(log).toEqual([]); expect(calls.next).toBe(0);
    press('Escape'); expect(screen.queryByRole('dialog', { name: 'Incremento grande' })).toBeNull(); expect(calls.close).toBe(0);
    press('7'); expect(set.weight).toBe('107'); press('Escape'); expect(calls.close).toBe(1);
  });
});

describe('la primera tecla reemplaza lo que puso la app', () => {
  const marked = { initial: { weight: '90', reps: '5', rpe: '8' }, replaceOnType: ['weight', 'reps', 'rpe'] };
  it.each([['en pantalla', (k) => tap(k)], ['teclado físico', (k) => press(k)]])('%s: «90» + 8 → «8», y desde ahí agrega', async (_, key) => {
    await mount(marked); key('8'); expect(set.weight).toBe('8'); key('5'); expect(set.weight).toBe('85');
  });
  it('el punto también reemplaza', async () => { await mount(marked); tap(','); expect(set.weight).toBe('0.'); });
  it('borrar y ± no reemplazan: parten de lo que se ve', async () => {
    await mount(marked); backspace(); expect(set.weight).toBe('9');
    await mount(marked); tap('+5'); expect(set.weight).toBe('95');
  });
  it('sin marca se agrega detrás, como siempre', async () => { await mount({ initial: { weight: '9' } }); tap('8'); expect(set.weight).toBe('98'); });
});

describe('incrementos y cabecera', () => {
  it('elegir en el selector avisa campo, tamaño y valor; respeta lo configurado en Ajustes', async () => {
    await mount({ overrides: { weight: { barbell: { small: 1.25, large: 20, options: [1.25, 10, 20] } } } });
    await hold('+1,25'); tap('±10'); expect(calls.inc).toEqual([['weight', 'small', 10]]);
    await mount({ field: 'rpe' }); await hold('+1'); tap('±2'); expect(calls.inc).toEqual([['rpe', 'large', 2]]);
  });
  it('en el selector lo elegido va con borde blanco; volt queda para las acciones', async () => {
    await mount(); await hold('+5');
    expect(btn('±5').className).toContain('border-white'); expect(btn('±10').className).toContain('border-transparent');
    for (const b of within(screen.getByRole('dialog', { name: 'Incremento grande' })).getAllByRole('button')) expect(b.className).not.toContain('volt');
  });
  it('sin implemento no hay dónde guardar el peso: el selector no se abre (y el ajuste largo no suma)', async () => {
    await mount({ equipment: null }); await hold('+5'); expect(screen.queryByRole('dialog', { name: 'Incremento grande' })).toBeNull(); expect(log).toEqual([]);
  });
  it('serie, tipo, «Anterior», ejercicio y papelera', async () => {
    await mount({ initial: { type: 'top' } });
    expect(screen.getByText('T')).toBeTruthy(); expect(screen.getByText('SERIE 2')).toBeTruthy(); expect(screen.getByText('· Primera serie')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Borrar serie')); expect(calls.del).toBe(1);
  });
});

// ── En la vista nueva, sobre la sesión ───────────────────────────────────────────────────────────────────────────
const HISTORY = [{ historyId: 'h', completedAt: '2026-12-07T15:00:00.000Z', exercises: [{ id: 'x', name: 'Curl', equipment: 'dumbbell', sets: [{ type: 'normal', weight: '20', reps: '10', rpe: '8', completed: true }] }] }];
const MD = routineMd({ header: 'nombre: T\nfecha: 2026-12-14', exercises: [exBlock({ name: 'Curl', bullets: ['equipo: dumbbell', 'descanso: 90s'], rows: [['normal', '-', '-', '-', '90s'], ['normal', '-', '-', '-', '90s']] })] });

describe('en la vista nueva', () => {
  let a; let overrides;
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
  afterAll(() => vi.useRealTimers());
  afterEach(async () => {
    a?.stop(); a = null;
    const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
    cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
  });
  const start = async () => {
    const { parseRoutineMarkdown } = await import('../src/utils/routineImport/parser.js');
    const { convertImportedToRoutine } = await import('../src/utils/routineImport/converter.js');
    const r = { ...(await convertImportedToRoutine(parseRoutineMarkdown(MD).routine, {}, {}, 'new', {})), id: 'r', routineId: 'r', isImported: true };
    overrides = {};
    a = await boot({ routine: r, history: HISTORY, view: 'new', props: { setGlobalIncrementOverrides: (fn) => { overrides = fn(overrides); } } });
    await a.click(screen.getAllByLabelText('Editar serie 1')[0]); // el número grande de la serie en curso
    await a.wait(30);
  };
  const sets = () => a.store().exercises[0].sets.map((s) => `${s.weight}×${s.reps}@${s.rpe}`);
  const pad = () => within(screen.getByRole('dialog', { name: 'Teclado' }));
  const key = async (name) => { fireEvent.click(pad().getAllByRole('button').find((b) => b.textContent === name)); await a.settle(); };

  it('abre con lo sugerido, la primera tecla lo reemplaza y SIG rellena la serie siguiente', async () => {
    await start(); expect(sets()).toEqual(['20×10@8', '×@']);
    await key('1'); await key('2'); expect(sets()[0]).toBe('12×10@8');
    await key('SIG→'); await key('SIG→'); await key('SIG→');
    expect(sets()[1]).toBe('12×10@8'); await key('3'); expect(sets()[1]).toBe('3×10@8');
  });

  it('el incremento elegido se guarda por implemento, como en Ajustes', async () => {
    await start();
    const plus = pad().getByRole('button', { name: '+2' });
    fireEvent.mouseDown(plus); await a.wait(550); fireEvent.mouseUp(plus);
    fireEvent.click(screen.getByRole('button', { name: '±5' })); await a.settle();
    expect(overrides).toEqual({ weight: { dumbbell: { small: 1, large: 5, options: [0.5, 1, 2, 2.5, 5] } } });
  });

  it('la papelera borra la serie, cierra el teclado y se puede deshacer', async () => {
    await start();
    fireEvent.click(pad().getByLabelText('Borrar serie')); await a.wait(320);
    expect(sets()).toHaveLength(1); expect(screen.queryByRole('dialog', { name: 'Teclado' })).toBeNull();
    expect(a.toasts.at(-1)[0]).toBe('Serie borrada');
    await a.undo(); expect(sets()).toEqual(['20×10@8', '×@']);
  });
});
