// @vitest-environment jsdom
// PR "Compartir": ⋮ → Compartir en la tarjeta del Historial abre el mismo modal "Compartir con coach" que el detalle
// (reporte completo: cuenta series de tiempo y no lista ejercicios sin datos), con botón "Compartir…" (navigator.share)
// que envía el texto editado. El resumen corto propio (sessionShare.js) y "Descargar JSON" por sesión ya no existen.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import fs from 'fs';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { useDesignStore } from '../src/stores/designStore.js';

beforeEach(() => { useDesignStore.setState({ newDesign: false }); }); // diseño anterior, encendido a propósito

let SessionCard, SessionExportModal, db;
beforeAll(async () => {
  SessionCard = (await import('../src/components/history/SessionCard.jsx')).default;
  ({ SessionExportModal } = await import('../src/components/history/SessionExportModal.jsx'));
  ({ db } = await import('../src/db/database.js'));
});
beforeEach(async () => { cleanup(); await Promise.all(db.tables.map((t) => t.clear())); });
afterEach(() => { delete navigator.share; vi.restoreAllMocks(); });

const w = (weight, reps) => ({ type: 'normal', weight, reps, rpe: 8, completed: true });
const SESSION = {
  historyId: 'h1', name: 'PULL', completedAt: '2026-11-27T22:02:48Z', durationSec: 3600,
  exercises: [
    { id: 'e1', name: 'Dominadas', equipment: 'bodyweight', tag: 'main_lift', sets: [w(0, 8), w(0, 7), w(0, 6)] },
    { id: 'e2', name: 'Remo', equipment: 'barbell', tag: 'secondary', sets: [w(80, 10), w(80, 10)] },
    { id: 'e3', name: 'Plancha', equipment: 'bodyweight', tag: 'isolation', sets: [{ type: 'normal', seconds: 42, completed: true }, { type: 'normal', seconds: 40, completed: true }] },
  ],
};
const openMenuAndShare = () => {
  const dots = document.querySelector('svg.lucide-ellipsis')?.closest('button');
  fireEvent.click(dots);
  fireEvent.click(screen.getByText('Compartir'));
};
const reportText = async () => (await screen.findByRole('textbox')).value;

describe('⋮ → Compartir en la tarjeta', () => {
  it('abre "Compartir con coach" con el mismo texto que el modal del detalle', async () => {
    render(h(SessionCard, { session: SESSION, onClick: vi.fn() }));
    openMenuAndShare();
    await screen.findByText('Compartir con coach');
    const fromCard = await reportText();
    cleanup();
    render(h(SessionExportModal, { open: true, onClose: () => {}, session: SESSION }));
    const fromDetail = await reportText();
    expect(fromCard).toBe(fromDetail);
    expect(fromCard).toContain('=== REPORTE DE SESIÓN ===');
    expect(fromCard).toContain('Plancha');
    expect(fromCard).toMatch(/- 7 series · /); // 3 + 2 + 2: las series de tiempo cuentan (el resumen corto no las contaba)
  });

  it('el modal va en un portal al <body>, fuera de la tarjeta y de la lista (sino el contenedor animado del Historial ancla su "fixed" y el panel queda fuera de pantalla)', async () => {
    const { container } = render(h('div', { className: 'animate-fade-in' }, h(SessionCard, { session: SESSION, onClick: vi.fn() })));
    openMenuAndShare();
    const title = await screen.findByText('Compartir con coach');
    const overlay = title.closest('div.fixed');
    expect(overlay.parentElement).toBe(document.body);
    expect(container.contains(overlay)).toBe(false);
    expect(overlay.className).toContain('z-[210]'); // por encima del detalle (Modal, z-[200]) desde donde también se abre
  });

  it('abierto desde el detalle queda por encima del Modal del detalle', async () => {
    const Modal = (await import('../src/components/ui/Modal.jsx')).default;
    render(h(Modal, { isOpen: true, onClose: () => {} }, h(SessionExportModal, { open: true, onClose: () => {}, session: SESSION })));
    const overlay = (await screen.findByText('Compartir con coach')).closest('div.fixed');
    const z = (el) => Number((el.className.match(/z-\[(\d+)\]/) || [])[1] || 0);
    const detailOverlay = [...document.body.children].find((e) => e !== overlay && /z-\[200\]/.test(e.className));
    expect(overlay.parentElement).toBe(document.body);
    expect(z(overlay)).toBeGreaterThan(z(detailOverlay));
  });

  it('el modal viejo ya no existe', async () => {
    render(h(SessionCard, { session: SESSION, onClick: vi.fn() }));
    openMenuAndShare();
    await screen.findByText('Compartir con coach');
    expect(screen.queryByText('Copiar como texto')).toBeNull();
    expect(screen.queryByText('Descargar JSON')).toBeNull();
    expect(screen.queryByText('Compartir sesión')).toBeNull();
  });

  it('tocar dentro del modal o cancelarlo no abre el detalle de la sesión', async () => {
    const onClick = vi.fn();
    render(h(SessionCard, { session: SESSION, onClick }));
    openMenuAndShare();
    await screen.findByText('Compartir con coach');
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Compartir con coach'));
    fireEvent.click(await screen.findByRole('textbox'));
    fireEvent.click(screen.getByText('Cancelar'));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.queryByText('Compartir con coach')).toBeNull();
  });

  it('copiar el reporte pone en el portapapeles el texto (editable)', async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(h(SessionCard, { session: SESSION, onClick: vi.fn() }));
    openMenuAndShare();
    const ta = await screen.findByRole('textbox');
    fireEvent.change(ta, { target: { value: 'texto editado' } });
    fireEvent.click(screen.getByText('Copiar reporte'));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('texto editado'));
  });
});

describe('botón "Compartir…" (navigator.share)', () => {
  const open = async () => { render(h(SessionExportModal, { open: true, onClose: () => {}, session: SESSION })); await reportText(); };

  it('sin navigator.share no aparece', async () => {
    await open();
    expect(screen.queryByText('Compartir…')).toBeNull();
  });

  it('con navigator.share envía el texto editado y el título', async () => {
    navigator.share = vi.fn().mockResolvedValue();
    await open();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'reporte retocado' } });
    fireEvent.click(screen.getByText('Compartir…'));
    await waitFor(() => expect(navigator.share).toHaveBeenCalledTimes(1));
    expect(navigator.share).toHaveBeenCalledWith({ title: 'PULL - Iron Cmdr', text: 'reporte retocado' });
  });

  it('cancelar la hoja nativa (AbortError) no es un error; otro error se registra', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    navigator.share = vi.fn().mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'AbortError' })).mockRejectedValueOnce(new Error('boom'));
    await open();
    const btn = screen.getByText('Compartir…').closest('button');
    fireEvent.click(btn); await waitFor(() => expect(navigator.share).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(btn.disabled).toBe(false));
    expect(err).not.toHaveBeenCalled();
    fireEvent.click(btn); await waitFor(() => expect(err).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(btn.disabled).toBe(false));
  });

  it('dos toques seguidos abren una sola hoja', async () => {
    let release; const gate = new Promise((r) => { release = r; });
    navigator.share = vi.fn(() => gate);
    await open();
    const btn = screen.getByText('Compartir…').closest('button');
    await act(async () => { btn.click(); btn.click(); });
    expect(navigator.share).toHaveBeenCalledTimes(1);
    expect(btn.disabled).toBe(true);
    release();
    await waitFor(() => expect(btn.disabled).toBe(false));
  });
});

it('sessionShare.js ya no existe y nada lo importa', () => {
  expect(fs.existsSync('src/utils/sessionShare.js')).toBe(false);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(js|jsx)$/.test(e.name) ? [`${d}/${e.name}`] : []));
  expect(walk('src').filter((f) => /sessionShare/.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
});
