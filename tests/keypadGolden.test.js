// @vitest-environment jsdom
// GOLDEN del teclado actual (zona 2, G0): caracteriza <CustomNumPad> antes de construir el teclado nuevo. La vista vieja lo sigue usando y debe quedar igual.
// Describe lo que HOY hace, incluidos los errores conocidos (marcados «BUG»): aquí no se corrigen.
// Las huellas del HTML viven en tests/golden/keypad.golden.js; se regeneran solo a propósito con KEYPAD_GOLDEN_WRITE=1.
import 'fake-indexeddb/auto';
import fs from 'fs';
import React, { useState } from 'react';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { CustomNumPad } from '../src/components/keypad/CustomNumPad.jsx';
import { applyDelta, formatNumber, getIncrementsFor } from '../src/components/keypad/keypadConfig.js';
import { routineMd, exBlock } from './fixtures/builders.js';
import { boot, fp, T0 } from './helpers/activeSessionHarness.js';
import golden from './golden/keypad.golden.js';

const seen = {};
const html = (key) => { seen[key] = fp(document.body.innerHTML); if (!process.env.KEYPAD_GOLDEN_WRITE) expect(seen[key], key).toBe(golden[key]); };
afterAll(() => { if (process.env.KEYPAD_GOLDEN_WRITE) fs.writeFileSync('tests/golden/keypad.golden.js', `export default ${JSON.stringify(seen, null, 1)};\n`); });

const wait = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });

// ── El componente solo, con un anfitrión que guarda lo que escribe ───────────────────────────────────────────────
let log; let set;
const calls = { next: 0, save: 0, close: 0, inc: [] };
async function mount({ initial = {}, field = 'weight', equipment = 'barbell', props = {} } = {}) {
  log = []; set = { type: 'normal', weight: '', reps: '', rpe: '', ...initial }; Object.assign(calls, { next: 0, save: 0, close: 0, inc: [] });
  const Host = () => {
    const [s, setS] = useState(set);
    const [f, setF] = useState(field);
    return React.createElement(CustomNumPad, {
      open: true, set: s, activeField: f, setIndex: 1, exerciseName: 'Press Banca', equipment, exerciseMeta: null, globalOverrides: {},
      onChange: (k, v) => { log.push([k, v]); set = { ...s, [k]: v }; setS(set); }, onSwitchField: setF,
      onNext: () => { calls.next += 1; }, onSave: () => { calls.save += 1; }, onClose: () => { calls.close += 1; }, ...props,
    });
  };
  render(React.createElement(Host));
  await wait(20);
}
const btn = (text) => screen.getAllByRole('button').find((b) => b.textContent === text);
const tap = (...keys) => keys.forEach((k) => fireEvent.click(btn(k)));
const press = (...keys) => keys.map((key) => fireEvent.keyDown(window, { key }));
const bs = () => screen.getByText('⌫');
const backspace = () => { fireEvent.pointerDown(bs()); fireEvent.pointerUp(bs()); };
const label = (name) => screen.getByText(name, { selector: 'div' }).closest('button');
const increments = () => screen.getByText('Ajuste rápido').nextSibling.textContent;

describe('teclado · componente', () => {
  afterEach(() => cleanup());

  it('dígitos y punto: se agregan al final; el punto en vacío es «0.», no se repite y no existe en reps', async () => {
    await mount(); html('peso_vacio');
    tap('1', '0', '0'); expect(set.weight).toBe('100');
    tap('.', '5', '.'); expect(set.weight).toBe('100.5'); html('peso_100_5');
    cleanup(); await mount(); tap('.', '5'); expect(set.weight).toBe('0.5');
    cleanup(); await mount({ field: 'reps' }); expect(btn('.').className).toContain('pointer-events-none'); tap('.'); press('.'); expect(log).toEqual([]); html('reps_vacio');
    cleanup(); await mount({ field: 'rpe' }); tap('8', '.', '5'); expect(set.rpe).toBe('8.5'); html('rpe_8_5');
  });

  it('cada tecla escribe su dígito', async () => {
    for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) { await mount(); tap(d); expect(set.weight).toBe(d); cleanup(); }
  });

  it('BUG: ceros a la izquierda y decimales sin tope', async () => {
    await mount(); tap('0', '5'); expect(set.weight).toBe('05');
    tap('.', '1', '2', '3', '4'); expect(set.weight).toBe('05.1234');
    cleanup(); await mount({ field: 'reps' }); tap('0', '8'); expect(set.reps).toBe('08');
  });

  it.each([
    ['weight', ['9', '9', '9'], ['9'], '999'], ['reps', ['9', '9'], ['1'], '99'], ['rpe', ['1', '0'], ['0'], '10'],
  ])('límite de %s: la tecla que se pasa no escribe nada', async (field, ok, extra, value) => {
    await mount({ field }); tap(...ok); const n = log.length; tap(...extra); press(...extra);
    expect(set[field]).toBe(value); expect(log).toHaveLength(n);
  });

  it('límites con punto: «999.» y «10.» se aceptan, el decimal que pasa no', async () => {
    await mount({ initial: { weight: '999' } }); tap('.'); expect(set.weight).toBe('999.'); tap('5'); expect(set.weight).toBe('999.'); tap('0'); expect(set.weight).toBe('999.0');
    cleanup(); await mount({ field: 'rpe', initial: { rpe: '10' } }); tap('.', '5'); expect(set.rpe).toBe('10.');
  });

  it('borrar quita el último carácter; mantener 600 ms vacía el campo; salirse con el puntero apretado también borra uno', async () => {
    await mount({ initial: { weight: '102.5' } });
    backspace(); expect(set.weight).toBe('102.');
    fireEvent.pointerDown(bs()); fireEvent.pointerLeave(bs()); expect(set.weight).toBe('102');
    fireEvent.pointerLeave(bs()); expect(set.weight).toBe('102'); // pasar por encima sin apretar no hace nada
    fireEvent.pointerDown(bs()); await wait(450); expect(set.weight).toBe('102'); await wait(250); expect(set.weight).toBe('');
    fireEvent.pointerUp(bs()); expect(log.at(-1)).toEqual(['weight', '']); expect(log).toHaveLength(3);
    cleanup(); await mount(); backspace(); expect(log).toEqual([['weight', '']]);
  });

  it('ajuste rápido: chico y grande según campo e implemento; con límites y redondeo', async () => {
    await mount({ initial: { weight: '100' } }); expect(increments()).toBe('−5−2.5+2.5+5');
    tap('+5'); expect(set.weight).toBe('105'); tap('+2.5'); expect(set.weight).toBe('107.5'); tap('−5'); tap('−2.5'); expect(set.weight).toBe('100');
    cleanup(); await mount({ equipment: 'dumbbell' }); expect(increments()).toBe('−2−1+1+2'); tap('−2'); expect(set.weight).toBe('0');
    cleanup(); await mount({ equipment: null, initial: { weight: '998' } }); tap('+5'); expect(set.weight).toBe('999');
    cleanup(); await mount({ field: 'reps' }); expect(increments()).toBe('−2−1+1+2'); tap('+2', '+1'); expect(set.reps).toBe('3'); html('reps_3');
    cleanup(); await mount({ field: 'rpe', initial: { rpe: '9.5' } }); expect(increments()).toBe('−1−0.5+0.5+1'); tap('+1'); expect(set.rpe).toBe('10'); tap('−0.5'); expect(set.rpe).toBe('9.5');
  });

  it('mantener un ajuste 500 ms abre el selector sin aplicar el ajuste; elegir avisa por onChangeIncrement', async () => {
    const onChangeIncrement = vi.fn();
    await mount({ initial: { weight: '100' }, props: { onChangeIncrement } });
    fireEvent.mouseDown(btn('+5')); await wait(550); fireEvent.mouseUp(btn('+5')); fireEvent.click(btn('+5'));
    expect(log).toEqual([]); expect(screen.getByText('Incremento Grande')).toBeTruthy(); html('selector_grande');
    fireEvent.click(btn('±10'));
    expect(onChangeIncrement).toHaveBeenCalledWith('weight', 'barbell', 'large', 10); expect(screen.queryByText('Incremento Grande')).toBeNull();
    fireEvent.mouseDown(btn('−2.5')); await wait(550); expect(screen.getByText('Incremento Chico')).toBeTruthy();
  });

  it('cambiar de campo, SIG, ✓, X y el fondo; el campo inactivo se muestra formateado', async () => {
    await mount({ initial: { weight: '100.50', reps: '5', rpe: '8' }, field: 'reps' });
    expect(label('KG').textContent).toBe('KG100.5'); expect(label('REPS').textContent).toBe('REPS5');
    fireEvent.click(label('KG')); expect(label('KG').textContent).toBe('KG100.50'); html('cambio_a_kg');
    tap('1'); expect(set.weight).toBe('100.501');
    fireEvent.click(btn('SIG→')); tap('✓'); expect(calls).toMatchObject({ next: 1, save: 1, close: 0 });
    fireEvent.click(screen.getByText('SERIE 1').closest('div.px-4').querySelector('button'));
    fireEvent.click(document.body.querySelector('div.fixed.inset-0'));
    expect(calls.close).toBe(2);
  });

  it('cabecera: tipo de serie y «Anterior»; sin serie no hay teclado', async () => {
    await mount({ initial: { type: 'back' }, props: { prevSet: { weight: '95', reps: '3', rpe: '8' } } });
    expect(screen.getByText('· BACK')).toBeTruthy(); expect(screen.getByText('Anterior: 95 × 3 @ 8')).toBeTruthy(); html('cabecera_back');
    cleanup(); await mount({ props: { set: null } }); expect(screen.getByText('Sin datos de la serie')).toBeTruthy(); html('sin_serie');
  });

  it('teclado físico: dígitos, punto, Backspace, Tab / Enter = siguiente, Escape = cerrar; otras teclas pasan de largo', async () => {
    await mount();
    expect(press('1', '2', '.', '5', 'Backspace').every((notPrevented) => notPrevented === false)).toBe(true);
    expect(set.weight).toBe('12.');
    press('Tab', 'Enter', 'Escape'); expect(calls).toMatchObject({ next: 2, save: 0, close: 1 });
    const n = log.length; expect(press('a', ',', 'ArrowLeft')).toEqual([true, true, true]); expect(log).toHaveLength(n);
  });

  it('BUG: el selector de incrementos abierto no detiene el teclado físico', async () => {
    await mount(); fireEvent.mouseDown(btn('+5')); await wait(550); press('7'); expect(set.weight).toBe('7');
  });

  it('keypadConfig: deltas, formato e incrementos configurados', () => {
    expect([applyDelta('', -1), applyDelta('x', 2), applyDelta('1.005', 0.001), applyDelta('99', 2, 'reps'), applyDelta('1.4', 0, 'reps'), applyDelta('7.3', 0, 'rpe'), applyDelta('0', -1, 'rpe')]).toEqual([0, 2, 1.01, 99, 1, 7.5, 0]);
    expect([formatNumber(''), formatNumber(null), formatNumber('abc'), formatNumber('10.0'), formatNumber(2.5), formatNumber('1.256')]).toEqual(['', '', 'abc', '10', '2.5', '1.26']);
    const o = { weight: { barbell: { small: 1.25, large: 10 } }, reps: { small: 5, large: 10 }, rpe: { small: 1, large: 2 } };
    expect(getIncrementsFor('weight', 'barbell', null, o)).toMatchObject({ small: 1.25, large: 10 });
    expect(getIncrementsFor('weight', 'smith', null, o)).toMatchObject({ small: 2.5, large: 5 });
    expect(getIncrementsFor('reps', 'barbell', null, o)).toBe(o.reps); expect(getIncrementsFor('rpe', 'barbell', null, o)).toBe(o.rpe);
    const meta = { customIncrements: { weight: { small: 3, large: 6 }, reps: { small: 4, large: 8 }, rpe: { small: 2, large: 3 } } };
    for (const f of ['weight', 'reps', 'rpe']) expect(getIncrementsFor(f, 'barbell', meta, o)).toBe(meta.customIncrements[f]);
    expect(Object.fromEntries(['barbell', 'smith', 'dumbbell', 'cable', 'machine', 'kettlebell', 'landmine', 'band', 'bodyweight', 'other', 'nuevo'].map((e) => { const i = getIncrementsFor('weight', e); return [e, `${i.small}/${i.large} ${i.options.join(' ')}`]; }))).toEqual({
      barbell: '2.5/5 1.25 2.5 5 10 20', smith: '2.5/5 1.25 2.5 5 10', dumbbell: '1/2 0.5 1 2 2.5 5', cable: '2.5/5 1.25 2.5 5 10', machine: '5/10 2.5 5 10 20',
      kettlebell: '2/4 2 4 8 12', landmine: '2.5/5 1.25 2.5 5 10 20', band: '1/2.5 0.5 1 2.5 5', bodyweight: '1/2.5 0.5 1 2.5 5 10', other: '2.5/5 1.25 2.5 5 10', nuevo: '2.5/5 1.25 2.5 5 10',
    });
  });
});

// ── Montado sobre el hook y el store reales (vista actual) ───────────────────────────────────────────────────────
const PB = 'Press Banca';
const BLOCK = { id: 'b1', name: 'Bloque 3A', type: 'intensification', status: 'active', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: 12, startedAt: '2026-12-01T00:00:00.000Z', params: { backoffPctOfTop: 0.9, repsRange: [3, 6], rpeRange: [7.5, 8.5] } };
const MD = routineMd({ header: 'nombre: TORSO\nfecha: 2026-12-14', exercises: [
  exBlock({ name: PB, bullets: ['equipo: barbell', 'descanso: 120s', 'tag: main_lift'], rows: [['top', '100', '3', '8', '120s'], ['back', '-', '5', '8', '120s']] }),
  exBlock({ name: 'Curl', bullets: ['equipo: dumbbell', 'descanso: 90s'], rows: [['normal', '-', '-', '-', '90s'], ['normal', '-', '-', '-', '90s']] }),
] });
const HISTORY = [{ historyId: 'h-1', name: 'TORSO', completedAt: '2026-12-07T15:00:00.000Z', exercises: [{ id: 'x1', name: 'Curl', equipment: 'dumbbell', sets: [{ type: 'normal', weight: '20', reps: '10', rpe: '8', completed: true }] }] }];

describe('teclado · sobre la sesión', () => {
  let metaMod; let a;
  beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); metaMod = await import('../src/constants/exerciseMetadata.js'); });
  afterAll(() => vi.useRealTimers());
  afterEach(async () => {
    a?.stop(); a = null;
    const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
    cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
  });
  const start = async () => {
    const meta = () => metaMod.saveExerciseMeta(PB, { defaultTag: 'main_lift' });
    vi.setSystemTime(T0); meta();
    const { parseRoutineMarkdown } = await import('../src/utils/routineImport/parser.js');
    const { convertImportedToRoutine } = await import('../src/utils/routineImport/converter.js');
    const r = { ...(await convertImportedToRoutine(parseRoutineMarkdown(MD).routine, {}, {}, 'new', {})), id: 'r', routineId: 'r', isImported: true };
    a = await boot({ routine: r, history: HISTORY, blocks: [BLOCK], dbRoutines: [r], before: meta });
  };
  const sets = (ex) => a.store().exercises[ex].sets.map((s) => `${s.weight ?? ''}×${s.reps ?? ''}@${s.rpe ?? ''}`);
  const shown = () => ['KG', 'REPS', 'RPE'].map((l) => screen.getAllByText(l, { selector: 'div' }).at(-1).closest('button').textContent.slice(l.length)).join(' ');

  it('sugeridos: abrir los escribe en el store, y el dígito se agrega detrás (BUG «908»)', async () => {
    await start();
    expect(sets(1)).toEqual(['×@', '×@']);
    await a.field('Curl', 0, 'weight'); await a.settle(80);
    expect(sets(1)[0]).toBe('20×10@8'); // con solo mirar, la serie ya tiene datos
    await a.type('8'); expect(sets(1)[0]).toBe('208×10@8');
    await a.closeKeypad(); await a.field('Curl', 0, 'reps'); await a.type('2');
    expect(sets(1)[0]).toBe('208×10@8'); // reps 10 + 2 = 102 > 99: la tecla se ignora
  });

  it('siguiente: KG → REPS → RPE → serie siguiente → cierra; BUG: la serie a la que se avanza no recibe sugeridos', async () => {
    await start();
    await a.field('Curl', 0, 'weight'); await a.next(); expect(shown()).toBe('20 10 8');
    await a.next(); await a.next();
    expect(screen.getByText('SERIE 2')).toBeTruthy(); expect(shown()).toBe('— — —'); expect(sets(1)[1]).toBe('×@');
    await a.next(); await a.next(); await a.next(); await a.settle(320);
    expect(screen.queryByText('Ajuste rápido')).toBeNull(); // última serie del ejercicio: cierra, no salta a otro
  });

  it('peso derivado: se ve sin escribirse; la primera tecla se le agrega (BUG «908») y ajustar o borrar parte de él', async () => {
    await start();
    await a.field(PB, 1, 'weight'); await a.settle(80);
    expect(shown()).toBe('90 5 8'); expect(sets(0)[1]).toBe('×5@8');
    await a.type('8'); expect(sets(0)[1]).toBe('908×5@8');
    await a.backspace(3); expect(shown().split(' ')[0]).toBe('—'); // ya editado: el derivado no vuelve
    await a.closeKeypad();
  });

  it('peso derivado: el ajuste rápido suma sobre lo que se ve', async () => {
    await start();
    await a.field(PB, 1, 'weight'); await a.clickRole('+5'); expect(sets(0)[1]).toBe('95×5@8');
  });

  it('BUG: el incremento elegido en el selector no se guarda (la vista no pasa onChangeIncrement)', async () => {
    await start();
    await a.field('Curl', 0, 'weight');
    const plus = () => screen.getByRole('button', { name: '+2' });
    fireEvent.mouseDown(plus()); await a.wait(550); fireEvent.mouseUp(plus());
    fireEvent.click(screen.getByRole('button', { name: '±5' })); await a.settle();
    expect(screen.queryByText('Incremento Grande')).toBeNull(); expect(increments()).toBe('−2−1+1+2');
  });
});
