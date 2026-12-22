// @vitest-environment jsdom
// Correcciones de la zona 1 (1er uso real) · punto 3: series sin peso se leen «8 reps @6» (sin «×»); con peso corporal y lastre, «PC+10 × 8 @6». En la lista de series,
// la fila plegada y las filas del superset. Con peso, igual que siempre.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { screen, within, cleanup } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { setLine } from '../src/components/session-new/format.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...extra });
describe('setLine', () => {
  it.each([
    [{ reps: '8', rpe: '6' }, 'bodyweight', '8 reps @6'],
    [{ reps: '8' }, 'bodyweight', '8 reps'],
    [{ weight: '10', reps: '8', rpe: '6' }, 'bodyweight', 'PC+10 × 8 @6'],
    [{ weight: '12.5', reps: '8', rpe: '6' }, 'bodyweight', 'PC+12,5 × 8 @6'],
    [{ weight: '175', reps: '1', rpe: '7' }, 'barbell', '175 × 1 @7'],
    [{ weight: '55', reps: '10', rpe: '6.5' }, 'machine', '55 × 10 @6,5'],
    [{ reps: '8', rpe: '6' }, 'barbell', '8 reps @6'],
    [{ weight: '60' }, 'barbell', '60'],
    [{ weight: '10', reps: '8' }, null, '10 × 8'],
    [{}, 'bodyweight', '—'],
    [{ rpe: '7' }, 'bodyweight', '— @7'],
  ])('%j (%s) → «%s»', (set, eq, out) => { expect(setLine(st('x', set), eq)).toBe(out); });
  it('nunca «×» sin peso', () => { for (const eq of ['bodyweight', 'barbell', null]) expect(setLine(st('x', { reps: '8', rpe: '6' }), eq)).not.toContain('×'); });
});

let m;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); m = await import('../src/constants/exerciseMetadata.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => { const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js'); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup(); });

const routine = () => ({ id: null, name: 'LEGS', exercises: [
  { id: 'e1', name: 'Sissy Squat', equipment: 'bodyweight', restSeconds: 90, sets: [st('a1', { reps: '8', rpe: '6' }), st('a2', { reps: '8', rpe: '6' })] },
  { id: 'e2', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('b1', { weight: '10', reps: '8', rpe: '6' })] },
  { id: 'e3', name: 'Prensa', equipment: 'machine', restSeconds: 90, sets: [st('c1', { weight: '55', reps: '10', rpe: '6.5' })] },
  { id: 'g1', name: 'Curl Femoral', equipment: 'machine', restSeconds: 60, supersetId: 'ss', sets: [st('d1', { weight: '103', reps: '8' })] },
  { id: 'g2', name: 'Leg Raises', equipment: 'bodyweight', restSeconds: 60, supersetId: 'ss', sets: [st('f1', { reps: '8', rpe: '6' })] },
] });

const withRpe = async (a, rows) => { // startSession limpia el RPE registrado: se escribe después, como lo haría el atleta
  await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); const g = useSessionStore.getState(); for (const [ex, i, v] of rows) g.updateSet(ex, i, 'rpe', v); }); await a.settle();
};
describe('en pantalla (vista nueva)', () => {
  it('lista de la tarjeta abierta y fila plegada: «8 reps @6», «PC+10 × 8 @6» y con peso como siempre', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    await withRpe(a, [['e1', 0, '6'], ['e1', 1, '6'], ['e2', 0, '6'], ['e3', 0, '6.5']]);
    expect([1, 2].map((n) => screen.getAllByLabelText(`Editar serie ${n}`).at(-1).textContent)).toEqual(['8 reps @6', '8 reps @6']); // lista de Sissy Squat (la abierta)
    const folded = (n) => screen.getByRole('button', { name: new RegExp(n) }).textContent;
    expect(folded('Dominadas')).toContain('PC+10 × 8 @6'); expect(folded('Prensa')).toContain('55 × 10 @6,5');
    expect(screen.getAllByLabelText('Editar serie 1').at(-1).textContent).not.toContain('×');
    a.stop();
  }, 60000);

  it('filas del superset abierto: «8 reps» sin «×» para el que no lleva peso, y «103×8» para el que sí', async () => {
    const a = await boot({ routine: { ...routine(), exercises: routine().exercises.filter((e) => e.supersetId) }, view: 'new' });
    expect(screen.getByLabelText('Editar Leg Raises serie 1').textContent).toBe('8 reps');
    expect(screen.getByLabelText('Editar Curl Femoral serie 1').textContent).toBe('103×8');
    a.stop();
  }, 60000);

  it('superset con un miembro de peso corporal con lastre: «PC+10×8» en su fila', async () => {
    const rt = () => ({ id: null, name: 'G', exercises: [
      { id: 'g1', name: 'Curl Femoral', equipment: 'machine', restSeconds: 60, supersetId: 'ss', sets: [st('d1', { weight: '103', reps: '8' })] },
      { id: 'g2', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 60, supersetId: 'ss', sets: [st('f1', { weight: '10', reps: '8' })] },
    ] });
    const a = await boot({ routine: rt(), view: 'new' });
    expect(screen.getByLabelText('Editar Dominadas serie 1').textContent).toBe('PC+10×8');
    a.stop();
  }, 60000);

  it('un ejercicio abierto con peso corporal y lastre: la lista dice «PC+10 × 8 @6»', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    await withRpe(a, [['e2', 0, '6']]);
    await a.click(screen.getByRole('button', { name: /Dominadas/ }));
    expect(screen.getAllByLabelText('Editar serie 1').at(-1).textContent).toBe('PC+10 × 8 @6');
    a.stop(); void m; void within;
  }, 60000);
});
