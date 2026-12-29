// @vitest-environment jsdom
// Interruptor «Diseño nuevo»: se guarda en Dexie (settings.newDesign), vuelve al reabrir la app, viaja en el respaldo
// y se restaura desde él, y pone/quita data-design="new" en <html>.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act, within } from '@testing-library/react';

let App; let db; let getSetting; let setSetting; let createBackup; let restoreFromBackup; let useDesignStore;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx'));
  ({ db } = await import('../src/db/database.js'));
  ({ getSetting, setSetting } = await import('../src/db/repository.js'));
  ({ createBackup, restoreFromBackup } = await import('../src/services/backupService.js'));
  ({ useDesignStore } = await import('../src/stores/designStore.js'));
});
beforeEach(async () => {
  cleanup(); await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
  useDesignStore.setState({ newDesign: false }); delete document.documentElement.dataset.design;
});
afterEach(() => { cleanup(); });

const mount = async () => { render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 }); };
const openSettings = async () => { fireEvent.click(screen.getByTitle(/Configuraci/i)); await screen.findByText('Configuración'); };
const fila = () => screen.getByRole('button', { name: 'Volver al diseño anterior' });
const openMas = async () => { fireEvent.click(await screen.findByRole('button', { name: 'Más' })); await screen.findByRole('button', { name: 'Volver al diseño anterior' }); };
const sw = () => screen.getByRole('switch', { name: 'Diseño nuevo' });
const design = () => document.documentElement.dataset.design;

describe('interruptor «Diseño nuevo»', () => {
  it('guardado en apagado: sin data-design y con el texto corto en Ajustes → Apariencia', async () => {
    await setSetting('newDesign', false); await mount(); await openSettings();
    expect(screen.getByText('Diseño nuevo', { selector: 'div' })).toBeTruthy();
    expect(screen.getByText('Puedes volver al anterior cuando quieras.')).toBeTruthy();
    expect(sw().getAttribute('aria-checked')).toBe('false');
    expect(design()).toBeUndefined();
  });

  it('encender guarda en Dexie y pone data-design="new"; volver al anterior lo quita y guarda false', async () => {
    await setSetting('newDesign', false); await mount(); await openSettings();
    fireEvent.click(sw());
    await waitFor(() => expect(design()).toBe('new'));
    await waitFor(async () => expect(await getSetting('newDesign')).toBe(true));
    await openMas(); // encendido, Ajustes es la pantalla nueva: el interruptor está en «Más»
    expect(screen.queryByRole('switch', { name: 'Diseño nuevo' })).toBeNull();
    fireEvent.click(fila()); fireEvent.click(within(await screen.findByTestId('confirm-dialog')).getByRole('button', { name: 'Volver' }));
    await waitFor(() => expect(design()).toBeUndefined());
    await waitFor(async () => expect(await getSetting('newDesign')).toBe(false));
  });

  it('al reabrir la app el valor guardado se aplica (también el atributo de <html>)', async () => {
    await setSetting('newDesign', true);
    await mount();
    await waitFor(() => expect(design()).toBe('new'));
    fireEvent.click(screen.getByTitle('Ajustes')); await openMas();
    expect(fila()).toBeTruthy();
  });

  it('viaja en el respaldo y se restaura desde él (y un respaldo sin la clave deja el nuevo)', async () => {
    await setSetting('newDesign', true);
    const conClave = await createBackup();
    expect(conClave.data.settings.find((r) => r.key === 'newDesign')?.value).toBe(true);
    await setSetting('newDesign', false);
    await restoreFromBackup(conClave);
    expect(await getSetting('newDesign')).toBe(true);
    // respaldo de antes de este ajuste: restaurar es volver a ese estado → apagado
    await db.settings.delete('newDesign');
    const sinClave = await createBackup();
    expect(sinClave.data.settings.some((r) => r.key === 'newDesign')).toBe(false);
    await setSetting('newDesign', true);
    await restoreFromBackup(sinClave);
    expect(await getSetting('newDesign')).toBeUndefined();
    cleanup(); useDesignStore.setState({ newDesign: false }); await mount(); // como tras la recarga
    await waitFor(() => expect(design()).toBe('new'));
    expect(await getSetting('newDesign')).toBeUndefined();
  });

  it('useNewDesign lo lee cualquier componente sin props', async () => {
    const { useNewDesign } = await import('../src/hooks/useNewDesign.js');
    const Probe = () => React.createElement('span', { 'data-testid': 'p' }, String(useNewDesign()));
    render(React.createElement(Probe));
    expect(screen.getByTestId('p').textContent).toBe('false');
    act(() => { useDesignStore.getState().setNewDesign(true); });
    expect(screen.getByTestId('p').textContent).toBe('true');
  });
});
