// @vitest-environment jsdom
// Cierre de una sesión donde se cambió un ejercicio: con "Actualizar plantilla" activado el reemplazo ocupa el lugar del original en la
// plantilla (el diff dice "Dominadas → Remo Mancuerna (reemplaza)"); con el interruptor apagado, la plantilla no cambia.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { swapExercise } from '../src/utils/exerciseSwap.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
afterEach(async () => {
  cleanup();
  const { db } = await import('../src/db/database.js');
  await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, encendido a propósito
  const { cancelPendingSessionPersist, useSessionStore } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

const planned = { weight: 'PC+12.5', reps: '5', rpeText: '7' };
const exOf = (id, name) => ({ id, name, equipment: 'barbell', tag: 'main_lift', restSeconds: 150, notes: 'Nota del Coach', sets: [{ id: `${id}-1`, type: 'normal', weight: 100, reps: 5, rpe: '8', completed: false, notes: '' }] });
const dom = () => ({
  id: 'ex-dom', name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary', restSeconds: 120, supersetId: 'ss-1', notes: 'Controla la bajada', decisionAdaptativa: ['x'],
  sets: [1, 2].map((i) => ({ id: `d${i}`, type: 'normal', weight: '12.5', reps: '5', rpe: '7', completed: false, notes: '', planned, plannedRpe: '7' })),
});
const routine = () => ({ routineId: 'r-dl', id: 'r-dl', name: 'DL', exercises: [exOf('a', 'Peso Muerto'), dom(), exOf('c', 'Curl')] });

const seed = async () => {
  const { db } = await import('../src/db/database.js');
  const { setSetting } = await import('../src/db/repository.js');
  await db.routines.add(routine());
  const swapped = swapExercise(dom(), 'Remo Mancuerna', { equipment: 'dumbbell', tag: 'secondary' });
  swapped.sets = swapped.sets.map((s, i) => ({ ...s, weight: '50', reps: String(10 - i), rpe: '7', completed: true }));
  await setSetting('activeSession', {
    id: 'session-1764864000000', name: 'DL', routineId: 'r-dl', sessionNum: null, contextNotes: '', closingNotes: '',
    startTime: new Date(Date.now() - 45 * 60000).toISOString(), phaseEnabledExIds: [], exercises: [swapped],
  });
  return db;
};
const abrirCierre = async () => {
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  fireEvent.click(await screen.findByRole('button', { name: /Finalizar sesión/i }));
  await waitFor(() => expect(screen.getByTestId('finish-origin')).toBeTruthy());
};

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

describe('cierre con un ejercicio reemplazado', () => {
  it('el diff dice "Dominadas → Remo Mancuerna (reemplaza)"', async () => {
    await seed(); await abrirCierre();
    const diff = screen.getByTestId('update-diff').textContent;
    expect(diff).toContain('Dominadas → Remo Mancuerna (reemplaza)');
    expect(diff).toMatch(/Cambios en la plantilla \(1\)/);
    expect(diff).not.toMatch(/\+ Ejercicio/);
  });

  it('interruptor ENCENDIDO: la plantilla queda con el Remo en el lugar de Dominadas (sin el original ni el plan), con el descanso y el superset de la ranura', async () => {
    const db = await seed(); await abrirCierre();
    fireEvent.click(screen.getByText('Actualizar plantilla DL'));
    fireEvent.click(screen.getByRole('button', { name: /Guardar en Historial/i }));
    await waitFor(async () => expect(await db.history.count()).toBe(1));
    await waitFor(async () => expect((await db.routines.toArray())[0].lastUpdatedAt).toBeTruthy());
    const [row] = await db.routines.toArray();
    expect(row.exercises.map((e) => e.name)).toEqual(['Peso Muerto', 'Remo Mancuerna', 'Curl']);
    expect(row.exercises[1]).toMatchObject({ id: 'ex-dom', equipment: 'dumbbell', tag: 'secondary', restSeconds: 120, supersetId: 'ss-1', notes: '', decisionAdaptativa: null });
    expect(row.exercises[1].sets.map((s) => [s.weight, s.reps])).toEqual([[50, 10], [50, 9]]);
    expect(JSON.stringify(row.exercises[1])).not.toMatch(/planned|plannedRpe|targetSeconds|replacedFrom/);
    expect(row.exercises[0]).toEqual(routine().exercises[0]); expect(row.exercises[2]).toEqual(routine().exercises[2]);
    // y el historial guarda la sesión con "Sustituye a" y sin la copia del plan
    const h = (await db.history.toArray())[0];
    expect(h.exercises[0].replacedFrom).toEqual({ name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary' });
  });

  it('interruptor APAGADO (por defecto): la plantilla no cambia', async () => {
    const db = await seed();
    const antes = await db.routines.toArray();
    await abrirCierre();
    fireEvent.click(screen.getByRole('button', { name: /Guardar en Historial/i }));
    await waitFor(async () => expect(await db.history.count()).toBe(1));
    await new Promise((r) => setTimeout(r, 300));
    const [row] = await db.routines.toArray();
    expect(row.exercises).toEqual(antes[0].exercises);          // ejercicios, series y plan: idénticos
    expect(row.lastUpdatedAt).toBeUndefined();                  // (el cierre solo marca lastPerformed, como siempre)
    expect(row.exercises.map((e) => e.name)).toEqual(['Peso Muerto', 'Dominadas', 'Curl']);
  });
});
