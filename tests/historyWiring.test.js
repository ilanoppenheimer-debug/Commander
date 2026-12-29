// @vitest-environment jsdom
// E5: cableado App → HistoryTab. La pestaña solo se monta cuando Historial es la activa, y los filtros viven en App.
import 'fake-indexeddb/auto';
import { beforeEach, it, expect, beforeAll, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
beforeEach(async () => { await (await import('../src/db/database.js')).db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito
afterEach(async () => { cleanup(); const { db } = await import('../src/db/database.js'); await Promise.all(db.tables.map((t) => t.clear())); });
const mount = async () => { render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 }); };

it('Historial solo existe en su pestaña y vuelve con los filtros que dejó', async () => {
  const { db } = await import('../src/db/database.js');
  await db.history.bulkAdd([{ historyId: 'a', name: 'LEGS', completedAt: '2026-11-20T10:00:00Z', exercises: [] }, { historyId: 'b', name: 'TORSO', completedAt: '2026-11-21T10:00:00Z', exercises: [] }]);
  await mount();
  expect(screen.queryByPlaceholderText('Buscar sesión...')).toBeNull(); // arranca en Rutinas
  fireEvent.click(screen.getByRole('button', { name: /^Historial$/i }));
  fireEvent.change(await screen.findByPlaceholderText('Buscar sesión...'), { target: { value: 'torso' } });
  fireEvent.click(screen.getByRole('button', { name: /^Rutinas$/i }));
  expect(screen.queryByPlaceholderText('Buscar sesión...')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /^Historial$/i }));
  expect(screen.getByPlaceholderText('Buscar sesión...').value).toBe('torso'); // el filtro vive en App
});

it('la tarjeta de Historial lleva la fase del bloque que App le pasa (blocksById)', async () => {
  const { db } = await import('../src/db/database.js');
  await db.blocks.add({ id: 'blk1', name: 'Bloque X', status: 'active', fase: 'intensificacion_pura', startedAt: '2026-11-01T00:00:00Z' });
  await db.history.add({ historyId: 'a', name: 'LEGS', completedAt: '2026-11-20T10:00:00Z', blockIds: ['blk1'], exercises: [] });
  await mount();
  fireEvent.click(screen.getByRole('button', { name: /^Historial$/i }));
  expect(await screen.findByText(/· intensificacion pura/)).toBeTruthy();
});
