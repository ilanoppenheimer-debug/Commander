// @vitest-environment jsdom
// E3: el cableado App → Ajustes → Datos. DataBackupTab se reemplaza por un doble que captura las props que App le pasa
// (el flujo real, importar un CSV de Strong, no hace falta para probar que el callback hace lo correcto).
import 'fake-indexeddb/auto';
import { it, expect, beforeAll, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react';

const captured = vi.hoisted(() => ({ props: null }));
vi.mock('../src/components/DataBackupTab', () => ({ default: (props) => { captured.props = props; return null; } }));

afterEach(() => { cleanup(); captured.props = null; });
let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
const open = async () => {
  await (await import('../src/db/database.js')).db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, a propósito
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  fireEvent.click(screen.getByTitle(/Configuraci/i));
  fireEvent.click(await screen.findByRole('button', { name: 'Datos' }));
  await waitFor(() => expect(captured.props).toBeTruthy());
};

it('onGoToHistory de Datos cierra Ajustes y lleva a Historial', async () => {
  await open();
  expect(screen.queryByText(/Sin sesiones registradas/)).toBeNull();
  act(() => captured.props.onGoToHistory());
  await waitFor(() => expect(screen.queryByText('Configuración')).toBeNull());
  expect(screen.getByText(/Sin sesiones registradas/)).toBeTruthy();
});

it('showNotify de Datos muestra el aviso de App', async () => {
  await open();
  act(() => captured.props.showNotify('Respaldo listo', 'success'));
  expect(await screen.findByText('Respaldo listo')).toBeTruthy();
});
