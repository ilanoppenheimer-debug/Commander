// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createElement as h, useState } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import { ConfirmProvider, useConfirm } from '../src/components/ui/ConfirmDialog.jsx';
import { BlockEditModal } from '../src/components/blocks/BlockEditModal.jsx';
import { BlocksTab } from '../src/components/blocks/BlocksTab.jsx';
import { TimedSetRow } from '../src/components/session/TimedSetRow.jsx';
import ErrorFallback from '../src/components/ErrorFallback.jsx';
import DataBackupTab from '../src/components/DataBackupTab.jsx';
import { db } from '../src/db/database.js';

// Diálogo de confirmación propio (reemplaza window.confirm / alert). Datos sintéticos.
let nativeConfirm;
beforeEach(() => { nativeConfirm = vi.spyOn(window, 'confirm').mockImplementation(() => { throw new Error('window.confirm nativo'); }); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// Un botón que pide una confirmación y publica el resultado.
const Probe = ({ opts, onResult }) => {
  const confirm = useConfirm();
  return h('button', { onClick: async () => onResult(await confirm(opts)) }, 'pedir');
};
const montar = (opts, onResult = () => {}) => render(h(ConfirmProvider, null, h(Probe, { opts, onResult })));
const dialogo = () => screen.findByTestId('confirm-dialog');

describe('ConfirmDialog: contrato', () => {
  it('Confirmar → true; Cancelar → false; el diálogo se cierra', async () => {
    const r = vi.fn();
    montar({ title: '¿Sí?', message: 'Un mensaje', confirmLabel: 'Dale' }, r);
    fireEvent.click(screen.getByText('pedir'));
    let d = await dialogo();
    expect(within(d).getByText('¿Sí?')).toBeTruthy();
    expect(within(d).getByTestId('confirm-message').textContent).toBe('Un mensaje');
    fireEvent.click(within(d).getByRole('button', { name: 'Dale' }));
    await waitFor(() => expect(r).toHaveBeenLastCalledWith(true));
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();

    fireEvent.click(screen.getByText('pedir'));
    d = await dialogo();
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(r).toHaveBeenLastCalledWith(false));
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  });

  it('Escape y tocar fuera cancelan', async () => {
    const r = vi.fn();
    montar({ title: 't' }, r);
    fireEvent.click(screen.getByText('pedir'));
    await dialogo();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(r).toHaveBeenLastCalledWith(false));

    fireEvent.click(screen.getByText('pedir'));
    const d = await dialogo();
    fireEvent.click(d.parentElement.parentElement); // el fondo (backdrop) del Modal
    await waitFor(() => expect(r).toHaveBeenCalledTimes(2));
    expect(r).toHaveBeenLastCalledWith(false);
  });

  it('botones de al menos 48 px; "Cancelar" va DESPUÉS y separado de la acción (no se tocan una por otra)', async () => {
    montar({ title: 't', confirmLabel: 'Eliminar', danger: true });
    fireEvent.click(screen.getByText('pedir'));
    const d = await dialogo();
    const ok = within(d).getByRole('button', { name: 'Eliminar' });
    const cancel = within(d).getByRole('button', { name: 'Cancelar' });
    for (const b of [ok, cancel]) expect(b.className).toMatch(/min-h-\[48px\]/);
    expect(ok.className).toMatch(/w-full/); expect(cancel.className).toMatch(/w-full/);
    expect(ok.compareDocumentPosition(cancel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const sep = ok.nextElementSibling;
    expect(sep.getAttribute('aria-hidden')).toBe('true');   // separador entre las dos
    expect(sep.nextElementSibling).toBe(cancel);
    expect(sep.className).toMatch(/my-3/);
    expect(ok.className).toMatch(/bg-red-600/);              // la destructiva en rojo
  });

  it('acción destructiva: el foco inicial queda en Cancelar; no destructiva: en la acción', async () => {
    montar({ title: 't', confirmLabel: 'Borrar', danger: true });
    fireEvent.click(screen.getByText('pedir'));
    let d = await dialogo();
    expect(document.activeElement).toBe(within(d).getByRole('button', { name: 'Cancelar' }));
    cleanup();
    montar({ title: 't', confirmLabel: 'Seguir' });
    fireEvent.click(screen.getByText('pedir'));
    d = await dialogo();
    expect(document.activeElement).toBe(within(d).getByRole('button', { name: 'Seguir' }));
  });

  it('lista de ítems (con scroll) y saltos de línea en el mensaje', async () => {
    montar({ title: 't', message: 'a\nb', items: ['PULL', 'LEGS'] });
    fireEvent.click(screen.getByText('pedir'));
    const d = await dialogo();
    expect(within(d).getByTestId('confirm-items').className).toMatch(/overflow-y-auto/);
    expect(within(d).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['• PULL', '• LEGS']);
    expect(within(d).getByTestId('confirm-message').className).toMatch(/whitespace-pre-line/);
  });

  it('varios pedidos a la vez se muestran de a uno, en orden', async () => {
    const r = vi.fn();
    const Dos = () => {
      const confirm = useConfirm();
      return h('button', { onClick: async () => { const a = confirm({ title: 'uno' }); const b = confirm({ title: 'dos' }); r(await a, await b); } }, 'pedir');
    };
    render(h(ConfirmProvider, null, h(Dos)));
    fireEvent.click(screen.getByText('pedir'));
    let d = await dialogo();
    expect(within(d).getByText('uno')).toBeTruthy();
    fireEvent.click(within(d).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(screen.getByText('dos')).toBeTruthy());
    fireEvent.click(within(screen.getByTestId('confirm-dialog')).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(r).toHaveBeenCalledWith(true, false));
  });

  it('sin <ConfirmProvider> falla fuerte (no confirma en silencio)', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(h(Probe, { opts: {} }))).toThrow(/ConfirmProvider/);
    spy.mockRestore();
  });
});

describe('sitios que usaban window.confirm', () => {
  beforeEach(async () => { await Promise.all([db.routines.clear(), db.blocks.clear(), db.history.clear()]); });
  const B = { id: 'b1', name: 'Bloque X', status: 'draft', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: null };

  it('BlockEditModal "Eliminar": pide confirmación roja y, al cancelar, no borra', async () => {
    await db.blocks.put(B);
    render(h(ConfirmProvider, null, h(BlockEditModal, { block: B, sessionsLogged: 0, onClose: () => {}, onUpdated: () => {} })));
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    const d = await dialogo();
    expect(within(d).getByText('¿Mover el bloque a la Papelera?')).toBeTruthy();
    expect(within(d).getByRole('button', { name: 'Mover a la Papelera' }).className).toMatch(/bg-red-600/);
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    expect(await db.blocks.get('b1')).toBeTruthy();
  });

  it('BlockEditModal con sesiones: el texto dice Archivar (no Eliminar) y confirmar archiva', async () => {
    await db.blocks.put({ ...B, status: 'active' });
    await db.history.add({ historyId: 'h1', completedAt: '2026-11-01T00:00:00Z', name: 'S', blockIds: ['b1'], exercises: [] });
    const onUpdated = vi.fn();
    render(h(ConfirmProvider, null, h(BlockEditModal, { block: { ...B, status: 'active' }, sessionsLogged: 1, onClose: () => {}, onUpdated })));
    fireEvent.click(await screen.findByRole('button', { name: 'Archivar' }));
    const d = await dialogo();
    expect(within(d).getByText('¿Archivar el bloque?')).toBeTruthy();
    fireEvent.click(within(d).getByRole('button', { name: 'Archivar' }));
    await waitFor(() => expect(onUpdated).toHaveBeenCalled());
    expect((await db.blocks.get('b1')).status).toBe('archived');
  });

  it('BlocksTab "clonar bloque": pide confirmación y crea el borrador al aceptar', async () => {
    await db.blocks.put({ ...B, status: 'active', createdAt: '2026-10-01T00:00:00Z' });
    render(h(ConfirmProvider, null, h(BlocksTab)));
    fireEvent.click(await screen.findByTitle('Clonar bloque'));
    const d = await dialogo();
    expect(within(d).getByTestId('confirm-message').textContent).toMatch(/"Bloque X"/);
    fireEvent.click(within(d).getByRole('button', { name: 'Crear bloque' }));
    await waitFor(async () => expect(await db.blocks.count()).toBe(2));
  });

  it('BlocksTab: Cancelar en "clonar bloque" no crea nada', async () => {
    await db.blocks.put({ ...B, status: 'active', createdAt: '2026-10-01T00:00:00Z' });
    render(h(ConfirmProvider, null, h(BlocksTab)));
    fireEvent.click(await screen.findByTitle('Clonar bloque'));
    fireEvent.click(within(await dialogo()).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    await new Promise((r) => setTimeout(r, 80));
    expect(await db.blocks.count()).toBe(1);
  });

  const timed = (seconds) => h(ConfirmProvider, null, h(TimedSetRow, {
    set: { id: 's1', type: 'normal', weight: '', reps: '', seconds, completed: false, targetSeconds: 30 },
    setIndex: 0, exerciseId: 'e1', exerciseName: 'Plancha', companion: null,
    getHistorySeconds: () => null, onTimedModeChange: () => {}, onToggleCompleted: () => {}, onUpdateField: () => {},
    onCycleType: () => {}, onDelete: () => {}, onSaveNote: () => {},
  }));

  it('TimedSetRow con un tiempo ya confirmado: el diálogo propio pregunta antes de reiniciar; Cancelar no arranca nada', async () => {
    render(timed('45'));
    const play = screen.getAllByRole('button').find((b) => /iniciar|play|cronómetro/i.test((b.getAttribute('aria-label') || '') + (b.title || '')))
      || document.querySelector('button[title*="Iniciar"], button[aria-label*="Iniciar"]');
    expect(play, 'botón de inicio del timer').toBeTruthy();
    fireEvent.click(play);
    const d = await dialogo();
    expect(within(d).getByText('¿Reiniciar el timer?')).toBeTruthy();
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    expect(screen.queryByText(/Cuenta regresiva|Detener/i)).toBeNull(); // sigue sin correr
  });

  it('TimedSetRow SIN tiempo previo: no hay diálogo (arranca en el mismo toque, como antes)', async () => {
    render(timed(''));
    const play = document.querySelector('button[title*="Iniciar"], button[aria-label*="Iniciar"]');
    expect(play).toBeTruthy();
    fireEvent.click(play);
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  });


  it('DataBackupTab: restaurar un respaldo y borrar el localStorage antiguo piden confirmación con el diálogo propio (rojo)', async () => {
    await db.backups.clear();
    await db.backups.add({ version: 1, createdAt: '2026-11-20T12:00:00.000Z', trigger: 'session-completed', data: { history: [], routines: [], customExercises: [], settings: [] } });
    const showNotify = vi.fn();
    render(h(ConfirmProvider, null, h(DataBackupTab, { showNotify, onGoToHistory: () => {} })));

    fireEvent.click(await screen.findByTitle('Restaurar'));
    let d = await dialogo();
    expect(within(d).getByText('¿Restaurar este respaldo?')).toBeTruthy();
    expect(within(d).getByTestId('confirm-message').textContent).toMatch(/reemplazará tus datos actuales/);
    expect(within(d).getByRole('button', { name: 'Restaurar' }).className).toMatch(/bg-red-600/);
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    await new Promise((r) => setTimeout(r, 80));
    expect(showNotify).not.toHaveBeenCalled();           // cancelar no restaura nada
    expect(await db.backups.count()).toBe(1);            // ni siquiera se crea el respaldo de seguridad previo

    localStorage.setItem('IronSuiteDataV14', 'x');
    fireEvent.click(screen.getByRole('button', { name: /Eliminar respaldo localStorage antiguo/ }));
    d = await dialogo();
    expect(within(d).getByText('¿Borrar el localStorage antiguo?')).toBeTruthy();
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    expect(localStorage.getItem('IronSuiteDataV14')).toBe('x'); // cancelar no borra
    fireEvent.click(screen.getByRole('button', { name: /Eliminar respaldo localStorage antiguo/ }));
    fireEvent.click(within(await dialogo()).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(localStorage.getItem('IronSuiteDataV14')).toBeNull());
    expect(nativeConfirm).not.toHaveBeenCalled();
  });

  it('ErrorFallback: sin alert nativo; el resultado sale en un mensaje de estado dentro de la pantalla', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => { throw new Error('alert nativo'); });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue() }, configurable: true });
    render(h(ErrorFallback, { error: new Error('boom'), resetErrorBoundary: () => {} }));
    fireEvent.click(screen.getByText(/Copiar reporte/i));
    await waitFor(() => expect(screen.getByTestId('fallback-status').textContent).toMatch(/Reporte copiado/));
    navigator.clipboard.writeText.mockRejectedValueOnce(new Error('sin permiso'));
    fireEvent.click(screen.getByText(/Copiar reporte/i));
    await waitFor(() => expect(screen.getByTestId('fallback-status').textContent).toMatch(/No se pudo copiar/));
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
