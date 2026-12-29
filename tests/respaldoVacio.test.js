// @vitest-environment jsdom
// Nunca se sube a Drive un respaldo vacío: la rotación deja el más nuevo de cada día y borraría el bueno. Drive es un fetch doble. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, renderHook } from '@testing-library/react';

let DataBackupTab; let ConfirmProvider; let useAutoBackup; let useDriveRetry; let repo; let db; let svc; let createBackup;
const res = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) });
const HOY = new Date().toISOString();
const BUENO = { id: 'bueno', name: 'iron-cmdr-backup-bueno.json', createdTime: new Date(Date.parse(HOY) - 1000).toISOString() };
const calls = () => globalThis.fetch.mock.calls.map(([url, o]) => `${o?.method || 'GET'} ${url}`);
const uploads = () => calls().filter((c) => c.startsWith('POST') && c.includes('/upload/'));
const deletes = () => calls().filter((c) => c.startsWith('DELETE'));
const ANTES = '2026-01-01T00:00:00.000Z';

beforeAll(async () => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client');
  DataBackupTab = (await import('../src/components/DataBackupTab.jsx')).default;
  ({ ConfirmProvider } = await import('../src/components/ui/ConfirmDialog.jsx'));
  ({ useAutoBackup } = await import('../src/hooks/useAutoBackup.js'));
  ({ useDriveRetry } = await import('../src/hooks/useDriveRetry.js'));
  ({ createBackup } = await import('../src/services/backupService.js'));
  repo = await import('../src/db/repository.js');
  svc = await import('../src/services/googleDriveService.js');
  ({ db } = await import('../src/db/database.js'));
});
beforeEach(async () => {
  cleanup(); window.google = { accounts: { oauth2: { initTokenClient: vi.fn((cfg) => ({ requestAccessToken: () => cfg.callback({ access_token: 'tok', expires_in: 3600 }) })), revoke: vi.fn() } } };
  await Promise.all(db.tables.map((t) => t.clear()));
  await repo.setSetting('googleToken', { access_token: 'tok', expiresAt: Date.now() + 3600_000, email: null });
  await repo.setSetting('googleFolderId', 'carpeta');
  await repo.setSetting('lastBackupDate', ANTES);
  globalThis.fetch = vi.fn(async (url, o) => (o?.method === 'POST' ? res({ id: 'nuevo' }) : res({ files: [{ id: 'nuevo', createdTime: HOY }, BUENO] })));
});
afterEach(async () => { await new Promise((r) => setTimeout(r, 60)); });

const conSesion = () => db.history.add({ id: 's1', historyId: 's1', name: 'LEGS', completedAt: HOY, exercises: [] });
const conPlantilla = () => db.routines.put({ routineId: 'r1', id: 'r1', name: 'LEGS', exercises: [] });
const ultimo = () => repo.getSetting('lastBackupDate');

describe('performDriveBackup', () => {
  it('sin sesiones ni plantillas: no toca Drive, no rota y no cambia el último respaldo', async () => {
    await db.customExercises.add({ name: 'Invento' });
    expect(await svc.performDriveBackup(await createBackup())).toBeNull();
    expect(calls()).toEqual([]); expect(await ultimo()).toBe(ANTES);
  });

  it.each([['solo sesiones', () => conSesion()], ['solo plantillas', () => conPlantilla()]])('con %s: sube, rota y anota, como siempre', async (_n, sembrar) => {
    await sembrar();
    expect((await svc.performDriveBackup(await createBackup())).id).toBe('nuevo');
    expect(uploads()).toHaveLength(1); expect(deletes()).toEqual([expect.stringContaining('/files/bueno')]); // el mismo día queda el más nuevo
    expect(await ultimo()).not.toBe(ANTES);
  });
});

describe('automático al abrir', () => {
  it('vacío: nada', async () => {
    renderHook(() => useAutoBackup(false)); await new Promise((r) => setTimeout(r, 150));
    expect(calls()).toEqual([]); expect(await ultimo()).toBe(ANTES);
  });
  it('con datos: sube', async () => {
    await conSesion(); renderHook(() => useAutoBackup(false));
    await waitFor(() => expect(uploads()).toHaveLength(1));
  });
});

describe('botón manual de Ajustes (los dos diseños usan este panel)', () => {
  const tocar = async () => {
    const showNotify = vi.fn();
    render(h(ConfirmProvider, null, h(DataBackupTab, { showNotify, onGoToHistory: () => {} })));
    fireEvent.click(await screen.findByRole('button', { name: 'Respaldar ahora' }));
    return showNotify;
  };
  it('vacío: avisa «No hay datos que respaldar» y no sube', async () => {
    const n = await tocar();
    await waitFor(() => expect(n).toHaveBeenCalledWith('No hay datos que respaldar', 'info'));
    expect(uploads()).toEqual([]); expect(deletes()).toEqual([]); expect(await ultimo()).toBe(ANTES);
  });
  it('con datos: sube y lo dice', async () => {
    await conSesion(); const n = await tocar();
    await waitFor(() => expect(n).toHaveBeenCalledWith('Respaldo subido a Drive', 'success'));
    expect(uploads()).toHaveLength(1);
  });
});

describe('«Respaldar en Drive» tras la sesión', () => {
  it('si ya no queda nada, no dice que respaldó', async () => {
    const { result } = renderHook(() => useDriveRetry(true));
    await result.current.backup();
    await waitFor(() => expect(result.current.phase).toBe('error'));
    expect(result.current.error).toBe('No hay datos que respaldar'); expect(uploads()).toEqual([]);
  });
});
