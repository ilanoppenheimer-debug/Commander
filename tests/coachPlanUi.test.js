// @vitest-environment jsdom
// «Objetivo ▸» (sesión activa) lee el plan del EJERCICIO: sigue mostrándose aunque las series reales ya no traigan `planned`
// (borradas y recreadas en el gym). Mismo camino que el teléfono: plantilla importada, "Iniciar" desde la UI.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { parseRoutineMarkdown } from '../src/utils/routineImport/parser.js';
import { convertImportedToRoutine } from '../src/utils/routineImport/converter.js';
import { routineMd, exBlock } from './fixtures/builders.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
afterEach(async () => {
  cleanup();
  const { db } = await import('../src/db/database.js');
  await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, encendido a propósito
  const { cancelPendingSessionPersist, useSessionStore } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

it('«Objetivo ▸» muestra el plan del Coach aunque las series ya no traigan `planned`', async () => {
  const { db } = await import('../src/db/database.js');
  const { useSessionStore } = await import('../src/stores/sessionStore.js');
  const md = routineMd({ header: 'nombre: TORSO\nfecha: 2026-12-14', exercises: [
    exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'descanso: 120s'], rows: [['top', '100', '3', '8', '120s'], ['back', '94', '5', '8', '120s'], ['back', '94', '5', '8', '120s']] }),
  ] });
  const parsed = parseRoutineMarkdown(md); expect(parsed.success).toBe(true);
  const r = await convertImportedToRoutine(parsed.routine, {}, {}, 'new', {});
  await db.routines.add({ ...r, routineId: r.id });
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (!screen.queryAllByTitle('Iniciar').length) fireEvent.click(await screen.findByText(/Mis plantillas/));
  fireEvent.click((await screen.findAllByTitle('Iniciar'))[0]);
  await screen.findAllByTitle('Cambiar ejercicio');
  // las series pierden su plan (como si se hubieran borrado y recreado); el del ejercicio queda
  useSessionStore.getState().updateSession((s) => ({ ...s, exercises: s.exercises.map((e) => ({ ...e, sets: e.sets.map(({ planned: _p, plannedRpe: _r, ...x }) => x) })) }));
  const chip = await screen.findByLabelText('Objetivo por serie');
  fireEvent.click(chip);
  expect(await screen.findByText('100×3 @8')).toBeTruthy();
  expect(screen.getByText('94×5 @8')).toBeTruthy();
});
