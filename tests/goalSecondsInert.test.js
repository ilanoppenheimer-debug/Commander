// `goalSeconds` (el objetivo de tiempo que el atleta escribe en la vista nueva) es un campo de la serie SOLO de la sesión en curso:
//  · la exportación de la sesión, el CONTEXTO PARA COACH y el reporte de bloque NO lo leen (misma salida con y sin el campo);
//  · stripRuntimeFields lo quita (no viaja a una plantilla ni a la sesión siguiente) y NO toca el plan (targetSeconds/planned/coachPlan);
//  · swapExercise no lo trata como plan (no está en SET_PLAN_KEYS).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ex, session } from './fixtures/builders.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { generateBlockReport } from '../src/utils/blockReport.js';
import { stripRuntimeFields } from '../src/utils/runtimeFields.js';
import { swapExercise } from '../src/utils/exerciseSwap.js';
import { saveExerciseMeta } from '../src/constants/exerciseMetadata.js';

const mock = vi.hoisted(() => ({ history: [], blocks: [] }));
vi.mock('../src/db/database', () => ({
  db: { history: {
    orderBy: () => ({ reverse: () => ({ toArray: async () => [...mock.history] }) }),
    toArray: async () => [...mock.history],
  } },
}));
vi.mock('../src/db/blocks', () => ({ getActiveBlocks: async () => mock.blocks, getSessionCountsByBlock: async () => new Map() }));

const NOW = '2026-06-15T15:00:00Z';
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(NOW)); saveExerciseMeta('Plancha', { measurement: 'time', companion: 'difficulty' }); });
afterEach(() => { vi.useRealTimers(); });

const BLOCK = { id: 'b3A', name: 'Bloque 3A', type: 'intensification', status: 'active', startedAt: '2026-05-01T12:00:00.000Z', appliesTo: ['accessory'], params: { repsRange: [8, 12], rpeRange: [7, 8.5] } };
const sets = (withGoal) => [
  { id: 'a', type: 'normal', seconds: '47', companionValue: '2', completed: true, targetSeconds: 45, ...(withGoal ? { goalSeconds: 60 } : {}) },
  { id: 'b', type: 'normal', seconds: '50', companionValue: '1', completed: true, targetSeconds: 45, ...(withGoal ? { goalSeconds: 75 } : {}) },
];
const sess = (withGoal, d = 3) => session(new Date(Date.parse(NOW) - d * 86400000).toISOString(), [ex('Plancha', 'bodyweight', { tag: 'accessory', sets: sets(withGoal) })], { name: 'ACCESORIOS' });

describe('goalSeconds no lo lee ninguna salida', () => {
  it('reporte de sesión: idéntico con y sin el campo', () => {
    expect(generateSessionReport(sess(true), { blocks: [BLOCK] })).toBe(generateSessionReport(sess(false), { blocks: [BLOCK] }));
  });

  it('reporte de bloque: idéntico con y sin el campo', () => {
    const h = (g) => [sess(g, 3), sess(g, 10)];
    expect(generateBlockReport(BLOCK, h(true), [BLOCK])).toBe(generateBlockReport(BLOCK, h(false), [BLOCK]));
  });

  it('CONTEXTO PARA COACH: idéntico con y sin el campo', async () => {
    const { generateCoachContext } = await import('../src/utils/routineImport/contextGenerator.js');
    mock.blocks = [BLOCK];
    mock.history = [sess(true, 3), sess(true, 10)]; const con = await generateCoachContext();
    mock.history = [sess(false, 3), sess(false, 10)]; const sin = await generateCoachContext();
    expect(con).toBe(sin); expect(con).not.toContain('goalSeconds');
  });
});

describe('goalSeconds y el plan', () => {
  const plan = { id: 's1', type: 'normal', planned: { reps: '45s' }, plannedRpe: '7', targetSeconds: 45, completed: true, seconds: '47', companionValue: '2', goalSeconds: 60 };

  it('stripRuntimeFields quita goalSeconds (con seconds y companionValue) y deja el plan del Coach intacto', () => {
    const [e] = stripRuntimeFields([{ id: 'e1', name: 'Plancha', coachPlan: [{ x: 1 }], sets: [plan] }]);
    expect(e.sets[0]).not.toHaveProperty('goalSeconds'); expect(e.sets[0]).not.toHaveProperty('seconds'); expect(e.sets[0]).not.toHaveProperty('companionValue');
    expect(e.sets[0]).toMatchObject({ planned: { reps: '45s' }, plannedRpe: '7', targetSeconds: 45, completed: false }); expect(e.coachPlan).toEqual([{ x: 1 }]);
  });

  it('swapExercise: goalSeconds (objetivo de ESE ejercicio) se descarta igual que targetSeconds y volver al original NO lo restaura (sí restaura el plan)', () => {
    const exercise = { id: 'e1', name: 'Plancha', equipment: 'bodyweight', coachPlan: [{ x: 1 }], sets: [{ ...plan, completed: false }, { id: 's2', type: 'normal', goalSeconds: 60 }] };
    const out = swapExercise(exercise, 'Bicicleta');
    expect(out.sets.map((s) => s.goalSeconds)).toEqual([undefined, undefined]); expect(out.sets[0].targetSeconds).toBeUndefined();
    const a2 = swapExercise(out, 'Remo'); // A→B→C tampoco lo arrastra
    expect(a2.sets.map((s) => s.goalSeconds)).toEqual([undefined, undefined]);
    const back = swapExercise(a2, 'Plancha');
    expect(back.sets.map((s) => s.goalSeconds)).toEqual([undefined, undefined]); // no vuelve
    expect(back.sets[0].targetSeconds).toBe(45); expect(back.coachPlan).toEqual([{ x: 1 }]); // el plan del Coach sí
  });
});
});
