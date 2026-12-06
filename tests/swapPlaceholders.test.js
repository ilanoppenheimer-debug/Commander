// @vitest-environment jsdom
// Caso real (sesión DL del 4-dic): Dominadas (plantilla importada: PC+12.5×5 @7 escrito en las casillas, chip Coach, Objetivo) → se cambia a
// Remo Mancuerna tocando el nombre. Los 12.5 × 5 @7 eran VALORES (texto blanco), no placeholders (gris cursiva). Después del cambio los
// placeholders salen del último Remo Mancuerna del historial (o quedan vacíos si no hay), nunca del plan del original.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
afterEach(async () => {
  cleanup();
  const { db } = await import('../src/db/database.js');
  await Promise.all(db.tables.map((t) => t.clear()));
  const { cancelPendingSessionPersist, useSessionStore } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

const planned = { weight: 'PC+12.5', reps: '5', rpeText: '7' };
const dominadas = () => ({
  id: 'ex-dom', name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary', restSeconds: 120,
  notes: 'Controla la bajada', decisionAdaptativa: ['Si sube fácil, +2.5'],
  sets: [1, 2, 3].map((i) => ({ id: `s${i}`, type: 'normal', weight: '12.5', reps: '5', rpe: '7', completed: false, notes: '', planned, plannedRpe: '7' })),
});
const seed = async ({ conHistorial }) => {
  const { db } = await import('../src/db/database.js');
  const { setSetting } = await import('../src/db/repository.js');
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  if (conHistorial) {
    await db.history.add({ historyId: 'h-remo', name: 'DL', completedAt: '2026-11-27T15:00:00Z', exercises: [
      { id: 'e', name: 'Remo Mancuerna', equipment: 'dumbbell', tag: 'secondary', sets: [{ id: 'a', type: 'normal', weight: '50', reps: '10', rpe: '7', completed: true }] } ] });
  }
  useSessionStore.getState().startSession({ id: 'r-dl', name: 'DL', isImported: true, exercises: [dominadas()] }); // como al iniciar desde la plantilla
  const session = useSessionStore.getState().session;
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
  await setSetting('activeSession', session);
};
const mount = async () => {
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  await screen.findByText('Dominadas');
};
// Celdas de las series: valores reales (texto blanco) y placeholders (gris cursiva).
const reales = () => [...document.querySelectorAll('span.text-slate-100')].map((e) => e.textContent.trim());
const grises = () => [...document.querySelectorAll('span.italic')].map((e) => e.textContent.trim()).filter((t) => /^[\d.,@]+$/.test(t)); // solo números (hay otras etiquetas en cursiva)
const cambiarA = async (nombre) => {
  fireEvent.click(screen.getByTitle('Cambiar Ejercicio'));
  fireEvent.change(await screen.findByPlaceholderText('Buscar ejercicio...'), { target: { value: nombre } });
  fireEvent.click(await screen.findByText(nombre, { selector: 'span, div, p, button' }));
};

describe('Dominadas → Remo Mancuerna (caso real)', () => {
  it('antes: 12.5 × 5 @7 son VALORES en las casillas (blancos, no grises) y el chip Coach está', async () => {
    await seed({ conHistorial: true }); await mount();
    expect(reales()).toEqual(expect.arrayContaining(['12.5', '5', '@7']));
    expect(screen.getByLabelText('Texto del Coach')).toBeTruthy();
  });

  it('con historial de Remo: los 12.5 × 5 @7 desaparecen, sin chip Coach, implemento Mancuerna, y la serie 1 sugiere el último Remo (50 × 10) en gris', async () => {
    await seed({ conHistorial: true }); await mount();
    await cambiarA('Remo Mancuerna');
    await waitFor(() => expect(screen.getByTitle('Cambiar Ejercicio').textContent).toContain('Remo Mancuerna'));
    expect(reales()).not.toContain('12.5');
    expect(screen.queryByLabelText('Texto del Coach')).toBeNull();
    expect(screen.queryByText(/Controla la bajada/)).toBeNull();
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    const ex = useSessionStore.getState().session.exercises[0];
    expect(ex).toMatchObject({ name: 'Remo Mancuerna', equipment: 'dumbbell', notes: '', decisionAdaptativa: null, restSeconds: 120 });
    expect(ex.replacedFrom).toMatchObject({ name: 'Dominadas', equipment: 'bodyweight' });
    for (const s of ex.sets) { expect(s.planned).toBeUndefined(); expect([s.weight, s.reps, s.rpe]).toEqual(['', '', '']); }
    await waitFor(() => expect(grises()).toEqual(expect.arrayContaining(['50', '10'])));
    expect(grises()).not.toContain('12.5');
    expect(screen.getByText(/Top Previo: 50kg x 10/)).toBeTruthy();
  });

  it('sin historial de Remo: las casillas quedan vacías (nada en gris) y no hay rastro del plan', async () => {
    await seed({ conHistorial: false }); await mount();
    await cambiarA('Remo Mancuerna');
    await waitFor(() => expect(screen.getByTitle('Cambiar Ejercicio').textContent).toContain('Remo Mancuerna'));
    expect(grises()).toEqual([]);
    expect(reales()).not.toContain('12.5');
    expect(screen.queryByText(/Top Previo/)).toBeNull();
  });

  it('al volver a Dominadas vuelve todo lo de antes: 12.5 × 5 @7, chip Coach y el implemento', async () => {
    await seed({ conHistorial: true }); await mount();
    await cambiarA('Remo Mancuerna');
    await waitFor(() => expect(screen.queryByLabelText('Texto del Coach')).toBeNull());
    await cambiarA('Dominadas');
    await waitFor(() => expect(screen.getByLabelText('Texto del Coach')).toBeTruthy());
    expect(reales()).toEqual(expect.arrayContaining(['12.5', '5', '@7']));
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    const ex = useSessionStore.getState().session.exercises[0];
    expect(ex).toMatchObject({ name: 'Dominadas', equipment: 'bodyweight', notes: 'Controla la bajada' });
    expect(ex.replacedFrom).toBeUndefined();
    expect(ex.sets[0].planned).toEqual(planned);
  });
});
