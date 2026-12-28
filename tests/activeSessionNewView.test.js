// @vitest-environment jsdom
// Vista nueva (zona 1): el plegado, el avance, la serie actual, HECHA y el plan del Coach — y el corte en App por el interruptor.
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, within, render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'LEGS', contextNotes: 'Test día 1 · tres intentos por lift\nSegunda línea', exercises: [
  { id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 300, sets: [st('s1', { type: 'warmup', weight: '60', reps: '5' }), st('s2', { type: 'top', weight: '175', reps: '1', rpe: '7' }), st('s3', { type: 'top', weight: '185', reps: '1', rpe: '8.5' })] },
  { id: 'e2', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('s4', { weight: '10', reps: '6' })] },
  { id: 'e3', name: 'Remo', equipment: 'cable', restSeconds: 90, sets: [st('s5', { weight: '40', reps: '10' })] },
] });
const bootNew = () => boot({ routine: routine(), view: 'new' });
const title = (n) => screen.queryByRole('heading', { name: n });
const hecha = () => screen.queryByRole('button', { name: /^HECHA/ });
const progress = () => Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'));

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup();
});

describe('vista nueva · plegado y avance', () => {
  it('abre solo el ejercicio en curso; los demás son filas compactas con la serie que sigue', async () => {
    const a = await bootNew();
    expect(title('Sentadilla')).toBeTruthy(); expect(title('Dominadas')).toBeNull();
    expect(screen.getByRole('button', { name: /Dominadas/ }).textContent).toContain('10 × 6');
    expect(progress()).toBe(0);
    a.stop();
  }, 60000);

  it('tocar una fila compacta la abre y pliega la anterior; HECHA en el abierto no cambia el en curso', async () => {
    const a = await bootNew();
    await a.click(screen.getByRole('button', { name: /Remo/ }));
    expect(title('Remo')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    await a.clickRole(/^HECHA/);
    expect(progress()).toBe(1); expect(title('Remo')).toBeTruthy(); // el en curso sigue siendo Sentadilla: la elección manual se mantiene
    a.stop();
  }, 60000);

  it('la elección manual se suelta cuando cambia el ejercicio en curso (la vista vuelve a seguirlo)', async () => {
    const a = await bootNew();
    await a.click(screen.getByRole('button', { name: /Remo/ })); expect(title('Remo')).toBeTruthy();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().finishExercise('e1'); }); // Sentadilla deja de estar pendiente: el en curso pasa a Dominadas
    await a.settle();
    expect(title('Dominadas')).toBeTruthy(); expect(title('Remo')).toBeNull();
    a.stop();
  }, 60000);

  it('HECHA marca la serie actual, avanza el avance y, al terminar el ejercicio, pasa solo al siguiente', async () => {
    const a = await bootNew();
    expect(hecha()).toBeTruthy();
    await a.clickRole(/^HECHA/); expect(progress()).toBe(1);
    await a.clickRole(/^HECHA/); await a.clickRole(/^HECHA/); expect(progress()).toBe(3);
    expect(title('Dominadas')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    a.stop();
  }, 60000);

  it('la barra de avance se llena en proporción (hechas / totales) y ✓ de una serie hecha la desmarca', async () => {
    const a = await bootNew();
    const fill = () => screen.getByRole('progressbar').firstChild.style.width;
    expect(fill()).toBe('0%');
    await a.clickRole(/^HECHA/); expect(fill()).toBe('20%'); // 1 de 5 series
    await a.click(screen.getByRole('button', { name: 'Desmarcar' }));
    expect(progress()).toBe(0); expect(fill()).toBe('0%');
    a.stop();
  }, 60000);

  it('la serie actual en grande muestra el peso, × reps y @rpe de la primera pendiente', async () => {
    const a = await bootNew();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().updateSet('e1', 1, 'rpe', '7'); }); // startSession no copia el RPE de una plantilla que no es importada
    await a.clickRole(/^HECHA/); // pasa la de calentamiento (60 × 5)
    const card = title('Sentadilla').closest('section');
    expect(card.textContent).toContain('175'); expect(card.textContent).toContain('× 1'); expect(card.textContent).toContain('@7');
    a.stop();
  }, 60000);

  it('todas hechas: nada abierto y sin HECHA; al agregar un ejercicio, la vista pasa a ese (es el nuevo en curso)', async () => {
    const a = await bootNew();
    for (let k = 0; k < 5; k++) await a.clickRole(/^HECHA/);
    expect(progress()).toBe(5); expect(hecha()).toBeNull(); expect(document.querySelector('h2')).toBeNull();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().addExercise('Press Militar', 'barbell'); });
    await a.settle(); expect(title('Press Militar')).toBeTruthy(); expect(hecha()).toBeTruthy();
    a.stop();
  }, 60000);

  it('plan del Coach: resumen de una línea y, al tocar, el contenido completo', async () => {
    const a = await bootNew();
    const row = screen.getByRole('button', { name: /Plan del Coach/ });
    expect(row.textContent).toContain('Test día 1 · tres intentos por lift'); expect(row.textContent).not.toContain('Segunda línea');
    await a.click(row); expect(screen.getByText(/Segunda línea/)).toBeTruthy();
    a.stop();
  }, 60000);

  it('cada serie de la lista trae su borrar (se mantiene mientras el borrar vive en el teclado de la zona 2)', async () => {
    const a = await bootNew();
    await a.click(screen.getByRole('button', { name: /Remo/ }));
    expect(screen.queryAllByLabelText('Borrar serie').length).toBe(1);
    a.stop();
  }, 60000);
});

describe('vista nueva · cifra grande', () => {
  it('la cifra de la serie actual va siempre en blanco, también cuando es un valor sugerido (placeholder); HECHA lo registra tal cual', async () => {
    const BLOCK = { id: 'b1', name: 'Bloque', type: 'intensification', status: 'active', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: 12, startedAt: '2026-12-01T00:00:00.000Z', params: { backoffPctOfTop: 0.9, repsRange: [3, 6], rpeRange: [7.5, 8.5] } };
    const HISTORY = [{ historyId: 'h-1', name: 'TORSO', completedAt: '2026-12-07T15:00:00.000Z', exercises: [{ id: 'x1', name: 'Press Banca', equipment: 'barbell', tag: 'main_lift', sets: [{ type: 'top', weight: '95', reps: '3', rpe: '8', completed: true }] }] }];
    const r = { id: null, name: 'TORSO', exercises: [{ id: 'e1', name: 'Press Banca', equipment: 'barbell', restSeconds: 120, sets: [st('s1', { type: 'top', weight: '100', reps: '3', completed: true }), st('s2', { type: 'back' })] }] };
    const a = await boot({ routine: r, history: HISTORY, blocks: [BLOCK], view: 'new', before: async () => { const m = await import('../src/constants/exerciseMetadata.js'); m.saveExerciseMeta('Press Banca', { defaultTag: 'main_lift' }); } });
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().toggleSetCompleted('e1', 0); }); // startSession limpia `completed`: se marca el top como hecho
    await a.settle();
    const big = title('Press Banca').closest('section').querySelector('[data-testid="big-number"]');
    expect(big.textContent).not.toBe('—'); // el sugerido (derivado del top) se ve en grande
    expect(big.className).toContain('text-ic-text'); expect(big.className).not.toContain('text-ic-muted');
    const shown = big.textContent.replace(',', '.');
    await a.clickRole(/^HECHA/);
    expect(String(useSessionStore.getState().session.exercises[0].sets[1].weight)).toBe(shown); // lo que se veía es lo que se registró
    a.stop();
  }, 60000);
});

const ordenar = async (a) => { await a.click(screen.getByRole('button', { name: 'Opciones de la sesión' })); await a.click(screen.getByText('Ordenar ejercicios')); };

describe('vista nueva · Z1-B', () => {
  const emptyRoutine = () => ({ id: null, name: 'LEGS', exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 300, notes: 'Controla la bajada', sets: [st('s1', { type: 'top' }), st('s2', { type: 'top', weight: '100', reps: '3' })] },
    { id: 'e2', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('s3', { weight: '10', reps: '6' })] },
  ] });
  const store = async () => (await import('../src/stores/sessionStore.js')).useSessionStore;

  it('serie actual vacía: cifra en raya tenue y HECHA deshabilitado; no llama a completeSet (nada cambia, sin descanso)', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    const hechaBtn = screen.getByRole('button', { name: /^HECHA/ });
    expect(hechaBtn.disabled).toBe(true); expect(hechaBtn.className).not.toContain('bg-volt');
    expect(screen.getByRole('heading', { name: 'Sentadilla' }).closest('section').querySelector('[data-testid="big-number"]').className).toContain('text-ic-faint');
    await a.click(hechaBtn);
    expect((await store()).getState().session.exercises[0].sets[0].completed).toBe(false);
    expect(a.events).toEqual([]);
    a.stop();
  }, 60000);

  it('con reps (sin peso) o con un valor sugerido, HECHA se habilita', async () => {
    const r = emptyRoutine(); r.exercises[0].sets[0].reps = '5';
    const a = await boot({ routine: r, view: 'new' });
    expect(screen.getByRole('button', { name: /^HECHA/ }).disabled).toBe(false);
    a.stop();
  }, 60000);

  it('la línea gris «Barra · 5:00» (sin tipo no se escribe) y su hoja: descanso (stepper), tipo y medición se guardan por el hook', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    await a.click(screen.getByRole('button', { name: /^Barra · 5:00$/ }));
    await a.click(screen.getByRole('button', { name: 'Menos 30 segundos' }));
    expect((await store()).getState().session.exercises[0].restSeconds).toBe(270);
    expect(screen.getByRole('button', { name: 'Descanso 4:30' })).toBeTruthy();
    await a.click(screen.getByRole('button', { name: 'Principal' }));
    const m = await import('../src/constants/exerciseMetadata.js');
    expect(m.getExerciseMeta('Sentadilla').defaultTag).toBe('main_lift');
    await a.click(screen.getByRole('button', { name: 'Tiempo' }));
    expect(m.getMeasurement('Sentadilla')).toBe('time');
    a.stop();
  }, 60000);

  it('chip Coach: despliega la nota del Coach; sin plan por serie no hay chip Objetivo', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    expect(screen.queryByRole('button', { name: 'Objetivo por serie' })).toBeNull();
    await a.click(screen.getByRole('button', { name: 'Texto del Coach' }));
    expect(screen.getByText('Controla la bajada')).toBeTruthy();
    a.stop();
  }, 60000);

  it('⋯: Nota del ejercicio, Reemplazar (abre el selector), Borrar con deshacer', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    await a.click(screen.getByRole('button', { name: 'Más opciones' }));
    ['Nota del ejercicio', 'Reemplazar ejercicio', 'Implemento, descanso y tipo', 'Borrar ejercicio'].forEach((t) => expect(screen.getByText(t)).toBeTruthy());
    await a.click(screen.getByText('Nota del ejercicio'));
    fireEvent.change(document.querySelector('textarea'), { target: { value: 'Muñeca molesta' } }); await a.settle();
    await a.clickText('Guardar');
    expect((await store()).getState().session.exercises[0].exerciseNotes).toBe('Muñeca molesta');
    await a.click(screen.getByRole('button', { name: 'Más opciones' })); await a.click(screen.getByText('Reemplazar ejercicio'));
    expect(screen.getAllByText(/Buscar|Cancelar|Crear/i).length).toBeGreaterThan(0); // el selector compartido se abrió
    a.stop();
  }, 60000);

  it('⋯ → Borrar ejercicio lo quita con aviso y Deshacer lo devuelve (misma acción que la vista actual)', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    await a.click(screen.getByRole('button', { name: 'Más opciones' })); await a.click(screen.getByText('Borrar ejercicio'));
    expect((await store()).getState().session.exercises.map((e) => e.id)).toEqual(['e2']);
    expect(a.toasts.at(-1)[0]).toMatch(/^Ejercicio borrado · Sentadilla/);
    await a.undo();
    expect((await store()).getState().session.exercises.map((e) => e.id)).toEqual(['e1', 'e2']);
    a.stop();
  }, 60000);

  it('una hoja ya no avisa a la burbuja del descanso (con el diseño nuevo no hay burbuja: el descanso es la fila, la hoja y el ícono de la barra)', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    const seen = []; const on = (e) => seen.push(e.type); ['iron-cmdr:keypad-opened', 'iron-cmdr:keypad-closed'].forEach((t) => window.addEventListener(t, on));
    await a.click(screen.getByRole('button', { name: 'Opciones de la sesión' })); expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' }); await a.settle();
    expect(seen).toEqual([]);
    ['iron-cmdr:keypad-opened', 'iron-cmdr:keypad-closed'].forEach((t) => window.removeEventListener(t, on));
    a.stop();
  }, 60000);

  it('Ordenar: sube y baja ejercicios con moveExercise; los extremos no se mueven', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    await ordenar(a);
    expect(screen.getByRole('button', { name: 'Subir Sentadilla' }).disabled).toBe(true);
    await a.click(screen.getByRole('button', { name: 'Bajar Sentadilla' }));
    expect((await store()).getState().session.exercises.map((e) => e.id)).toEqual(['e2', 'e1']);
    expect(screen.getByRole('button', { name: 'Bajar Sentadilla' }).disabled).toBe(true);
    a.stop();
  }, 60000);
});

describe('vista nueva · stepper del descanso', () => {
  const r = (rest) => ({ id: null, name: 'LEGS', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: rest, sets: [st('s1', { weight: '100', reps: '3' })] }] });
  const rest = async () => (await import('../src/stores/sessionStore.js')).useSessionStore.getState().session.exercises[0].restSeconds;
  const open = async (a) => a.click(screen.getByRole('button', { name: /^Barra · / }));
  const digits = async (a, t) => { for (const d of t) await a.click(screen.getByRole('button', { name: d })); };

  it('−30 y +30 de a 30 s; el tiempo se muestra en m:ss', async () => {
    const a = await boot({ routine: r(90), view: 'new' }); await open(a);
    expect(screen.getByRole('button', { name: 'Descanso 1:30' })).toBeTruthy();
    await a.click(screen.getByRole('button', { name: 'Más 30 segundos' })); expect(await rest()).toBe(120);
    await a.click(screen.getByRole('button', { name: 'Menos 30 segundos' })); await a.click(screen.getByRole('button', { name: 'Menos 30 segundos' })); expect(await rest()).toBe(60);
    a.stop();
  }, 60000);

  it('piso de 0:15: −30 desde 0:45 deja 0:15 y ahí −30 queda deshabilitado', async () => {
    const a = await boot({ routine: r(45), view: 'new' }); await open(a);
    await a.click(screen.getByRole('button', { name: 'Menos 30 segundos' })); expect(await rest()).toBe(15);
    expect(screen.getByRole('button', { name: 'Menos 30 segundos' }).disabled).toBe(true);
    a.stop();
  }, 60000);

  it('techo de 10:00: +30 desde 9:45 deja 10:00 y ahí +30 queda deshabilitado', async () => {
    const a = await boot({ routine: r(585), view: 'new' }); await open(a);
    await a.click(screen.getByRole('button', { name: 'Más 30 segundos' })); expect(await rest()).toBe(600);
    expect(screen.getByRole('button', { name: 'Más 30 segundos' }).disabled).toBe(true);
    a.stop();
  }, 60000);

  it('tocar el número abre el teclado de segundos: el valor escrito a mano se guarda (y se ajusta al piso y al techo)', async () => {
    const a = await boot({ routine: r(90), view: 'new' }); await open(a);
    const typeRest = async (t) => {
      await a.click(screen.getByRole('button', { name: /^Descanso \d+:\d\d$/ }));
      const bs = screen.getByText('⌫'); fireEvent.pointerDown(bs); await a.wait(700); fireEvent.pointerUp(bs); await a.settle(); // pulsación larga: vacía lo que trae (90)
      await digits(a, t); await a.click(screen.getByRole('button', { name: '✓' }));
    };
    await typeRest('75'); expect(await rest()).toBe(75);
    expect(screen.getByRole('button', { name: 'Descanso 1:15' })).toBeTruthy();
    await typeRest('5'); expect(await rest()).toBe(15); // por debajo del piso
    await typeRest('900'); expect(await rest()).toBe(600); // por encima del techo
    a.stop();
  }, 90000);
});

describe('vista nueva · Z1-C: superset como tarjeta única', () => {
  const sets = (w, rp) => [st(`${w}a`, { weight: w, reps: rp }), st(`${w}b`, { weight: w, reps: rp }), st(`${w}c`, { weight: w, reps: rp })];
  const grupo = () => ({ id: null, name: 'ACCESORIOS', exercises: [
    { id: 'e1', name: 'Extensión Katana', equipment: 'cable', restSeconds: 60, supersetId: 'g1', sets: sets('18.25', '10') },
    { id: 'e2', name: 'Curl Bayesiano', equipment: 'dumbbell', restSeconds: 60, supersetId: 'g1', sets: sets('21.75', '10') },
    { id: 'e3', name: 'Laterales polea', equipment: 'cable', restSeconds: 90, supersetId: 'g1', sets: sets('7.5', '15') },
    { id: 'e4', name: 'Press Militar', equipment: 'barbell', restSeconds: 120, sets: [st('p1', { weight: '60', reps: '8' })] },
  ] });
  const store = async () => (await import('../src/stores/sessionStore.js')).useSessionStore;
  const hechaName = () => screen.getByRole('button', { name: /^HECHA/ }).textContent;
  const ronda = () => document.querySelector('section span.tracking-normal').textContent;

  it('una sola tarjeta «TRÍO · ronda 1 de 3» con el ejercicio que toca, HECHA · SIGUE B, una fila por ejercicio y el descanso del último', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    expect(document.querySelectorAll('section').length).toBe(1 + 0); // la tarjeta del grupo (Press Militar va en fila plegada)
    expect(screen.getByRole('heading', { name: 'Extensión Katana' })).toBeTruthy();
    expect(screen.getByText('TRÍO', { exact: false })).toBeTruthy(); expect(ronda()).toBe('· ronda 1 de 3');
    expect(hechaName()).toBe('HECHA · SIGUE B');
    ['Extensión Katana', 'Curl Bayesiano', 'Laterales polea'].forEach((n) => expect(screen.getAllByText(n).length).toBeGreaterThan(0));
    expect(screen.getByText('Descanso al terminar C · 1:30')).toBeTruthy();
    a.stop();
  }, 60000);

  it('HECHA recorre A→B→C→A: el descanso solo sale tras C y la ronda avanza', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    await a.clickRole(/^HECHA/); expect(screen.getByRole('heading', { name: 'Curl Bayesiano' })).toBeTruthy(); expect(hechaName()).toBe('HECHA · SIGUE C'); expect(a.events.length).toBe(0);
    await a.clickRole(/^HECHA/); expect(screen.getByRole('heading', { name: 'Laterales polea' })).toBeTruthy(); expect(hechaName()).toBe('HECHA · SIGUE A'); expect(a.events.length).toBe(0);
    await a.clickRole(/^HECHA/); expect(a.events.length).toBe(1); expect(a.events[0].exerciseName).toBe('Laterales polea');
    expect(screen.getByRole('heading', { name: 'Extensión Katana' })).toBeTruthy(); expect(ronda()).toBe('· ronda 2 de 3');
    a.stop();
  }, 60000);

  it('la última serie del grupo dice solo HECHA; al terminar todo no queda HECHA y el grupo queda en la última ronda', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    for (let k = 0; k < 8; k++) await a.clickRole(/^HECHA/);
    expect(hechaName()).toBe('HECHA'); await a.clickRole(/^HECHA/);
    expect(screen.queryByText('Descanso al terminar C · 1:30')).toBeNull(); // el grupo ya no es el en curso: la vista pasó a Press Militar
    expect(screen.getByRole('heading', { name: 'Press Militar' })).toBeTruthy();
    a.stop();
  }, 90000);

  it('✓ de una serie hecha la desmarca; tocar una serie abre el teclado', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    await a.clickRole(/^HECHA/);
    await a.click(screen.getByRole('button', { name: 'Desmarcar' }));
    expect((await store()).getState().session.exercises[0].sets[0].completed).toBe(false);
    expect(ronda()).toBe('· ronda 1 de 3');
    await a.click(screen.getByRole('button', { name: 'Editar Curl Bayesiano serie 2' }));
    expect(document.querySelector('[data-testid="keypad"], .fixed.bottom-0')).toBeTruthy();
    a.stop();
  }, 60000);

  it('tocar la fila de un miembro abre su HOJA (nombre, series en lista, + Serie); la tarjeta del grupo no cambia', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    await a.click(screen.getByRole('button', { name: 'Series de Curl Bayesiano' }));
    const hoja = screen.getByRole('dialog', { name: 'Series de Curl Bayesiano' });
    expect(within(hoja).getByText('Curl Bayesiano')).toBeTruthy();
    expect(within(hoja).getAllByLabelText('Borrar serie').length).toBe(3); expect(within(hoja).getAllByLabelText(/^Editar serie/).length).toBe(3);
    expect(within(hoja).getAllByLabelText('Nota de la serie').length).toBe(3); expect(within(hoja).getByRole('button', { name: '+ Serie' })).toBeTruthy();
    // la tarjeta sigue igual debajo: encabezado, HECHA · SIGUE B y el descanso
    expect(ronda()).toBe('· ronda 1 de 3'); expect(hechaName()).toBe('HECHA · SIGUE B'); expect(screen.getByText('Descanso al terminar C · 1:30')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' }); await a.settle();
    expect(screen.queryByRole('dialog', { name: 'Series de Curl Bayesiano' })).toBeNull();
    a.stop();
  }, 60000);

  it('en la hoja: borrar serie (con Deshacer) y + Serie usan las acciones del hook', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    await a.click(screen.getByRole('button', { name: 'Series de Curl Bayesiano' }));
    const hoja = () => screen.getByRole('dialog', { name: 'Series de Curl Bayesiano' });
    await a.click(within(hoja()).getAllByLabelText('Borrar serie')[2]);
    expect((await store()).getState().session.exercises[1].sets.length).toBe(2); expect(a.toasts.at(-1)[0]).toBe('Serie borrada');
    await a.undo(); expect((await store()).getState().session.exercises[1].sets.length).toBe(3);
    await a.click(within(hoja()).getByRole('button', { name: '+ Serie' }));
    expect((await store()).getState().session.exercises[1].sets.length).toBe(4);
    expect(within(hoja()).getAllByLabelText('Borrar serie').length).toBe(4); // la hoja sigue al dato en vivo
    a.stop();
  }, 60000);

  it('ya no existe «abrir suelto»: el nombre del ejercicio de la tarjeta no es un botón y los demás miembros no pasan a filas compactas', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    expect(screen.queryByRole('button', { name: 'Extensión Katana' })).toBeNull();
    await a.click(screen.getByRole('heading', { name: 'Extensión Katana' }));
    expect(screen.getByText('Descanso al terminar C · 1:30')).toBeTruthy(); expect(hechaName()).toBe('HECHA · SIGUE B');
    expect(screen.queryAllByLabelText('Borrar serie').length).toBe(0); // fuera de la hoja no hay borrar serie en el grupo
    a.stop();
  }, 60000);

  it('abierto otro ejercicio, el grupo cerrado va en UNA tarjeta «TRÍO» con sus miembros como filas (ver tests/supersetPlegado.test.js)', async () => {
    const a = await boot({ routine: grupo(), view: 'new' });
    await a.click(screen.getByRole('button', { name: /Press Militar/ }));
    expect(screen.getByTestId('superset-folded').textContent).toContain('TRÍO');
    ['Extensión Katana', 'Curl Bayesiano', 'Laterales polea'].forEach((n) => expect(screen.getByRole('button', { name: new RegExp(n) })).toBeTruthy());
    a.stop();
  }, 60000);

  it('con un ejercicio por tiempo en el grupo también es UNA tarjeta de grupo (ver tests/timedSetGroupNew.test.js)', async () => {
    const a = await boot({ routine: grupo(), view: 'new', before: async () => { const m = await import('../src/constants/exerciseMetadata.js'); m.setMeasurement('Laterales polea', 'time'); } });
    expect(screen.getByText('Descanso al terminar C · 1:30')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Extensión Katana' })).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('vista nueva · Z1-D: «Unir el siguiente» y cabecera', () => {
  const mk = (extra) => ({ id: null, name: 'ACC', exercises: [
    { id: 'e1', name: 'Extensión Katana', equipment: 'cable', restSeconds: 60, supersetId: 'g1', sets: [st('a1', { weight: '18.25', reps: '10' })] },
    { id: 'e2', name: 'Curl Bayesiano', equipment: 'dumbbell', restSeconds: 60, supersetId: 'g1', sets: [st('b1', { weight: '21.75', reps: '10' })] },
    ...extra,
  ] });
  const free = { id: 'e3', name: 'Curl Martillo', equipment: 'dumbbell', restSeconds: 90, sets: [st('c1', { weight: '12', reps: '10' })] };
  const store = async () => (await import('../src/stores/sessionStore.js')).useSessionStore;
  const menu = async (a) => a.click(screen.getByRole('button', { name: 'Más opciones' }));

  it('el ⋯ del grupo ofrece «Unir el siguiente» si hay un ejercicio libre justo debajo; lo suma (dueto → trío) con toggleSuperset', async () => {
    const a = await boot({ routine: mk([free]), view: 'new' });
    expect(screen.getByText('DUETO', { exact: false })).toBeTruthy();
    await menu(a); await a.click(screen.getByText('Unir el siguiente'));
    expect((await store()).getState().session.exercises.map((e) => e.supersetId)).toEqual(['g1', 'g1', 'g1']);
    expect(screen.getByText('TRÍO', { exact: false })).toBeTruthy();
    expect(screen.getByText('Descanso al terminar C · 1:30')).toBeTruthy();
    a.stop();
  }, 60000);

  it('sin ejercicio debajo, o con uno que ya está en otro grupo, no aparece', async () => {
    let a = await boot({ routine: mk([]), view: 'new' });
    await menu(a); expect(screen.queryByText('Unir el siguiente')).toBeNull(); a.stop();
    const otro = [{ ...free, supersetId: 'g2' }, { id: 'e4', name: 'Remo', equipment: 'cable', restSeconds: 60, supersetId: 'g2', sets: [st('d1', { weight: '30', reps: '10' })] }];
    a = await boot({ routine: mk(otro), view: 'new' });
    await menu(a); expect(screen.queryByText('Unir el siguiente')).toBeNull(); a.stop();
  }, 90000);

  it('la tarjeta suelta (un ejercicio) no lo ofrece: ahí está la cadena de siempre', async () => {
    const r = mk([free]); r.exercises[0].supersetId = null; r.exercises[1].supersetId = null;
    const a = await boot({ routine: r, view: 'new' });
    await menu(a); expect(screen.queryByText('Unir el siguiente')).toBeNull();
    a.stop();
  }, 60000);

  it('cabecera: ⋯ de la sesión → Ordenar ejercicios y Ajustes (Ajustes llama a onOpenSettings; sin la prop no hay fila)', async () => {
    let called = 0;
    let a = await boot({ routine: routine(), view: 'new', props: { onOpenSettings: () => { called += 1; } } });
    expect(screen.queryByRole('button', { name: 'Configuración' })).toBeNull(); // el engranaje ya no está
    await a.click(screen.getByRole('button', { name: 'Opciones de la sesión' }));
    expect(screen.getByText('Ordenar ejercicios')).toBeTruthy(); await a.click(screen.getByText('Ajustes')); expect(called).toBe(1); a.stop();
    a = await boot({ routine: routine(), view: 'new' });
    await a.click(screen.getByRole('button', { name: 'Opciones de la sesión' }));
    expect(screen.getByText('Ordenar ejercicios')).toBeTruthy(); expect(screen.queryByText('Ajustes')).toBeNull(); a.stop();
  }, 60000);

  it('cabecera: solo el nombre del bloque activo («Bloque 3A», sin conteo); sin bloque no se muestra nada (ni «Modo libre»)', async () => {
    const BLOCK = { id: 'b1', name: 'Bloque 3A', type: 'intensification', status: 'active', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: 12, startedAt: '2026-12-01T00:00:00.000Z', params: { backoffPctOfTop: 0.9, repsRange: [3, 6], rpeRange: [7.5, 8.5] } };
    let a = await boot({ routine: routine(), view: 'new', blocks: [BLOCK] });
    await a.quiet(); expect(screen.getByTestId('session-block').textContent).toBe('Bloque 3A'); a.stop();
    a = await boot({ routine: routine(), view: 'new' });
    await a.quiet(); expect(screen.queryByTestId('session-block')).toBeNull();
    expect(screen.queryByText(/Modo libre|crear bloque/)).toBeNull(); a.stop();
  }, 90000);

  it('la línea gris no escribe «Sin tipo» (ni suelta ni en el superset); con tipo, lo muestra', async () => {
    const m = await import('../src/constants/exerciseMetadata.js');
    let a = await boot({ routine: mk([free]), view: 'new' });
    expect(screen.getByRole('button', { name: 'Polea' })).toBeTruthy(); // tarjeta de superset: «Polea», sin «· Sin tipo»
    expect(document.body.textContent).not.toContain('Sin tipo'); a.stop();
    a = await boot({ routine: mk([free]), view: 'new', before: () => m.saveExerciseMeta('Extensión Katana', { defaultTag: 'accessory' }) });
    expect(screen.getByRole('button', { name: 'Polea · Accesorio' })).toBeTruthy(); a.stop();
  }, 90000);
});

describe('vista nueva · Z1-C: dibujo de la carga', () => {
  const KG = { 25: 6, 20: 8, 15: 4, 10: 4, 5: 4, 2.5: 4, 2: 2, 1.5: 2, 1.25: 4, 1: 2, 0.5: 2, 0.25: 2 };
  const r = (equipment, weight) => ({ id: null, name: 'X', exercises: [{ id: 'e1', name: 'Ejercicio', equipment, restSeconds: 90, sets: [st('s1', { weight, reps: '5' })] }] });
  const plates = () => [...document.querySelectorAll('[data-plate]')].map((n) => Number(n.getAttribute('data-plate')));

  it('barra: los discos por lado salen de plateMath y el inventario de Equipo (175 con barra de 20)', async () => {
    const a = await boot({ routine: r('barbell', '175'), view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(plates()).toEqual([25, 25, 25, 2.5]);
    a.stop();
  }, 60000);

  it('barra: si el peso no se puede armar con el inventario, sin dibujo; por debajo de la barra, tampoco', async () => {
    let a = await boot({ routine: r('barbell', '101'), view: 'new', props: { inventory: { kg: { 25: 6, 20: 8 }, lb: {} }, barWeight: 20 } });
    expect(document.querySelector('[data-testid="load-barbell"]')).toBeNull(); a.stop();
    a = await boot({ routine: r('barbell', '100'), view: 'new', props: { inventory: { kg: { 25: 2 }, lb: {} }, barWeight: 20 } }); // el inventario de Equipo manda: sin los discos de 15, 100 no se arma
    expect(document.querySelector('[data-testid="load-barbell"]')).toBeNull(); a.stop();
    a = await boot({ routine: r('barbell', '15'), view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(document.querySelector('[data-testid="load-barbell"]')).toBeNull(); a.stop();
  }, 90000);

  it('mancuerna → mancuerna; máquina o polea → pila de placas; peso corporal → sin dibujo', async () => {
    let a = await boot({ routine: r('dumbbell', '20'), view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(document.querySelector('[data-testid="load-dumbbell"]')).toBeTruthy(); a.stop();
    a = await boot({ routine: r('cable', '30'), view: 'new' }); expect(document.querySelector('[data-testid="load-stack"]')).toBeTruthy(); a.stop();
    a = await boot({ routine: r('machine', '30'), view: 'new' }); expect(document.querySelector('[data-testid="load-stack"]')).toBeTruthy(); a.stop();
    a = await boot({ routine: r('bodyweight', '10'), view: 'new' });
    ['load-barbell', 'load-dumbbell', 'load-stack'].forEach((id) => expect(document.querySelector(`[data-testid="${id}"]`)).toBeNull()); a.stop();
  }, 120000);

  it('el dibujo sigue al peso que se ve (incluido el sugerido): 100 = 25 + 15 por lado', async () => {
    const a = await boot({ routine: r('barbell', '100'), view: 'new', props: { inventory: { kg: KG, lb: {} }, barWeight: 20 } });
    expect(plates()).toEqual([25, 15]);
    a.stop();
  }, 60000);
});

describe('vista nueva · Z1-E: cabecera fija, ⋯ de la sesión y FINALIZAR SESIÓN', () => {
  const r = () => ({ id: null, name: 'LEGS', exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 300, sets: [st('s1', { weight: '100', reps: '3' }), st('s2', { weight: '100', reps: '3' })] },
    { id: 'e2', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('s3', { weight: '10', reps: '6' })] },
  ] });
  const final = () => screen.queryByRole('button', { name: 'FINALIZAR SESIÓN' });

  it('la cabecera va pegada arriba (sticky) con el reloj, ⋯, Finalizar y la barra de avance, y ocupa su lugar: no tapa la primera tarjeta', async () => {
    const a = await boot({ routine: r(), view: 'new' });
    const header = document.querySelector('header');
    expect(header.className).toMatch(/\bsticky\b/); expect(header.className).toContain('top-0'); expect(header.className).toContain('bg-ic-bg');
    ['session-clock'].forEach((id) => expect(within(header).getByTestId(id)).toBeTruthy());
    expect(within(header).getByRole('button', { name: 'Opciones de la sesión' })).toBeTruthy(); expect(within(header).getByRole('button', { name: 'Finalizar' })).toBeTruthy(); expect(within(header).getByRole('progressbar')).toBeTruthy();
    expect(header.className).not.toMatch(/\b(fixed|absolute)\b/); // en el flujo: la primera tarjeta queda debajo, no detrás
    a.stop();
  }, 60000);

  it('abajo solo «+ Ejercicio»: ya no hay botón Ordenar suelto', async () => {
    const a = await boot({ routine: r(), view: 'new' });
    expect(screen.getByRole('button', { name: '+ Ejercicio' })).toBeTruthy(); expect(screen.queryByRole('button', { name: 'Ordenar' })).toBeNull();
    a.stop();
  }, 60000);

  it('FINALIZAR SESIÓN aparece al llegar al 100 % (no antes) y abre el mismo cierre que Finalizar de arriba', async () => {
    const a = await boot({ routine: r(), view: 'new' });
    expect(final()).toBeNull();
    await a.clickRole(/^HECHA/); await a.clickRole(/^HECHA/); expect(progress()).toBe(2); expect(final()).toBeNull(); // 2 de 3
    await a.clickRole(/^HECHA/); expect(progress()).toBe(3);
    expect(final()).toBeTruthy(); expect(final().className).toContain('bg-volt');
    await a.click(final()); expect(screen.getByRole('dialog', { name: 'Antes de guardar' })).toBeTruthy(); // el mismo cierre
    await a.clickRole('Descartar'); await a.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Descartar' })); expect(a.calls.at(-1)).toEqual(['discard']);
    a.stop();
  }, 60000);

  it('si se deshace una serie, el 100 % se va y el botón también', async () => {
    const a = await boot({ routine: r(), view: 'new' });
    for (let k = 0; k < 3; k++) await a.clickRole(/^HECHA/);
    expect(final()).toBeTruthy();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().toggleSetCompleted('e2', 0, { autoClose: true }); }); await a.settle(); // se deshace la última serie (como su ✓: reabre)
    expect(progress()).toBe(2); expect(final()).toBeNull();
    a.stop();
  }, 60000);
});

describe('corte en App por el interruptor', () => {
  it('apagado monta la vista actual; encendido, la nueva (misma sesión)', async () => {
    const { db } = await import('../src/db/database.js');
    const { setSetting } = await import('../src/db/repository.js');
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    const { useDesignStore } = await import('../src/stores/designStore.js');
    const { default: App } = await import('../src/App.jsx');
    const mount = async (flag) => {
      cleanup(); await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
      await setSetting('newDesign', flag);
      await setSetting('activeTab', 'routines');
      useDesignStore.setState({ newDesign: false });
      useSessionStore.setState({ session: null, lastDeleted: null });
      useSessionStore.getState().startSession(routine());
      await useSessionStore.getState().persistNow?.();
      render(React.createElement(App));
      await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
    };
    await mount(false);
    await waitFor(() => expect(screen.queryByText('Finalizar sesión')).toBeTruthy());
    expect(screen.queryByRole('progressbar')).toBeNull();
    await mount(true);
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeTruthy(), { timeout: 5000 });
    expect(screen.queryByText('Finalizar sesión')).toBeNull();
  }, 60000);

  it('encendido con sesión activa: de borde a borde (sin la cabecera vieja ni márgenes del main); la barra inferior queda; apagado, todo igual', async () => {
    const { db } = await import('../src/db/database.js');
    const { setSetting } = await import('../src/db/repository.js');
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    const { useDesignStore } = await import('../src/stores/designStore.js');
    const { default: App } = await import('../src/App.jsx');
    const mount = async (flag, tab = 'routines') => {
      cleanup(); await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
      await setSetting('newDesign', flag); await setSetting('activeTab', tab);
      useDesignStore.setState({ newDesign: false }); useSessionStore.setState({ session: null, lastDeleted: null });
      useSessionStore.getState().startSession(routine());
      render(React.createElement(App));
      await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
    };
    const header = () => document.querySelector('header.bg-slate-900'); // la cabecera VIEJA de la app (la de la sesión nueva es header.bg-ic-bg)
    const main = () => document.querySelector('main');
    await mount(true);
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeTruthy(), { timeout: 5000 });
    expect(header()).toBeNull(); expect(screen.queryByText('Iron Cmdr')).toBeNull();
    expect(main().className).not.toMatch(/\bp-4\b|max-w-/); expect(main().className).toContain('bg-ic-bg');
    expect(main().parentElement.className).toContain('h-[100dvh]'); expect(main().className).toContain('min-h-0'); // <main> es el que se desplaza: la cabecera sticky se queda pegada
    expect(screen.getByRole('button', { name: /Ahora/ })).toBeTruthy(); // barra inferior
    expect([...document.querySelectorAll('[data-plate]')].map((n) => Number(n.getAttribute('data-plate')))).toEqual([20]); // App pasa el inventario y la barra: 60 = 20 + 2×20
    fireEvent.click(screen.getByRole('button', { name: 'Opciones de la sesión' })); fireEvent.click(await screen.findByText('Ajustes')); await screen.findByText('Configuración', { selector: 'h2' }); // ⋯ de la cabecera nueva → Ajustes
    cleanup(); await mount(true);
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeTruthy(), { timeout: 5000 });
    await mount(true, 'history'); // con el diseño nuevo se entra directo a la sesión, aunque la app se haya cerrado en otra pestaña
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeTruthy(), { timeout: 5000 });
    fireEvent.click(screen.getByRole('button', { name: 'Historial' })); // al salir, ninguna pestaña del diseño nuevo trae el encabezado viejo
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Historial' })).toBeTruthy());
    expect(header()).toBeNull();
    await mount(false);
    await waitFor(() => expect(screen.queryByText('Finalizar sesión')).toBeTruthy());
    expect(header()).toBeTruthy(); expect(main().className).toMatch(/max-w-md/); expect(main().className).toMatch(/\bp-4\b/); expect(main().className).not.toContain('bg-ic-bg'); expect(main().parentElement.className).toContain('min-h-screen'); expect(main().parentElement.className).not.toContain('h-[100dvh]');
  }, 90000);
});
