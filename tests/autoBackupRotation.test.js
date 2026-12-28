// @vitest-environment jsdom
// Respaldos automáticos: rotación POR TIPO (últimos 7 de cierre de sesión y últimos 7 de "antes de un cambio"), una sola lista por fecha.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { db } from '../src/db/database.js';
import { createAutoBackup, listAutoBackups, autoBackupGroup } from '../src/services/backupService.js';

vi.mock('../src/services/googleDriveService.js', async (orig) => ({ ...(await orig()), isSignedIn: async () => false }));
beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())); vi.useRealTimers(); });
const wait = () => new Promise((r) => setTimeout(r, 3)); // createdAt distinto en cada uno
const make = async (trigger, n) => { for (let i = 0; i < n; i++) { await createAutoBackup(trigger); await wait(); } };
const triggers = async () => (await listAutoBackups()).map((b) => b.trigger);

describe('rotación por tipo', () => {
  it('el grupo: session-completed es "de sesión", pre-restore va aparte y el resto (pre-*, manual…) es "pre"', () => {
    expect(autoBackupGroup('session-completed')).toBe('session');
    expect(autoBackupGroup('pre-restore')).toBe('restore');
    for (const t of ['pre-block-close', 'pre-review-trim-name', 'manual', undefined]) expect(autoBackupGroup(t)).toBe('pre');
  });
  it('7 de cierre de sesión y 7 previos conviven (14 en total) y el más viejo de cada grupo es el que sale', async () => {
    await make('session-completed', 9); await make('pre-block-close', 9);
    const t = await triggers();
    expect(t.filter((x) => x === 'session-completed')).toHaveLength(7);
    expect(t.filter((x) => x === 'pre-block-close')).toHaveLength(7);
    expect(t).toHaveLength(14);
  });
  it('una ráfaga de respaldos previos NO saca los de cierre de sesión (antes sí: la rotación era una sola de 7)', async () => {
    await make('session-completed', 3); const before = (await listAutoBackups()).map((b) => b.id).sort();
    await make('pre-review-trim-name', 20);
    const after = await listAutoBackups();
    expect(after.filter((b) => b.trigger === 'session-completed').map((b) => b.id).sort()).toEqual(before);
    expect(after.filter((b) => b.trigger !== 'session-completed')).toHaveLength(7);
  });
  it('y al revés: cerrar muchas sesiones no saca los previos a un cambio', async () => {
    await make('pre-routine-dedupe', 2); await make('session-completed', 15);
    const t = await triggers();
    expect(t.filter((x) => x === 'pre-routine-dedupe')).toHaveLength(2);
    expect(t.filter((x) => x === 'session-completed')).toHaveLength(7);
  });
  it('los previos de distinto tipo comparten el mismo grupo: salen los 7 más nuevos entre todos', async () => {
    await make('pre-block-close', 4); await make('pre-taxonomia-v1', 4);
    const t = await triggers();
    expect(t).toHaveLength(7);
    expect(t.filter((x) => x === 'pre-taxonomia-v1')).toHaveLength(4); expect(t.filter((x) => x === 'pre-block-close')).toHaveLength(3);
  });
  it('la lista es una sola, ordenada por fecha (más nueva primero), mezclando los dos grupos', async () => {
    await make('session-completed', 1); await make('pre-restore', 1); await make('session-completed', 1); await make('pre-restore', 1);
    const list = await listAutoBackups();
    expect(list.map((b) => b.trigger)).toEqual(['pre-restore', 'session-completed', 'pre-restore', 'session-completed']);
    const dates = list.map((b) => b.createdAt); expect([...dates].sort().reverse()).toEqual(dates);
  });
});
