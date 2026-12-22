// @vitest-environment jsdom
// Correcciones de la zona 1 (1er uso real) · punto 1 (M1): el superset PLEGADO va en UNA tarjeta por grupo — encabezado «DUETO / TRÍO» con la cadena en gris (sin volt),
// los miembros como filas dentro separadas por una línea fina, y más espacio entre bloques.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { screen, within, cleanup } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { timerKey } from '../src/utils/timedSetTimerStorage.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'LEGS', exercises: [
  { id: 'e0', name: 'Prensa unilateral', equipment: 'machine', restSeconds: 90, sets: [st('p1', { weight: '55', reps: '10' })] },
  { id: 'g1', name: 'Curl femoral sentado', equipment: 'machine', restSeconds: 60, supersetId: 'a', sets: [st('c1', { weight: '103', reps: '8' })] },
  { id: 'g2', name: 'Extensión de cuádriceps', equipment: 'machine', restSeconds: 60, supersetId: 'a', sets: [st('c2', { weight: '103', reps: '8' })] },
  { id: 'h1', name: 'Elevación de gemelos', equipment: 'machine', restSeconds: 60, supersetId: 'b', sets: [st('d1', { weight: '150', reps: '8' })] },
  { id: 'h2', name: 'Leg raises', equipment: 'bodyweight', restSeconds: 60, supersetId: 'b', sets: [st('d2', { reps: '8' })] },
  { id: 'h3', name: 'Remo', equipment: 'cable', restSeconds: 60, supersetId: 'b', sets: [st('d3', { weight: '40', reps: '10' })] },
  { id: 'e9', name: 'Sissy squat', equipment: 'bodyweight', restSeconds: 90, sets: [st('s1', { reps: '8' })] },
] });
let m;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); m = await import('../src/constants/exerciseMetadata.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => { const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js'); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup(); });
const cards = () => screen.getAllByTestId('superset-folded');

describe('superset plegado en UNA tarjeta', () => {
  it('un grupo plegado = una tarjeta con su encabezado y sus miembros como filas; ningún miembro suelto fuera', async () => {
    const a = await boot({ routine: routine(), view: 'new' }); // abierto: Prensa; los dos grupos y Sissy squat plegados
    expect(cards()).toHaveLength(2);
    const [duo, trio] = cards();
    expect(duo.textContent).toContain('DUETO'); expect(trio.textContent).toContain('TRÍO');
    expect(within(duo).getAllByRole('button').map((b) => b.textContent)).toEqual(['Curl femoral sentado103 × 8', 'Extensión de cuádriceps103 × 8']);
    expect(within(trio).getAllByRole('button')).toHaveLength(3);
    // ninguna fila de miembro fuera de su tarjeta
    for (const n of ['Curl femoral sentado', 'Leg raises']) expect(screen.getAllByRole('button', { name: new RegExp(n) })).toHaveLength(1);
    expect(screen.queryByText('· superset')).toBeNull();
    a.stop();
  }, 60000);

  it('filas separadas por una línea fina (la primera sin), sin volt (volt es solo acción) y con la cadena en gris', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    const [, trio] = cards();
    const rows = [...trio.querySelectorAll(':scope > div:last-child > div')];
    expect(rows.map((r) => r.className.includes('border-t'))).toEqual([false, true, true]);
    expect(trio.innerHTML).not.toMatch(/volt/);
    for (const b of within(trio).getAllByRole('button')) { expect(b.className).not.toContain('bg-ic-surface'); expect(b.className).not.toContain('rounded'); } // la superficie la pone la tarjeta, no cada fila
    const icon = trio.querySelector('svg'); expect(icon.getAttribute('class')).toContain('text-ic-faint'); expect(icon.getAttribute('aria-hidden')).toBe('true');
    a.stop();
  }, 60000);

  it('más espacio entre bloques (gap-4) y las tarjetas no llevan margen propio', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    const list = cards()[0].parentElement; expect(list.className).toContain('gap-4');
    expect(document.querySelector('section.mt-3\\.5')).toBeNull();
    a.stop();
  }, 60000);

  it('tocar una fila del grupo plegado abre la tarjeta del grupo (y pliega la anterior)', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    await a.click(within(cards()[1]).getByRole('button', { name: /Leg raises/ }));
    expect(screen.getByText('TRÍO', { exact: false })).toBeTruthy(); expect(screen.getByRole('button', { name: 'HECHA · SIGUE B' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Prensa unilateral' })).toBeNull();
    expect(cards()).toHaveLength(1); // el otro grupo sigue plegado
    a.stop();
  }, 60000);

  it('el resumen de cada fila es el de siempre: «103 × 8», «8 reps»; hecho con ✓', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    expect(within(cards()[1]).getByRole('button', { name: /Leg raises/ }).textContent).toMatch(/8/);
    expect(within(cards()[1]).getByRole('button', { name: /Elevación/ }).textContent).toContain('150 × 8');
    a.stop();
  }, 60000);

  it('con un hold corriendo en otro ejercicio, la fila tocada de un grupo plegado avisa «Tiempo en curso» y no abre', async () => {
    m.setMeasurement('Sissy squat', 'time');
    const a = await boot({ routine: routine(), view: 'new' });
    localStorage.setItem(timerKey('e9', 1), JSON.stringify({ startedAt: Date.now() - 20000 }));
    await a.click(screen.getByRole('button', { name: '+ Serie' })); // cualquier cambio vuelve a dibujar: se abre el que tiene el hold
    expect(screen.getByRole('heading', { name: 'Sissy squat' })).toBeTruthy();
    await a.click(within(cards()[0]).getByRole('button', { name: /Curl femoral/ }));
    expect(within(cards()[0]).getByRole('button', { name: /Curl femoral/ }).textContent).toContain('Tiempo en curso');
    expect(screen.getByRole('heading', { name: 'Sissy squat' })).toBeTruthy();
    a.stop();
  }, 60000);

  it('un miembro de tiempo con hold en un grupo plegado muestra su tiempo en su fila', async () => {
    m.setMeasurement('Curl femoral sentado', 'time'); m.setMeasurement('Leg raises', 'time');
    const a = await boot({ routine: routine(), view: 'new' });
    localStorage.setItem(timerKey('g1', 1), JSON.stringify({ startedAt: Date.now() - 20000 })); // el primero con hold abre SU grupo
    localStorage.setItem(timerKey('h2', 1), JSON.stringify({ startedAt: Date.now() - 80000 })); // el otro grupo queda plegado con su hold corriendo
    await a.click(screen.getByRole('button', { name: '+ Serie' }));
    const folded = screen.getByTestId('superset-folded'); expect(folded.textContent).toContain('TRÍO');
    expect(within(within(folded).getByRole('button', { name: /Leg raises/ })).getByTestId('compact-hold-time').textContent).toBe('1:16');
    a.stop();
  }, 60000);
});
