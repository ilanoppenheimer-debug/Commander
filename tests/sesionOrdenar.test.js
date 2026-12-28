// @vitest-environment jsdom
// Pantalla «Ejercicios» y sus reglas en la vista nueva (docs/design/sesion-ordenar/PLAN.md). Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '50', reps: '8', rpe: '', completed: false, ...extra });
const ex = (id, name, extra = {}) => ({ id, name, equipment: 'cable', restSeconds: 90, sets: [st(`${id}-1`), st(`${id}-2`)], ...extra });
const A = 'Sentadilla'; const B = 'Extensión Katana'; const C = 'Curl Bayesiano'; const D = 'Plancha';
const routine = (l) => ({ id: null, name: 'LEGS', exercises: l });
const trio = () => [ex('a', A), ex('b', B, { supersetId: 'g' }), ex('c', C, { supersetId: 'g' }), ex('d', D)];

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); URL.createObjectURL ??= () => 'blob:x'; URL.revokeObjectURL ??= () => {}; }); // jsdom no las trae: las usa la alarma del descanso
afterAll(() => { vi.useRealTimers(); });
let a;
afterEach(async () => {
  a?.stop(); a = null;
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

const list = () => a.store().exercises.map((e) => `${e.id}${e.supersetId ? '*' : ''}`).join(' ');
const open = async () => a.clickRole('Ordenar y editar ejercicios');
const screenEl = () => screen.getByTestId('ejercicios');
const row = async (name) => a.click(within(screenEl()).getByRole('button', { name: new RegExp(`^${name}`) }));
const openCard = () => document.querySelector('[data-open-card]');
const openName = () => openCard()?.querySelector('h2')?.textContent;
const close = async () => a.clickRole('LISTO');

describe('«Ejercicios»', () => {
  it('una unidad por superset, con «hechas de total» y una sola manilla por unidad', async () => {
    a = await boot({ routine: routine(trio()), view: 'new' });
    await a.clickRole(/^HECHA/); await a.clickRole(/^HECHA/);
    await open();
    const units = within(screenEl()).getAllByTestId('unidad');
    expect(units).toHaveLength(3);
    expect(units[0].textContent).toContain('2 serieshechas'); expect(units[1].textContent).toContain('DUETO'); expect(units[1].textContent).toContain('0 de 2 series');
    expect(within(screenEl()).getAllByRole('button', { name: /^Arrastrar/ })).toHaveLength(3);
  }, 60000);

  it('cerrar vuelve con la misma tarjeta abierta, aunque al ordenar haya cambiado el en curso', async () => {
    a = await boot({ routine: routine(trio()), view: 'new' });
    expect(openName()).toBe(A);
    await open(); await row(D); await a.clickRole('Subir'); await a.clickRole('Subir'); await a.click(screen.getByRole('button', { name: 'Subir' }));
    expect(list()).toBe('d a b* c*');
    await close();
    expect(openName()).toBe(A);
  }, 60000);

  it('miembro: Subir y Bajar dentro del grupo; encabezado: Separar suelta el grupo y Unir suma la unidad de abajo', async () => {
    a = await boot({ routine: routine(trio()), view: 'new' });
    await open(); await row(C);
    expect(screen.queryByText('Unir con el de abajo')).toBeNull();
    await a.clickRole('Subir'); expect(list()).toBe('a c* b* d');
    expect(screen.getByRole('button', { name: 'Subir' }).disabled).toBe(true);
    await a.click(screen.getByRole('dialog', { name: `Opciones de ${C}` }).parentElement);
    await row('DUETO'); await a.clickText('Unir el siguiente'); expect(list()).toBe('a c* b* d*');
    await row('TRÍO'); await a.clickText('Separar'); expect(list()).toBe('a c b d');
    await row(A); await a.clickText('Unir con el de abajo'); expect(list()).toBe('a* c* b d');
  }, 60000);

  it('borrar un miembro desde la lista y deshacer: vuelve a su grupo', async () => {
    a = await boot({ routine: routine(trio()), view: 'new' });
    await open(); await row(B); await a.clickText('Borrar'); expect(list()).toBe('a c* d');
    await row(D); await a.clickRole('Subir'); await a.click(screen.getByRole('dialog', { name: `Opciones de ${D}` }).parentElement);
    await a.undo();
    const g = a.store().exercises.filter((e) => e.supersetId);
    expect(g.map((e) => e.id)).toEqual(['b', 'c']);
  }, 60000);

  it('la cadena de la tarjeta usa las mismas acciones: un suelto sobre un dueto queda trío', async () => {
    a = await boot({ routine: routine(trio()), view: 'new' });
    await a.clickRole('Encadenar con el de abajo (superset)');
    expect(list()).toBe('a* b* c* d');
    expect(new Set(a.store().exercises.slice(0, 3).map((e) => e.supersetId))).toEqual(new Set(['g']));
    await a.clickRole('Separar superset'); expect(list()).toBe('a b c d');
  }, 60000);
});

describe('con una serie por tiempo corriendo', () => {
  const timed = async () => { const m = await import('../src/constants/exerciseMetadata.js'); m.setMeasurement(B, 'time'); m.setMeasurement(C, 'time'); };
  const hold = async (id) => { const { timerKey } = await import('../src/utils/timedSetTimerStorage.js'); localStorage.setItem(timerKey(id, 1), JSON.stringify({ startedAt: Date.now() - 8000 })); };

  it('la tarjeta sigue montada al abrir, ordenar y cerrar; el miembro con reloj manda aunque deje de ser su turno', async () => {
    a = await boot({ routine: routine([ex('b', B, { supersetId: 'g' }), ex('c', C, { supersetId: 'g' }), ex('d', D)]), view: 'new', before: timed });
    await hold('b');
    await a.clickRole(/^Series de Curl/); await a.click(screen.getByRole('dialog', { name: `Series de ${C}` }).parentElement); // vuelve a dibujar
    const card = openCard(); expect(openName()).toBe(B);
    await open();
    expect(card.isConnected).toBe(true);
    await row(C); await a.clickRole('Subir'); await a.click(screen.getByRole('dialog', { name: `Opciones de ${C}` }).parentElement);
    expect(list()).toBe('c* b* d');
    await row(D); await a.clickRole('Subir'); await a.click(screen.getByRole('dialog', { name: `Opciones de ${D}` }).parentElement);
    await close();
    expect(openCard()).toBe(card); expect(openName()).toBe(B);
  }, 60000);

  it('no se puede borrar, reemplazar, unir ni separar lo que desmontaría su tarjeta (ni desde la tarjeta)', async () => {
    a = await boot({ routine: routine(trio()), view: 'new' });
    await a.clickRole(/^HECHA/); await a.clickRole(/^HECHA/); // Sentadilla lista: el grupo queda abierto
    await hold('b');
    await a.clickRole('Separar superset'); expect(list()).toBe('a b* c* d');
    expect(a.toasts.at(-1)[0]).toBe('Tiempo en curso');
    await a.clickRole('Más opciones'); await a.clickText('Borrar ejercicio'); expect(a.store().exercises).toHaveLength(4);
    await a.clickRole('Más opciones'); await a.clickText('Unir el siguiente'); expect(list()).toBe('a b* c* d');
    await open();
    await row(A); expect(screen.getByRole('button', { name: /Unir con el de abajo/ }).disabled).toBe(true);
    await a.click(screen.getByRole('dialog', { name: `Opciones de ${A}` }).parentElement);
    await row(B); for (const n of [/Borrar/, /Reemplazar/, /Implemento/]) expect(screen.getByRole('button', { name: n }).disabled).toBe(true);
  }, 60000);
});

describe('«Sigue» del descanso', () => {
  it('al reordenar con un descanso corriendo se vuelve a calcular, sin tocar el tiempo; si el origen se borra, queda vacío', async () => {
    const { REST_TIMER_KEY } = await import('../src/utils/restTimerStorage.js');
    const stored = () => JSON.parse(localStorage.getItem(REST_TIMER_KEY));
    a = await boot({ routine: routine([ex('a', A, { sets: [st('x')] }), ex('b', B), ex('d', D)]), view: 'new', withRest: true });
    await a.clickRole(/^HECHA/);
    const first = stored();
    expect(first.next).toBe(`${B} · serie 1`); expect(first.origin).toEqual({ exId: 'a', setIdx: 0 });
    await open(); await row(D); await a.clickRole('Subir'); await a.click(screen.getByRole('dialog', { name: `Opciones de ${D}` }).parentElement);
    expect(stored()).toEqual({ ...first, next: `${D} · serie 1` });
    await row(A); await a.clickText('Borrar');
    expect(stored().next).toBeNull(); expect(stored().startedAt).toBe(first.startedAt); expect(stored().duration).toBe(first.duration);
  }, 60000);
});

describe('al cerrar «Ejercicios», la tarjeta abierta sigue abierta por lo mismo que antes', () => {
  const short = () => routine([ex('a', A, { sets: [st('x')] }), ex('b', B), ex('d', D)]);
  const start = async () => boot({ routine: short(), view: 'new', withRest: true });
  const expire = async () => { a.tick(200); await a.settle(600); };
  const skip = async () => { await a.act(async () => { window.dispatchEvent(new CustomEvent('iron-cmdr:cancel-rest-timer')); }); await a.settle(); };
  const sheetOff = async (name) => a.click(screen.getByRole('dialog', { name: `Opciones de ${name}` }).parentElement);
  const moveUp = async (name, times = 1) => { await row(name); for (let k = 0; k < times; k++) await a.click(screen.getByRole('button', { name: 'Subir' })); await sheetOff(name); };
  const ways = [['termina solo', expire], ['se salta', skip]];

  for (const [how, end] of ways) {
    it(`retenida por el descanso, sin mover nada: sigue retenida y, cuando ${how}, pasa al en curso`, async () => {
      a = await start(); await a.clickRole(/^HECHA/); expect(openName()).toBe(A);
      await open(); await close(); expect(openName()).toBe(A);
      await end(); expect(openName()).toBe(B);
    }, 60000);

    it(`retenida por el descanso y reordenando: cuando ${how}, pasa al en curso del orden NUEVO`, async () => {
      a = await start(); await a.clickRole(/^HECHA/);
      await open(); await moveUp(D); expect(list()).toBe('a d b'); await close(); expect(openName()).toBe(A);
      await end(); expect(openName()).toBe(D);
    }, 60000);

    it(`el descanso ${how} con la lista abierta: al cerrar va directo al en curso`, async () => {
      a = await start(); await a.clickRole(/^HECHA/);
      await open(); await end(); await close(); expect(openName()).toBe(B);
    }, 60000);
  }

  it('elegida a mano antes de abrir: sigue a mano (no la suelta el fin del descanso)', async () => {
    a = await start(); await a.clickRole(/^HECHA/);
    await a.click(screen.getByRole('button', { name: new RegExp(D) })); expect(openName()).toBe(D);
    await open(); await close(); expect(openName()).toBe(D); // sin mover: no es el en curso
    await open(); await moveUp(D, 2); await close(); expect(openName()).toBe(D);
    await skip(); expect(openName()).toBe(D);
  }, 60000);

  it('era el en curso y no se cambió nada: queda sin fijar (al dejar de ser el en curso, la vista lo sigue)', async () => {
    a = await start(); expect(openName()).toBe(A);
    await open(); await close(); expect(openName()).toBe(A);
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.clickRole(/^HECHA/); await skip(); expect(openName()).toBe(B);
    await open(); await close();
    await a.act(async () => { useSessionStore.getState().moveUnit('d', 1); }); await a.settle();
    expect(openName()).toBe(D);
  }, 60000);

  it('era el en curso y al reordenar dejó de serlo: vuelve a esa tarjeta', async () => {
    a = await start(); expect(openName()).toBe(A);
    await open(); await moveUp(D, 2); expect(list()).toBe('d a b'); await close(); expect(openName()).toBe(A);
  }, 60000);
});
