// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { db } from '../src/db/database.js';
import { BlockEditModal } from '../src/components/blocks/BlockEditModal.jsx';
import RoutineImportWizard from '../src/components/import/RoutineImportWizard.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { routineMd, simpleEx } from './fixtures/builders.js';

// UI del cierre de bloque. Datos sintéticos.
const ex = [{ id: 'e', name: 'Ej', sets: [] }];
const row = (routineId, name, extra = {}) => ({ routineId, id: routineId, name, exercises: ex, createdAt: '2026-10-01T00:00:00Z', ...extra });
const B3 = { id: 'b3', coachId: '3A', name: 'Bloque 3A', status: 'active', startedAt: '2026-10-05', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: null };
const seed = async () => {
  await db.blocks.put(B3);
  await db.routines.bulkAdd([row('p1', 'PULL', { blockId: 'b3' }), row('l1', 'LEGS', { isImported: true, importedAt: '2026-10-09T00:00:00Z' }), row('mine', 'MÍA')]);
};
const byId = async () => Object.fromEntries((await db.routines.toArray()).map((r) => [r.routineId, r]));

beforeEach(async () => { await Promise.all([db.routines.clear(), db.blocks.clear(), db.history.clear(), db.settings.clear()]); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('cierre manual (BlockEditModal)', () => {
  const abrir = async () => {
    const onUpdated = vi.fn();
    render(h(ConfirmProvider, null, h(BlockEditModal, { block: B3, sessionsLogged: 0, onClose: () => {}, onUpdated })));
    return onUpdated;
  };

  it('lista las plantillas que se archivarán y, al confirmar, cierra y las archiva', async () => {
    await seed();
    const native = vi.spyOn(window, 'confirm').mockImplementation(() => { throw new Error('nativo'); });
    const onUpdated = await abrir();
    fireEvent.click(await screen.findByRole('button', { name: /Completar bloque/i }));
    const dialog = await screen.findByTestId('confirm-dialog');
    expect(screen.queryByText('Guardando...')).toBeNull(); // el modal de atrás no queda en "Guardando…" mientras se decide
    expect(within(dialog).getByTestId('confirm-message').textContent).toMatch(/Se archivan 2 plantillas/);
    const items = within(dialog).getByTestId('confirm-items').textContent;
    expect(items).toMatch(/PULL/); expect(items).toMatch(/LEGS/); expect(items).not.toMatch(/MÍA/);
    expect(native).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Completar y archivar' }));
    await waitFor(() => expect(onUpdated).toHaveBeenCalled());
    const d = await byId();
    expect(d.p1.archived).toBe(true); expect(d.l1.archived).toBe(true); expect(d.mine.archived).toBeUndefined();
    expect((await db.blocks.get('b3')).status).toBe('completed');
  });

  it('si cancelás la confirmación no se toca nada', async () => {
    await seed();
    const onUpdated = await abrir();
    fireEvent.click(await screen.findByRole('button', { name: /Completar bloque/i }));
    fireEvent.click(within(await screen.findByTestId('confirm-dialog')).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    await new Promise((r) => setTimeout(r, 50));
    expect(onUpdated).not.toHaveBeenCalled();
    expect((await db.blocks.get('b3')).status).toBe('active');
    expect((await byId()).p1.archived).toBeUndefined();
  });

  it('sin plantillas que archivar no pide confirmación (el flujo no cambia)', async () => {
    await db.blocks.put(B3);
    const onUpdated = await abrir();
    fireEvent.click(await screen.findByRole('button', { name: /Completar bloque/i }));
    await waitFor(() => expect(onUpdated).toHaveBeenCalled());
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
    expect((await db.blocks.get('b3')).status).toBe('completed');
  });
});

describe('import con `cierra:` (RoutineImportWizard)', () => {
  const yaml = (extra = '') => routineMd({
    header: `nombre: PUSH\nfecha: 2026-11-30\nbloque:\n  id: 4A\n  nombre: Bloque 4A\n  tipo: custom\n  aplica_a: [main_lift]\n${extra}`,
    exercises: [simpleEx({ name: 'Remo con Barra' })],
  });
  const importar = async (text) => {
    render(h(ConfirmProvider, null, h(RoutineImportWizard, { onClose: () => {}, onSaved: () => {}, onStartSession: () => {}, onNotify: () => {} })));
    fireEvent.change(await screen.findByPlaceholderText(/nombre: TORSO A/), { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: /Procesar/i }));
  };

  it('el preview lista lo que se archivará; al guardar, la plantilla lleva el blockId del bloque NUEVO y el resumen nombra lo archivado', async () => {
    await seed();
    await importar(yaml('  cierra: 3A\n'));
    const list = await screen.findByTestId('close-archive-list');
    expect(list.textContent).toMatch(/Se archivarán 2 plantillas/);
    expect(list.textContent).toMatch(/PULL/); expect(list.textContent).toMatch(/LEGS/);
    fireEvent.click(screen.getByRole('button', { name: /Guardar como plantilla/i }));
    const resumen = await screen.findByTestId('close-archived-summary', {}, { timeout: 8000 });
    expect(resumen.textContent).toMatch(/2 plantillas archivadas/);
    const blocks = await db.blocks.toArray();
    const b4 = blocks.find((b) => b.coachId === '4A');
    expect(b4.status).toBe('active');
    expect(blocks.find((b) => b.id === 'b3').status).toBe('completed');
    const nueva = (await db.routines.toArray()).find((r) => r.name === 'PUSH' && r.isImported && r.blockId);
    expect(nueva.blockId).toBe(b4.id);
    expect(nueva.archived).toBeFalsy();                 // la plantilla del bloque nuevo NO se archiva
    const d = await byId();
    expect(d.p1.archived).toBe(true); expect(d.l1.archived).toBe(true); expect(d.mine.archived).toBeUndefined();
  });

  it('sin `cierra:` no aparece la lista y no se archiva nada; la plantilla igual lleva su blockId', async () => {
    await seed();
    await importar(yaml());
    await screen.findByRole('button', { name: /Guardar como plantilla/i });
    expect(screen.queryByTestId('close-archive-list')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Guardar como plantilla/i }));
    await waitFor(async () => expect((await db.blocks.toArray()).some((b) => b.coachId === '4A')).toBe(true), { timeout: 8000 });
    expect(screen.queryByTestId('close-archived-summary')).toBeNull();
    const d = await byId();
    expect(d.p1.archived).toBeUndefined(); expect(d.l1.archived).toBeUndefined();
  });

  it('bloque ya cerrado: la plantilla se guarda SIN blockId', async () => {
    await db.blocks.put({ ...B3, coachId: '4A', id: 'b4x', status: 'completed' });
    await importar(yaml());
    fireEvent.click(await screen.findByRole('button', { name: /Guardar como plantilla/i }));
    await waitFor(async () => expect(await db.routines.count()).toBe(1), { timeout: 8000 });
    expect('blockId' in (await db.routines.toArray())[0]).toBe(false);
  });
});
