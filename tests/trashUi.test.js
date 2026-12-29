// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { db } from '../src/db/database.js';
import TrashPanel from '../src/components/TrashPanel.jsx';
import SessionDetailModal from '../src/components/history/SessionDetailModal.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { trashSession, trashRoutine } from '../src/db/trash.js';
import { useDesignStore } from '../src/stores/designStore.js';

beforeEach(() => { useDesignStore.setState({ newDesign: false }); }); // diseño anterior, encendido a propósito

// Papelera: panel de Ajustes › Datos y borrado de sesiones. Datos sintéticos.
const ex = [{ id: 'e', name: 'Sentadilla', sets: [{ id: 's', type: 'normal', weight: '100', reps: '5', completed: true }] }];
const ago = (d) => new Date(Date.now() - d * 86400000).toISOString();
beforeEach(async () => { await Promise.all([db.history.clear(), db.routines.clear(), db.trash.clear(), db.blocks.clear()]); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const panel = () => { const showNotify = vi.fn(); render(h(ConfirmProvider, null, h(TrashPanel, { showNotify }))); return showNotify; };
const dialog = () => screen.findByTestId('confirm-dialog');

describe('TrashPanel', () => {
  it('vacía: mensaje; con ítems: nombre, tipo y días restantes', async () => {
    panel();
    expect(await screen.findByTestId('trash-empty')).toBeTruthy();
    await db.trash.add({ kind: 'session', deletedAt: ago(10), name: 'LEGS del martes', data: { _id: 1, historyId: 'h', name: 'LEGS del martes', exercises: [] } });
    await db.trash.add({ kind: 'routine', deletedAt: ago(0), name: 'PULL', data: { _id: 2, routineId: 'r', id: 'r', name: 'PULL', exercises: [] } });
    await waitFor(() => expect(screen.getAllByTestId('trash-item')).toHaveLength(2));
    const items = screen.getAllByTestId('trash-item');
    const dias = items.map((i) => within(i).getByTestId('trash-days-left').textContent);
    expect(dias.some((t) => /Quedan 20 días/.test(t))).toBe(true);
    expect(dias.some((t) => /Quedan 30 días/.test(t))).toBe(true);
    expect(screen.getByText('Papelera (2)')).toBeTruthy();
  });

  it('Restaurar sesión → vuelve al historial, sale de la papelera y avisa', async () => {
    const id = await db.history.add({ historyId: 'h', name: 'S1', completedAt: '2026-11-01', exercises: ex });
    await trashSession(id);
    const notify = panel();
    fireEvent.click(await screen.findByRole('button', { name: /Restaurar/ }));
    await waitFor(async () => expect(await db.history.count()).toBe(1));
    await waitFor(() => expect(screen.getByTestId('trash-empty')).toBeTruthy());
    expect(notify).toHaveBeenCalledWith('Sesión restaurada', 'success');
  });

  it('Restaurar plantilla cuyo bloque ya se cerró → vuelve archivada con el aviso del BLOQUE (no el del nombre)', async () => {
    await db.blocks.put({ id: 'b1', status: 'completed' });
    const id = await db.routines.add({ routineId: 'r', id: 'r', name: 'PULL', blockId: 'b1', exercises: ex });
    await db.routines.add({ routineId: 'o', id: 'o', name: 'PULL', exercises: ex }); // además hay otra activa con el mismo nombre
    await trashRoutine(id);
    const notify = panel();
    fireEvent.click(await screen.findByRole('button', { name: /Restaurar/ }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('Volvió archivada: su bloque ya está cerrado', 'info'));
    expect((await db.routines.get(id)).archived).toBe(true);
  });

  it('Restaurar plantilla con nombre repetido → vuelve archivada con el aviso del nombre', async () => {
    const id = await db.routines.add({ routineId: 'r', id: 'r', name: 'LEGS', exercises: ex });
    await trashRoutine(id);
    await db.routines.add({ routineId: 'o', id: 'o', name: 'legs', exercises: ex });
    const notify = panel();
    fireEvent.click(await screen.findByRole('button', { name: /Restaurar/ }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('Volvió archivada: ya hay una activa con ese nombre', 'info'));
    expect((await db.routines.get(id)).archived).toBe(true);
  });

  it('Eliminar para siempre: pide confirmación roja; Cancelar no borra, confirmar elimina para siempre', async () => {
    await trashSession(await db.history.add({ historyId: 'h', name: 'S1', completedAt: '2026-11-01', exercises: ex }));
    const notify = panel();
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar para siempre' }));
    let d = await dialog();
    expect(within(d).getByText('¿Eliminar para siempre?')).toBeTruthy();
    expect(within(d).getByRole('button', { name: 'Eliminar para siempre' }).className).toMatch(/bg-red-600/);
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    expect(await db.trash.count()).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar para siempre' }));
    d = await dialog();
    fireEvent.click(within(d).getByRole('button', { name: 'Eliminar para siempre' }));
    await waitFor(async () => expect(await db.trash.count()).toBe(0));
    expect(await db.history.count()).toBe(0);
    expect(notify).toHaveBeenCalledWith('Eliminado para siempre', 'success');
  });

  it('Vaciar papelera: el diálogo lista los nombres; confirmar vacía todo; cancelar no toca nada', async () => {
    for (const n of ['A', 'B', 'C']) await trashSession(await db.history.add({ historyId: n, name: `Sesión ${n}`, completedAt: '2026-11-01', exercises: ex }));
    panel();
    fireEvent.click(await screen.findByRole('button', { name: 'Vaciar papelera' }));
    let d = await dialog();
    expect(within(d).getByTestId('confirm-items').textContent).toMatch(/Sesión A.*Sesión B.*Sesión C|Sesión C.*Sesión B.*Sesión A/s);
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    expect(await db.trash.count()).toBe(3);
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar papelera' }));
    d = await dialog();
    fireEvent.click(within(d).getByRole('button', { name: 'Vaciar papelera' }));
    await waitFor(async () => expect(await db.trash.count()).toBe(0));
  });

  it('los botones de la lista miden al menos 44 px de alto (clase min-h-[44px])', async () => {
    await trashSession(await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01', exercises: ex }));
    panel();
    for (const b of [await screen.findByRole('button', { name: /Restaurar/ }), screen.getByRole('button', { name: 'Eliminar para siempre' }), screen.getByRole('button', { name: 'Vaciar papelera' })]) {
      expect(b.className).toMatch(/min-h-\[44px\]/);
    }
  });
});

describe('borrar una sesión desde el detalle', () => {
  it('va a la papelera por FILA (la gemela con el mismo historyId queda) y NO descarga ningún backup', async () => {
    const dl = vi.fn(); URL.createObjectURL = dl;
    const a = await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01T10:00:00Z', exercises: ex });
    const b = await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01T10:00:00Z', exercises: ex });
    const session = await db.history.get(b);
    const onDeleted = vi.fn();
    render(h(ConfirmProvider, null, h(SessionDetailModal, { session, onClose: () => {}, onDeleted, onEdit: () => {}, onOpenTrend: () => {}, onGoToRoutines: () => {} })));
    fireEvent.click(await screen.findByTitle('Borrar sesión'));
    expect(screen.getByText(/Va a la Papelera 30 días/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect((await db.history.toArray()).map((r) => r._id)).toEqual([a]);
    expect((await db.trash.toArray())[0].data._id).toBe(b);
    expect(dl).not.toHaveBeenCalled(); // sin backup descargado
  });
});
