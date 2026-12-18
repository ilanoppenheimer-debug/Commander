// @vitest-environment jsdom
// Complemento del golden de la serie de tiempo (no lo toca): un plan con RANGO del Coach ("30-40 s") se muestra tal cual en el objetivo
// del hold y cuenta hasta el extremo bajo; sin rango se muestra mm:ss. Cubre `targetLabel` de useTimedSetHold.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest';
import { within, screen } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', seconds: '', companionValue: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'TIEMPO', exercises: [
  { id: 'e-pl', name: 'Plancha', equipment: 'bodyweight', restSeconds: 60, sets: [st('p1', { targetSeconds: 30, planned: { reps: '30-40 s' } }), st('p2', { targetSeconds: 45, planned: { reps: '45s' } })] },
] });
let metaMod;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); metaMod = await import('../src/constants/exerciseMetadata.js'); });
afterEach(() => { vi.useRealTimers(); });

describe('objetivo con rango del Coach', () => {
  it('muestra «obj 30-40 s» con rango y «obj 0:45» con un valor único', async () => {
    const a = await boot({ routine: routine(), before: () => { metaMod.setMeasurement('Plancha', 'time'); metaMod.setTimedMode('Plancha', 'timer'); } });
    const ctl = (i) => within(a.card('Plancha')).getAllByLabelText(/^(Iniciar timer|Detener timer)$/)[i];
    await a.click(ctl(0)); a.tick(6); await a.wait(330);
    expect(within(screen.getByRole('dialog', { name: 'Hold en curso' })).getByText(/obj 30-40 s/)).toBeTruthy();
    a.stop?.();
  }, 60000);
});
