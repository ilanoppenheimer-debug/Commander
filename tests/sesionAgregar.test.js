// @vitest-environment jsdom
// Agregar en la sesión activa (docs/design/sesion-ordenar/PLAN.md, sección 4): los cuatro caminos, el aviso y el reloj corriendo. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, within, fireEvent } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '50', reps: '8', rpe: '', completed: false, ...extra });
const ex = (id, name, extra = {}) => ({ id, name, equipment: 'cable', restSeconds: 90, sets: [st(`${id}-1`)], ...extra });
const A = 'Sentadilla'; const B = 'Extensión Katana'; const C = 'Curl Bayesiano'; const D = 'Plancha';
const NEW = 'Press Banca con Pausa'; const NEW2 = 'Press Inclinado';
const routine = (l) => ({ id: null, name: 'LEGS', exercises: l });
const base = () => [ex('a', A), ex('b', B, { supersetId: 'g' }), ex('c', C, { supersetId: 'g' }), ex('d', D)];

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); URL.createObjectURL ??= () => 'blob:x'; URL.revokeObjectURL ??= () => {}; });
afterAll(() => { vi.useRealTimers(); });
let a;
afterEach(async () => {
  a?.stop(); a = null;
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

const start = async (l = base(), extra = {}) => { a = await boot({ routine: routine(l), view: 'new', ...extra }); return a; };
const names = () => a.store().exercises.map((e) => e.name);
const newest = () => a.store().exercises.find((e) => e.name === NEW);
const openName = () => document.querySelector('[data-open-card] h2')?.textContent;
const aviso = () => screen.queryByTestId('aviso-agregado');
const pick = async (name = NEW) => {
  fireEvent.change(await screen.findByRole('textbox', { name: 'Buscar ejercicio' }), { target: { value: name } }); await a.settle();
  await a.click((await screen.findAllByText(name)).at(-1));
};
const addSession = async (name) => { await a.clickRole('+ Ejercicio'); await pick(name); };
const openList = async () => a.clickRole('Ordenar y editar ejercicios');
const listEl = () => screen.getByTestId('ejercicios');
const row = async (name) => a.click(within(listEl()).getByRole('button', { name: new RegExp(`^${name}`) }));

describe('«+ Ejercicio» de la sesión', () => {
  it('queda al final, cerrado, con el aviso; lo abierto no se toca', async () => {
    await start(); await addSession();
    expect(names().at(-1)).toBe(NEW); expect(openName()).toBe(A);
    expect(aviso().textContent).toContain(NEW); expect(aviso().textContent).toContain('agregado al final');
    expect(aviso().parentElement).toBe(document.body); // dentro de la columna animada, «fixed» no sería respecto de la pantalla
  }, 60000);

  it('INICIAR AHORA lo abre como elegido a mano: al terminarlo vuelve al en curso', async () => {
    await start(); await addSession();
    await a.clickRole('INICIAR AHORA'); expect(openName()).toBe(NEW); expect(aviso()).toBeNull();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().updateSet(newest().id, 0, 'reps', '8'); }); await a.settle();
    await a.clickRole(/^HECHA/); expect(openName()).toBe(A);
  }, 60000);

  it('ORDENAR abre «Ejercicios»', async () => {
    await start(); await addSession(); await a.clickRole('ORDENAR');
    expect(listEl()).toBeTruthy(); expect(aviso()).toBeNull();
    await a.clickRole('LISTO'); expect(aviso()).toBeNull();
  }, 60000);

  it('si es el único pendiente queda abierto y no hay aviso', async () => {
    await start([ex('a', A)]); await a.clickRole(/^HECHA/);
    await addSession(); expect(openName()).toBe(NEW); expect(aviso()).toBeNull();
  }, 60000);

  it('se cierra al tocar otro ejercicio', async () => {
    await start(); await addSession(); await a.click(screen.getByRole('button', { name: new RegExp(D) })); expect(aviso()).toBeNull();
  }, 60000);

  it('se cierra al abrir el teclado', async () => {
    await start(); await addSession(); await a.click(screen.getByTestId('big-number'));
    expect(aviso()).toBeNull();
  }, 60000);

  it('agregar otro deja el aviso del último', async () => {
    await start(); await addSession(); await addSession(NEW2);
    expect(screen.getAllByTestId('aviso-agregado')).toHaveLength(1); expect(aviso().textContent).toContain(NEW2); expect(aviso().textContent).not.toContain(NEW);
  }, 60000);

  it('se va solo a los 8 segundos', async () => {
    await start();
    const spy = vi.spyOn(window, 'setTimeout');
    await addSession();
    const call = spy.mock.calls.find((c) => c[1] === 8000); spy.mockRestore();
    expect(call).toBeTruthy(); expect(aviso()).toBeTruthy();
    await a.act(async () => { call[0](); }); expect(aviso()).toBeNull();
  }, 60000);
});

describe('«Agregar ejercicio» y «+ Ejercicio» de la lista', () => {
  it('desde la tarjeta: justo después, se abre, sin aviso', async () => {
    await start(); await a.clickRole('Más opciones'); await a.clickText('Agregar ejercicio'); await pick();
    expect(names()).toEqual([A, NEW, B, C, D]); expect(openName()).toBe(NEW); expect(aviso()).toBeNull();
  }, 60000);

  it('desde la tarjeta de un superset: después del grupo y suelto', async () => {
    await start(); await a.click(screen.getByRole('button', { name: new RegExp(B) }));
    await a.clickRole('Más opciones'); await a.clickText('Agregar ejercicio'); await pick();
    expect(names()).toEqual([A, B, C, NEW, D]); expect(newest().supersetId ?? null).toBeNull();
    expect(a.store().exercises.filter((e) => e.supersetId === 'g')).toHaveLength(2);
  }, 60000);

  it('desde la lista, bajo un miembro: después del grupo; sigue en la lista y al cerrar vuelve a la misma tarjeta', async () => {
    await start(); await openList(); await row(B); await a.clickText('Agregar ejercicio'); await pick();
    expect(names()).toEqual([A, B, C, NEW, D]); expect(listEl()).toBeTruthy(); expect(aviso()).toBeNull();
    await a.clickRole('LISTO'); expect(openName()).toBe(A); expect(aviso()).toBeNull();
  }, 60000);

  it('desde la lista, por encima del en curso: al cerrar sigue en la de antes', async () => {
    await start(); await a.clickRole(/^HECHA/); // A lista: el en curso es el dueto
    const before = openName();
    await openList(); await row(A); await a.clickText('Agregar ejercicio'); await pick();
    await a.clickRole('LISTO'); expect(openName()).toBe(before);
  }, 60000);

  it('«+ Ejercicio» de la lista: al final, sigue en la lista, sin aviso', async () => {
    await start(); await openList(); await a.click(within(listEl()).getByRole('button', { name: '+ Ejercicio' })); await pick();
    expect(names().at(-1)).toBe(NEW); expect(within(listEl()).getByRole('button', { name: new RegExp(`^${NEW}`) })).toBeTruthy();
    await a.clickRole('LISTO'); expect(openName()).toBe(A); expect(aviso()).toBeNull();
  }, 60000);

  it('cerrar el selector sin elegir no deja marcado el camino: «Reemplazar» después reemplaza', async () => {
    await start(); await a.clickRole('Más opciones'); await a.clickText('Agregar ejercicio'); await a.clickRole('Cerrar');
    await a.clickRole('Más opciones'); await a.clickText('Reemplazar ejercicio'); await pick();
    expect(names()).toEqual([NEW, B, C, D]);
  }, 60000);
});

describe('INICIAR AHORA lo mueve justo después de lo abierto', () => {
  const card = () => within(document.querySelector('[data-open-card]'));
  const tapRow = (name) => a.click(screen.getByRole('button', { name: new RegExp(name) }));
  const go = async () => { await addSession(); await a.clickRole('INICIAR AHORA'); };
  const finishNew = async () => {
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().updateSet(newest().id, 0, 'reps', '8'); }); await a.settle();
    await a.click(card().getByRole('button', { name: /^HECHA/ }));
  };

  it('con el en curso abierto: queda debajo, se abre y la pantalla baja hasta él', async () => {
    const scroll = vi.fn(); Element.prototype.scrollIntoView = scroll;
    await start(); await go(); delete Element.prototype.scrollIntoView;
    expect(names()).toEqual([A, NEW, B, C, D]); expect(openName()).toBe(NEW); expect(scroll).toHaveBeenCalled();
  }, 60000);

  it('con un superset abierto: después del grupo y suelto', async () => {
    await start(); await tapRow(B); await go();
    expect(names()).toEqual([A, B, C, NEW, D]); expect(newest().supersetId ?? null).toBeNull();
    expect(a.store().exercises.filter((e) => e.supersetId === 'g')).toHaveLength(2); expect(openName()).toBe(NEW);
  }, 60000);

  it('con una elegida a mano: debajo de ella y, al terminarlo, vuelve al en curso', async () => {
    await start(); await tapRow(D); await go();
    expect(names()).toEqual([A, B, C, D, NEW]); expect(openName()).toBe(NEW); // ya estaba justo debajo: solo se abre
    await finishNew(); expect(openName()).toBe(A);
  }, 60000);

  it('lo abierto a medias no se toca', async () => {
    await start([ex('a', A, { sets: [st('a-1', { completed: true }), st('a-2')] }), ex('d', D)]);
    const before = a.store().exercises.map((e) => JSON.stringify(e));
    await go();
    expect(a.store().exercises.filter((e) => e.name !== NEW).map((e) => JSON.stringify(e))).toEqual(before);
    await finishNew(); expect(openName()).toBe(A);
  }, 60000);

  it('sube por encima de un pendiente y queda abierto él; al terminarlo sigue el pendiente', async () => {
    await start([ex('a', A), ex('d', D), ex('e', B)]); await a.click(card().getByRole('button', { name: /^HECHA/ })); // el en curso pasa a D
    await tapRow(A); await go();
    expect(names()).toEqual([A, NEW, D, B]); expect(openName()).toBe(NEW);
    await finishNew(); expect(openName()).toBe(D);
  }, 60000);

  it('con la tarjeta retenida por el descanso: debajo de ella, se abre y «Sigue» se recalcula sin tocar el tiempo', async () => {
    const { REST_TIMER_KEY } = await import('../src/utils/restTimerStorage.js');
    const stored = () => JSON.parse(localStorage.getItem(REST_TIMER_KEY));
    await start([ex('a', A), ex('d', D), ex('e', B)], { withRest: true });
    await a.click(card().getByRole('button', { name: /^HECHA/ })); expect(openName()).toBe(A); // retenida
    const first = stored(); expect(first.next).toBe(`${D} · serie 1`);
    await go();
    expect(names()).toEqual([A, NEW, D, B]); expect(openName()).toBe(NEW);
    expect(stored()).toEqual({ ...first, next: `${NEW} · serie 1` });
  }, 60000);

  it('retenida por el descanso, con un pendiente más arriba: la suelta y abre el nuevo', async () => {
    await start([ex('d', D), ex('a', A), ex('e', B)], { withRest: true });
    await tapRow(A); await a.click(card().getByRole('button', { name: /^HECHA/ })); expect(openName()).toBe(A);
    await go();
    expect(names()).toEqual([D, A, NEW, B]); expect(openName()).toBe(NEW);
    await finishNew(); expect(openName()).toBe(NEW); // retenido por su propio descanso
  }, 60000);

  it('ORDENAR o ignorar el aviso lo dejan al final', async () => {
    await start(); await addSession(); await a.clickRole('ORDENAR'); await a.clickRole('LISTO');
    expect(names().at(-1)).toBe(NEW);
  }, 60000);
});

describe('con un reloj corriendo', () => {
  const timed = async () => { const m = await import('../src/constants/exerciseMetadata.js'); m.setMeasurement(A, 'time'); };
  const hold = async () => { const { timerKey } = await import('../src/utils/timedSetTimerStorage.js'); localStorage.setItem(timerKey('a', 1), JSON.stringify({ startedAt: Date.now() - 8000 })); };

  it('«+ Ejercicio»: el aviso solo ofrece ORDENAR y la tarjeta sigue', async () => {
    await start(base(), { before: timed }); await hold(); await addSession();
    expect(openName()).toBe(A); expect(within(aviso()).queryByRole('button', { name: 'INICIAR AHORA' })).toBeNull();
    expect(within(aviso()).getByRole('button', { name: 'ORDENAR' })).toBeTruthy();
  }, 60000);

  it('«Agregar ejercicio» desde la tarjeta agrega sin abrir, y la tarjeta es la misma', async () => {
    await start(base(), { before: timed }); await hold();  
    const card = document.querySelector('[data-open-card]');
    await a.clickRole('Más opciones'); await a.clickText('Agregar ejercicio'); await pick();
    expect(names()[1]).toBe(NEW); expect(document.querySelector('[data-open-card]')).toBe(card);
    // al detener el reloj sigue en la misma: no quedó una elección pendiente
    const { timerKey } = await import('../src/utils/timedSetTimerStorage.js'); localStorage.removeItem(timerKey('a', 1));
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { useSessionStore.getState().updateSet('a', 0, 'reps', '9'); }); await a.settle();
    expect(openName()).toBe(A);
  }, 60000);
});

describe('datos y descanso', () => {
  it('dos agregados en el mismo milisegundo no repiten id', async () => {
    await start();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.act(async () => { const s = useSessionStore.getState(); s.insertExercise('X', 'cable'); s.insertExercise('Y', 'cable', 'a'); s.insertExercise('Z', 'cable'); });
    const ids = a.store().exercises.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(useSessionStore.getState().session.phaseEnabledExIds.slice(-3).every((i) => ids.includes(i))).toBe(true);
  }, 60000);

  it('«Sigue» se recalcula al agregar, sin tocar el tiempo', async () => {
    const { REST_TIMER_KEY } = await import('../src/utils/restTimerStorage.js');
    const stored = () => JSON.parse(localStorage.getItem(REST_TIMER_KEY));
    await start([ex('a', A), ex('d', D)], { withRest: true });
    await a.clickRole(/^HECHA/); const first = stored(); expect(first.next).toBe(`${D} · serie 1`);
    await openList(); await row(A); await a.clickText('Agregar ejercicio'); await pick();
    expect(stored()).toEqual({ ...first, next: `${NEW} · serie 1` });
  }, 60000);
});
