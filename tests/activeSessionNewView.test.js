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
});
