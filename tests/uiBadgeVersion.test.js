// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { db } from '../src/db/database.js';
import { BlockEditModal } from '../src/components/blocks/BlockEditModal.jsx';
import DataBackupTab from '../src/components/DataBackupTab.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { BLOCK_STATUS_LABELS, blockStatusLabel } from '../src/constants/blockTemplates.js';

// Estado del bloque: el valor guardado sigue en inglés; en pantalla va un mapa en español (nunca el valor crudo).
const base = { id: 'b1', name: 'Bloque X', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: null };
const mount = (status) => render(h(ConfirmProvider, null, h(BlockEditModal, { block: { ...base, status }, sessionsLogged: 0, onClose: () => {}, onUpdated: () => {} })));
beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.resetModules(); });

describe('badge de estado del bloque', () => {
  it('el mapa cubre los cinco estados guardados', () => {
    expect(BLOCK_STATUS_LABELS).toEqual({ draft: 'Borrador', active: 'Activo', paused: 'Pausado', completed: 'Completado', archived: 'Archivado' });
    expect(blockStatusLabel('algo-raro')).toBe('—');   // un valor desconocido nunca se pinta crudo
  });
  for (const [status, label] of Object.entries({ draft: 'Borrador', active: 'Activo', paused: 'Pausado', completed: 'Completado', archived: 'Archivado' })) {
    it(`${status} → «${label}» y no el valor guardado`, () => {
      mount(status);
      expect(screen.getByText(label)).toBeTruthy();
      expect(screen.queryByText(new RegExp(`^${status}$`, 'i'))).toBeNull();
    });
  }
  it('los chips de tipo del editor salen en español', () => {
    mount('draft');
    for (const t of ['Principal', 'Secundario', 'Accesorio', 'Aislamiento', 'Acondicionamiento']) expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    for (const t of ['Main Lift', 'Secondary', 'Accessory', 'Isolation', 'Conditioning']) expect(screen.queryByText(t)).toBeNull();
  });
});

describe('versión visible en Ajustes → Datos', () => {
  it('sin commit inyectado (local y tests) dice «dev»', async () => {
    render(h(ConfirmProvider, null, h(DataBackupTab, { showNotify: () => {}, onGoToHistory: () => {} })));
    expect((await screen.findByTestId('app-version')).textContent).toBe('Versión dev');
  });
  it('con el commit corto inyectado por el build lo muestra', async () => {
    vi.stubGlobal('__APP_COMMIT__', 'abc1234');
    vi.resetModules();
    const { default: Tab } = await import('../src/components/DataBackupTab.jsx');
    const { ConfirmProvider: CP } = await import('../src/components/ui/ConfirmDialog.jsx');
    render(h(CP, null, h(Tab, { showNotify: () => {}, onGoToHistory: () => {} })));
    expect((await screen.findByTestId('app-version')).textContent).toBe('Versión abc1234');
  });
});
