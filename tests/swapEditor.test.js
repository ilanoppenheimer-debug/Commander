// @vitest-environment jsdom
// Editor del historial: "Cambiar ejercicio" usa el mismo reemplazo que la sesión activa (el plan del original no queda) y al guardar la
// fila del historial lleva `replacedFrom` sin la copia del plan.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { db } from '../src/db/database.js';

vi.mock('../src/services/backupService.js', async (orig) => ({ ...(await orig()), downloadBackupAsFile: async () => 'x.json' }));
vi.mock('../src/services/googleDriveService.js', async (orig) => ({ ...(await orig()), isSignedIn: async () => false }));

const planned = { weight: 'PC+12.5', reps: '5', rpeText: '7' };
const session = {
  historyId: 'h-dl', name: 'DL', routineId: 'r1', completedAt: '2026-12-04T15:00:00Z',
  exercises: [{ id: 'ex-dom', name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary', notes: 'Controla la bajada', decisionAdaptativa: ['x'],
    sets: [{ id: 's1', type: 'normal', weight: '50', reps: '10', rpe: '7', completed: true, planned, plannedRpe: '7' }] }],
};
beforeEach(async () => { cleanup(); await Promise.all(db.tables.map((t) => t.clear())); });

it('swap en el editor: sin plan del original, replacedFrom con nombre, valores reales intactos, y la fila guardada sin `plan`', async () => {
  const SessionEditor = (await import('../src/components/history/SessionEditor.jsx')).default;
  await db.history.add(session);
  const onSaved = vi.fn();
  render(h(SessionEditor, { session: { ...session }, onSaved, onCancel: () => {}, customExercises: [], addCustomExercise: () => {}, removeCustomExercise: () => {}, history: [] }));
  fireEvent.click(await screen.findByTitle('Cambiar ejercicio'));
  fireEvent.change(await screen.findByPlaceholderText('Buscar ejercicio...'), { target: { value: 'Remo Mancuerna' } });
  fireEvent.click(await screen.findByText('Remo Mancuerna', { selector: 'span, div, p, button' }));
  fireEvent.click(await screen.findByRole('button', { name: /Guardar Cambios/ }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  const row = await db.history.where('historyId').equals('h-dl').first();
  const ex = row.exercises[0];
  expect(ex.name).toBe('Remo Mancuerna');
  expect(ex.replacedFrom).toEqual({ name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary' });
  expect(ex.sets[0]).toMatchObject({ weight: '50', reps: '10', rpe: '7', completed: true });   // lo que hiciste (serie marcada) no se toca
  expect(ex.sets[0].planned).toBeUndefined(); expect(ex.sets[0].plannedRpe).toBeUndefined();
  expect(ex.notes).toBe(''); expect(ex.decisionAdaptativa).toBeNull();
  expect(JSON.stringify(row)).not.toContain('"plan"');
  expect(JSON.stringify(onSaved.mock.calls[0][0])).not.toContain('"plan"');
});
