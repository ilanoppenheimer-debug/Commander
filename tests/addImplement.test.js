// @vitest-environment jsdom
// AGREGAR un ejercicio usa la misma regla que cambiarlo: si el "último implemento usado" no es uno de los que la variante ofrece
// (Remo Mancuerna guardado como peso corporal por el cambio de ejercicio de antes), se usa el de la ficha.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
afterEach(async () => {
  cleanup();
  const { db } = await import('../src/db/database.js');
  await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, encendido a propósito
  const { cancelPendingSessionPersist, useSessionStore } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

const remo = (equipment, day) => ({ historyId: `h-${day}`, name: 'DL', completedAt: `2026-12-${day}T15:00:00Z`, exercises: [
  { id: `e${day}`, name: 'Remo Mancuerna', equipment, tag: 'secondary', sets: [{ id: 'a', type: 'normal', weight: '50', reps: '10', rpe: '7', completed: true }] }] });
const agregarRemo = async (historia) => {
  const { db } = await import('../src/db/database.js');
  if (historia.length) await db.history.bulkAdd(historia);
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  fireEvent.click(await screen.findByText('Entrenamiento Libre'));
  fireEvent.click(await screen.findByText('+ Ejercicio'));
  fireEvent.change(await screen.findByPlaceholderText('Buscar ejercicio...'), { target: { value: 'Remo Mancuerna' } });
  fireEvent.click(await screen.findByText('Remo Mancuerna', { selector: 'span, div, p, button' }));
  const { useSessionStore } = await import('../src/stores/sessionStore.js');
  await waitFor(() => expect(useSessionStore.getState().session.exercises.some((e) => e.name === 'Remo Mancuerna')).toBe(true));
  return useSessionStore.getState().session.exercises.find((e) => e.name === 'Remo Mancuerna');
};

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

describe('agregar un ejercicio (selector → defaultImplement)', () => {
  it('el último Remo guardado como peso corporal NO manda: entra con Mancuerna (la ficha)', async () => {
    expect((await agregarRemo([remo('bodyweight', '04')])).equipment).toBe('dumbbell');
  });
  it('entre varios usados gana el más reciente que la variante sí ofrece', async () => {
    expect((await agregarRemo([remo('dumbbell', '01'), remo('bodyweight', '04')])).equipment).toBe('dumbbell');
  });
  it('sin historial: el de la ficha', async () => {
    expect((await agregarRemo([])).equipment).toBe('dumbbell');
  });
});
