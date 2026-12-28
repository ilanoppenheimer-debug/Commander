// @vitest-environment jsdom
// Zona 11 · §1-2: Progreso entra a la barra y Bloques sale. No hay valores nuevos en activeTab ni historyMode. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import App from '../src/App.jsx';
import { db } from '../src/db/database.js';
import { getSetting, setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import { useDesignStore } from '../src/stores/designStore.js';

const click = (el) => fireEvent.click(el);
const nav = () => screen.getAllByRole('navigation').at(-1);
const tab = (name) => within(nav()).getByRole('button', { name });
const titulo = () => screen.queryByRole('heading', { level: 1 })?.textContent ?? null;
const montar = async (settings = {}) => {
  await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
  for (const [k, v] of Object.entries({ newDesign: true, ...settings })) await setSetting(k, v);
  useDesignStore.setState({ newDesign: false }); sessions.useSessionStore.setState({ session: null, lastDeleted: null });
  render(h(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  await waitFor(() => expect(useDesignStore.getState().newDesign).toBe(settings.newDesign ?? true));
};
const guardado = async (tabName, mode) => {
  await waitFor(async () => { expect(await getSetting('activeTab')).toBe(tabName); expect(await getSetting('historyMode')).toBe(mode); });
};
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('barra de la zona 11', () => {
  it('Ahora · Historial · centro · Progreso · Calculadora; Historial y Progreso son los dos modos de `history`', async () => {
    await montar();
    expect(within(nav()).getAllByRole('button').map((b) => b.getAttribute('aria-label')).slice(0, 4)).toEqual(['Ahora', 'Historial', 'Progreso', 'Calculadora']);
    click(tab('Progreso'));
    expect(titulo()).toBe('Progreso'); expect(tab('Progreso').getAttribute('aria-current')).toBe('page'); expect(tab('Historial').getAttribute('aria-current')).toBeNull();
    expect(screen.queryByRole('tablist')).toBeNull();
    await guardado('history', 'stats');
    click(tab('Historial'));
    expect(titulo()).toBe('Historial'); expect(tab('Historial').getAttribute('aria-current')).toBe('page');
    await guardado('history', 'log');
  });

  it('con `blocks` guardado se abre «Ahora», y queda guardado `routines`', async () => {
    await montar({ activeTab: 'blocks' });
    await waitFor(() => expect(tab('Ahora').getAttribute('aria-current')).toBe('page'));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('IRON');
    expect(screen.queryByText('Bloques activos')).toBeNull();
    await waitFor(async () => expect(await getSetting('activeTab')).toBe('routines'));
  });

  it('de Progreso al diseño viejo y de vuelta: nunca queda la pantalla vacía', async () => {
    await montar();
    click(tab('Progreso'));
    act(() => { useDesignStore.setState({ newDesign: false }); });
    expect(screen.getByRole('button', { name: 'Tendencias' }).className).toContain('bg-purple-600');
    click(screen.getByRole('button', { name: /Bloques/ }));
    expect(await screen.findByText('Bloques activos')).toBeTruthy();
    act(() => { useDesignStore.setState({ newDesign: true }); });
    expect(screen.queryByText('Bloques activos')).toBeNull();
    expect(tab('Ahora').getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('IRON');
  });

  it('en el diseño viejo `blocks` sigue siendo una pestaña', async () => {
    await montar({ newDesign: false, activeTab: 'blocks' });
    expect(await screen.findByText('Bloques activos')).toBeTruthy();
  });

  it('«ver en Historial» desde Ajustes cae en Historial aunque lo último mirado haya sido Progreso', async () => {
    // El callback es el de App: se toma del panel de datos.
    await montar({ historyMode: 'stats' });
    await db.history.add({ historyId: 'x', name: 'VACÍA', completedAt: '2026-12-01T10:00:00Z', exercises: [] });
    click(screen.getByRole('button', { name: 'Configuración' }));
    click(await screen.findByRole('button', { name: /^Datos/ }));
    click(await screen.findByRole('button', { name: /Mantenimiento/ }));
    click(await screen.findByRole('button', { name: /Revisar ahora/ }));
    await screen.findByTestId('review-summary');
    const grupo = within(screen.getByTestId("review-group-empty-sessions"));
    click(grupo.getByRole('button')); click(grupo.getByText('Ir al Historial'));
    expect(titulo()).toBe('Historial');
    await guardado('history', 'log');
  });
});
