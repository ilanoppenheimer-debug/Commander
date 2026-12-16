// @vitest-environment jsdom
// Editar OTRO campo (reps) de un back-off NO marca su peso derivado como «editado»: el flag es solo del peso.
// (El golden no cruza «escribir reps» y luego «abrir el peso vacío».)
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const PB = 'Press Banca';
const BLOCK = { id: 'b1', name: 'Bloque', type: 'intensification', status: 'active', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: 12, startedAt: '2026-12-01T00:00:00.000Z', params: { backoffPctOfTop: 0.9, repsRange: [3, 6], rpeRange: [7.5, 8.5] } };
const HISTORY = [{ historyId: 'h-1', name: 'TORSO', completedAt: '2026-12-07T15:00:00.000Z', exercises: [
  { id: 'x1', name: PB, equipment: 'barbell', tag: 'main_lift', sets: [{ type: 'top', weight: '95', reps: '3', rpe: '8', completed: true }] },
] }];
const routine = { id: null, name: 'LIBRE', exercises: [{ id: 'e1', name: PB, equipment: 'barbell', restSeconds: 120, sets: [
  { id: 's1', type: 'top', weight: '100', reps: '3', rpe: '', completed: false },
  { id: 's2', type: 'back', weight: '', reps: '', rpe: '', completed: false },
] }] };

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

describe('teclado: el flag de peso derivado editado es solo del peso', () => {
  it('escribir reps no congela el peso derivado al abrir después el peso', async () => {
    const a = await boot({ routine, history: HISTORY, blocks: [BLOCK], before: async () => {
      const m = await import('../src/constants/exerciseMetadata.js'); m.saveExerciseMeta(PB, { defaultTag: 'main_lift' });
    } });
    const w = () => a.store().exercises[0].sets[1].weight;
    await a.field(PB, 1, 'reps'); await a.backspace(2); await a.type('4'); await a.closeKeypad();
    expect(a.store().exercises[0].sets[1].reps).toBe('4');
    await a.field(PB, 1, 'weight');
    expect(w() === '' || w() == null).toBe(true); // el derivado solo se superpone: no se escribió al store
    a.stop();
  }, 60000);
});
