// @vitest-environment jsdom
// PR A "Papelera de bloques": kind:'block' (vuelve SIEMPRE como borrador; id nuevo si está tomado) y smartDeleteBlock por la
// Papelera, con la lista de plantillas que referencian el bloque. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { db } from '../src/db/database.js';
import { trashBlock, getTrash, restoreTrashItem, purgeExpiredTrash, emptyTrash } from '../src/db/trash.js';
import { smartDeleteBlock, previewBlockDelete } from '../src/db/blocks.js';
import { routinesReferencingBlock, planBlockRestore } from '../src/utils/trash.js';
import { createBackup, restoreFromBackup } from '../src/services/backupService.js';
import TrashPanel from '../src/components/TrashPanel.jsx';
import { BlockEditModal } from '../src/components/blocks/BlockEditModal.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';

vi.mock('../src/services/googleDriveService.js', async (orig) => ({ ...(await orig()), isSignedIn: async () => false }));

const ago = (d) => new Date(Date.now() - d * 86400000).toISOString();
const BLOCK = { id: 'b1', name: 'Bloque 2A (repetido)', coachId: 'c2a', type: 'custom', appliesTo: ['main_lift'], color: '#f59e0b', status: 'draft', createdAt: '2026-11-01T00:00:00Z' };
const clear = () => Promise.all([db.history.clear(), db.routines.clear(), db.trash.clear(), db.blocks.clear(), db.backups.clear(), db.settings.clear()]);
beforeEach(clear);
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('utilidades puras', () => {
  it('routinesReferencingBlock: blockId o archivedByBlockId; no las de otro bloque ni sin bloque', () => {
    const rs = [{ name: 'A', blockId: 'b1' }, { name: 'B', archivedByBlockId: 'b1' }, { name: 'C', blockId: 'b2' }, { name: 'D' }, null];
    expect(routinesReferencingBlock(rs, 'b1').map((r) => r.name)).toEqual(['A', 'B']);
    expect(routinesReferencingBlock(rs, undefined)).toEqual([]);
    expect(routinesReferencingBlock(undefined, 'b1')).toEqual([]);
  });
  it('planBlockRestore: id libre se conserva; tomado o ausente → id nuevo; siempre borrador, sin fechas de inicio/cierre', () => {
    const mk = () => 'NUEVO';
    const free = planBlockRestore({ ...BLOCK, status: 'active', startedAt: 'x', completedAt: 'y' }, new Set(['otro']), mk);
    expect(free).toEqual({ row: { ...BLOCK, status: 'draft' }, idChanged: false });
    expect(planBlockRestore(BLOCK, new Set(['b1']), mk)).toMatchObject({ row: { id: 'NUEVO', status: 'draft', name: BLOCK.name }, idChanged: true });
    expect(planBlockRestore({ name: 'sin id' }, [], mk).row.id).toBe('NUEVO');
  });
});

describe('trashBlock / restoreTrashItem (kind:"block")', () => {
  it('mueve la fila a la Papelera por id (sale de blocks) con nombre y fecha', async () => {
    await db.blocks.bulkPut([BLOCK, { ...BLOCK, id: 'b2', name: 'Otro' }]);
    expect(await trashBlock('b1')).toBe(true);
    expect((await db.blocks.toArray()).map((b) => b.id)).toEqual(['b2']);
    const t = await getTrash();
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ kind: 'block', name: 'Bloque 2A (repetido)', data: BLOCK });
    expect(Date.parse(t[0].deletedAt)).toBeGreaterThan(Date.now() - 5000);
    expect(await trashBlock('no-existe')).toBe(false);
  });
  it('restaurar con el id libre: vuelve con su id, como borrador, y sale de la Papelera', async () => {
    await db.blocks.put(BLOCK); await trashBlock('b1');
    const r = await restoreTrashItem((await getTrash())[0].id);
    expect(r).toMatchObject({ ok: true, kind: 'block', restoredAsDraft: true, idChanged: false, archivedReason: null });
    expect(await db.blocks.get('b1')).toEqual(BLOCK);
    expect(await db.trash.count()).toBe(0);
  });
  it('restaurar con el id tomado: entra con id NUEVO, el bloque que ocupaba el id no se toca', async () => {
    await db.blocks.put(BLOCK); await trashBlock('b1');
    await db.blocks.put({ ...BLOCK, name: 'Otro bloque, mismo id', status: 'active' });
    const r = await restoreTrashItem((await getTrash())[0].id);
    expect(r).toMatchObject({ ok: true, idChanged: true });
    const rows = await db.blocks.toArray();
    expect(rows).toHaveLength(2);
    expect(rows.find((b) => b.id === 'b1')).toMatchObject({ name: 'Otro bloque, mismo id', status: 'active' });
    const nuevo = rows.find((b) => b.id !== 'b1');
    expect(nuevo).toMatchObject({ name: 'Bloque 2A (repetido)', status: 'draft' });
    expect(nuevo.id).toMatch(/^blk-\d+-/);
  });
  it('un bloque que estaba ACTIVO al mandarlo a la Papelera vuelve igual como borrador (no pisa al activo de hoy)', async () => {
    await db.blocks.put({ ...BLOCK, status: 'active', startedAt: '2026-11-02T00:00:00Z' }); await trashBlock('b1');
    await restoreTrashItem((await getTrash())[0].id);
    const b = await db.blocks.get('b1');
    expect(b.status).toBe('draft'); expect(b.startedAt).toBeUndefined();
    expect(await db.blocks.where('status').equals('active').count()).toBe(0);
  });
  it('vence a los 30 días como cualquier ítem (con backup previo) y vaciar la Papelera lo incluye', async () => {
    await db.blocks.put(BLOCK); await trashBlock('b1');
    await db.trash.toCollection().modify({ deletedAt: ago(31) });
    expect(await purgeExpiredTrash()).toEqual({ purged: 1 });
    expect(await db.trash.count()).toBe(0);
    await db.blocks.put(BLOCK); await trashBlock('b1');
    expect(await emptyTrash()).toBe(1);
  });
  it('un bloque en la Papelera viaja en el respaldo y vuelve al restaurarlo', async () => {
    await db.blocks.put(BLOCK); await trashBlock('b1');
    const backup = await createBackup();
    await clear();
    await restoreFromBackup(backup);
    expect((await getTrash())[0]).toMatchObject({ kind: 'block', name: BLOCK.name });
    await restoreTrashItem((await getTrash())[0].id);
    expect((await db.blocks.get('b1')).status).toBe('draft');
  });
});

describe('smartDeleteBlock', () => {
  it('borrador sin sesiones → Papelera (ya no se borra para siempre), con las plantillas que lo referencian', async () => {
    await db.blocks.put(BLOCK);
    await db.routines.bulkAdd([
      { routineId: 'r1', id: 'r1', name: 'Pierna A', blockId: 'b1', exercises: [] },
      { routineId: 'r2', id: 'r2', name: 'Pierna B', archivedByBlockId: 'b1', archived: true, exercises: [] },
      { routineId: 'r3', id: 'r3', name: 'Ajena', blockId: 'b9', exercises: [] },
    ]);
    const res = await smartDeleteBlock('b1');
    expect(res).toEqual({ action: 'trashed', routines: ['Pierna A', 'Pierna B'] });
    expect(await db.blocks.get('b1')).toBeUndefined();
    expect((await getTrash())[0]).toMatchObject({ kind: 'block', name: BLOCK.name });
    expect(await db.routines.count()).toBe(3); // no se toca ninguna plantilla
  });
  it('pausado sin sesiones también va a la Papelera', async () => {
    await db.blocks.put({ ...BLOCK, status: 'paused' });
    expect((await smartDeleteBlock('b1')).action).toBe('trashed');
    expect(await db.trash.count()).toBe(1);
  });
  it('con sesiones → se archiva, NO va a la Papelera', async () => {
    await db.blocks.put({ ...BLOCK, status: 'active' });
    await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-02T00:00:00Z', blockIds: ['b1'], exercises: [] });
    expect(await smartDeleteBlock('b1')).toEqual({ action: 'archived' });
    expect((await db.blocks.get('b1')).status).toBe('archived');
    expect(await db.trash.count()).toBe(0);
  });
  it('completado (aunque no tenga sesiones) → se archiva', async () => {
    await db.blocks.put({ ...BLOCK, status: 'completed' });
    expect(await smartDeleteBlock('b1')).toEqual({ action: 'archived' });
    expect(await db.trash.count()).toBe(0);
  });
  it('no existe → not-found y no escribe', async () => {
    expect(await smartDeleteBlock('nada')).toEqual({ action: 'not-found' });
    expect(await db.trash.count()).toBe(0);
  });
  it('previewBlockDelete no escribe nada y anuncia la acción', async () => {
    await db.blocks.put(BLOCK);
    await db.routines.add({ routineId: 'r1', id: 'r1', name: 'Pierna A', blockId: 'b1', exercises: [] });
    expect(await previewBlockDelete('b1')).toEqual({ action: 'trash', routines: ['Pierna A'] });
    expect(await db.blocks.count()).toBe(1); expect(await db.trash.count()).toBe(0);
  });
});

describe('UI', () => {
  const panel = () => { const showNotify = vi.fn(); render(h(ConfirmProvider, null, h(TrashPanel, { showNotify }))); return showNotify; };

  it('Papelera: el bloque aparece con el rótulo "Bloque" y al restaurar avisa que volvió como borrador', async () => {
    await db.blocks.put(BLOCK); await trashBlock('b1');
    const notify = panel();
    const item = await screen.findByTestId('trash-item');
    expect(within(item).getByText('Bloque')).toBeTruthy();
    fireEvent.click(within(item).getByRole('button', { name: /Restaurar/ }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('Bloque restaurado como borrador', 'success'));
    expect((await db.blocks.get('b1')).status).toBe('draft');
  });
  it('Papelera: con id tomado el aviso lo dice', async () => {
    await db.blocks.put(BLOCK); await trashBlock('b1'); await db.blocks.put({ ...BLOCK, name: 'Ocupa' });
    const notify = panel();
    fireEvent.click(await screen.findByRole('button', { name: /Restaurar/ }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('Bloque restaurado como borrador (con id nuevo)', 'success'));
  });

  const modal = (block, sessionsLogged = 0) => { const onUpdated = vi.fn(); render(h(ConfirmProvider, null, h(BlockEditModal, { block, sessionsLogged, onClose: () => {}, onUpdated }))); return onUpdated; };
  it('Eliminar un borrador: el diálogo dice "Papelera", lista las plantillas que lo usan y al confirmar lo manda a la Papelera', async () => {
    await db.blocks.put(BLOCK);
    await db.routines.add({ routineId: 'r1', id: 'r1', name: 'Pierna A', blockId: 'b1', exercises: [] });
    const onUpdated = modal(BLOCK);
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    const d = await screen.findByTestId('confirm-dialog');
    expect(within(d).getByText('¿Mover el bloque a la Papelera?')).toBeTruthy();
    expect(d.textContent).toContain('Puedes recuperarlo 30 días');
    expect(within(d).getByText(/Pierna A/)).toBeTruthy();
    fireEvent.click(within(d).getByRole('button', { name: 'Mover a la Papelera' }));
    await waitFor(() => expect(onUpdated).toHaveBeenCalled());
    expect(await db.blocks.get('b1')).toBeUndefined();
    expect(await db.trash.count()).toBe(1);
  });
  it('sin plantillas que lo usen, el diálogo no lista nada', async () => {
    await db.blocks.put(BLOCK);
    modal(BLOCK);
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    const d = await screen.findByTestId('confirm-dialog');
    expect(d.textContent).not.toContain('quedan sin bloque');
  });
  it('con sesiones sigue siendo "Archivar" (la decisión sale de las sesiones reales, no del prop)', async () => {
    await db.blocks.put({ ...BLOCK, status: 'active' });
    await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-02T00:00:00Z', blockIds: ['b1'], exercises: [] });
    modal({ ...BLOCK, status: 'active' }, 1);
    fireEvent.click(await screen.findByRole('button', { name: 'Archivar' }));
    const d = await screen.findByTestId('confirm-dialog');
    expect(within(d).getByText('¿Archivar el bloque?')).toBeTruthy();
    fireEvent.click(within(d).getByRole('button', { name: 'Archivar' }));
    await waitFor(async () => expect((await db.blocks.get('b1')).status).toBe('archived'));
    expect(await db.trash.count()).toBe(0);
  });
});

describe('Bloques: los borradores se ven (si no, un bloque restaurado de la Papelera quedaría invisible)', () => {
  it('grupo "Borradores" con el bloque restaurado; sin borradores no aparece el grupo', async () => {
    const { BlocksTab } = await import('../src/components/blocks/BlocksTab.jsx');
    render(h(ConfirmProvider, null, h(BlocksTab)));
    await screen.findByText('Bloques activos');
    expect(screen.queryByText('Borradores')).toBeNull();
    cleanup();
    await db.blocks.put(BLOCK); await trashBlock('b1'); await restoreTrashItem((await getTrash())[0].id);
    render(h(ConfirmProvider, null, h(BlocksTab)));
    expect(await screen.findByText('Borradores')).toBeTruthy();
    expect(screen.getByText(BLOCK.name)).toBeTruthy();
  });
});
