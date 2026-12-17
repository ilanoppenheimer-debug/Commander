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
    const big = title('Press Banca').closest('section').querySelector('button span.block');
    expect(big.textContent).not.toBe('—'); // el sugerido (derivado del top) se ve en grande
    expect(big.className).toContain('text-ic-text'); expect(big.className).not.toContain('text-ic-muted');
    const shown = big.textContent.replace(',', '.');
    await a.clickRole(/^HECHA/);
    expect(String(useSessionStore.getState().session.exercises[0].sets[1].weight)).toBe(shown); // lo que se veía es lo que se registró
    a.stop();
  }, 60000);
});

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
    expect(screen.getByRole('heading', { name: 'Sentadilla' }).closest('section').querySelector('button span.block').className).toContain('text-ic-faint');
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

  it('la línea gris «Barra · 5:00 · Sin tipo» y su hoja: descanso, tipo y medición se guardan por el hook', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    await a.click(screen.getByRole('button', { name: /^Barra · 5:00 · Sin tipo/ }));
    await a.click(screen.getByRole('radio', { name: '2:00' }));
    expect((await store()).getState().session.exercises[0].restSeconds).toBe(120);
    expect(screen.getByRole('radio', { name: '2:00' }).getAttribute('aria-checked')).toBe('true');
    await a.click(screen.getByText('Tipo')); await a.clickLast('Principal');
    const m = await import('../src/constants/exerciseMetadata.js');
    expect(m.getExerciseMeta('Sentadilla').defaultTag).toBe('main_lift');
    await a.click(screen.getByText('Medición')); await a.clickLast('Tiempo');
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

  it('con una hoja abierta se avisa a la burbuja del descanso para que no tape la hoja (y al cerrar, se libera)', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    const seen = []; const on = (e) => seen.push(e.type); ['iron-cmdr:keypad-opened', 'iron-cmdr:keypad-closed'].forEach((t) => window.addEventListener(t, on));
    await a.click(screen.getByRole('button', { name: 'Ordenar' })); expect(seen).toEqual(['iron-cmdr:keypad-opened']);
    fireEvent.keyDown(document, { key: 'Escape' }); await a.settle();
    expect(seen).toEqual(['iron-cmdr:keypad-opened', 'iron-cmdr:keypad-closed']);
    ['iron-cmdr:keypad-opened', 'iron-cmdr:keypad-closed'].forEach((t) => window.removeEventListener(t, on));
    a.stop();
  }, 60000);

  it('Ordenar: sube y baja ejercicios con moveExercise; los extremos no se mueven', async () => {
    const a = await boot({ routine: emptyRoutine(), view: 'new' });
    await a.click(screen.getByRole('button', { name: 'Ordenar' }));
    expect(screen.getByRole('button', { name: 'Subir Sentadilla' }).disabled).toBe(true);
    await a.click(screen.getByRole('button', { name: 'Bajar Sentadilla' }));
    expect((await store()).getState().session.exercises.map((e) => e.id)).toEqual(['e2', 'e1']);
    expect(screen.getByRole('button', { name: 'Bajar Sentadilla' }).disabled).toBe(true);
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
    const header = () => document.querySelector('header.sticky');
    const main = () => document.querySelector('main');
    await mount(true);
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeTruthy(), { timeout: 5000 });
    expect(header()).toBeNull(); expect(screen.queryByText('Iron Cmdr')).toBeNull();
    expect(main().className).not.toMatch(/\bp-4\b|max-w-/); expect(main().className).toContain('bg-ic-bg');
    expect(screen.getByRole('button', { name: /Rutinas/ })).toBeTruthy(); // barra inferior
    await mount(true, 'history'); // en otra pestaña la cabecera vieja vuelve (ahí está Ajustes)
    await waitFor(() => expect(header()).toBeTruthy());
    expect(main().className).toMatch(/max-w-md/);
    await mount(false);
    await waitFor(() => expect(screen.queryByText('Finalizar sesión')).toBeTruthy());
    expect(header()).toBeTruthy(); expect(main().className).toMatch(/max-w-md/); expect(main().className).toMatch(/\bp-4\b/); expect(main().className).not.toContain('bg-ic-bg');
  }, 90000);
});
