// @vitest-environment jsdom
// Zona 3: el reporte de la sesión como hoja (diseño nuevo). El texto es el mismo que con el diseño viejo.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render as montar, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';

// El reporte usa las confirmaciones de la app («atrás» con el texto editado).
const render = (ui) => montar(ui, { wrapper: ConfirmProvider });
let SessionExportModal; let SessionCard; let Modal; let design;
beforeAll(async () => {
  ({ SessionExportModal } = await import('../src/components/history/SessionExportModal.jsx'));
  ({ default: SessionCard } = await import('../src/components/history/SessionCard.jsx'));
  ({ default: Modal } = await import('../src/components/ui/Modal.jsx'));
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});
let writeText;
beforeEach(() => {
  design.setState({ newDesign: true });
  writeText = vi.fn().mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
afterEach(() => { cleanup(); vi.useRealTimers(); design.setState({ newDesign: false }); delete navigator.share; delete window.visualViewport; });

const SESSION = { historyId: 'h1', name: 'PULL', completedAt: '2026-12-20T15:00:00Z', durationSec: 2700,
  exercises: [{ id: 'e1', name: 'Remo', equipment: 'barbell', sets: [{ weight: 80, reps: 8, rpe: 8, completed: true, type: 'normal' }] }] };

const hoja = () => screen.queryByRole('dialog', { name: 'Reporte' });
const area = () => screen.findByRole('textbox', { name: 'Reporte de la sesión' });
const fondo = () => screen.getByTestId('report-backdrop');
const btn = (name) => screen.getByRole('button', { name });
const esc = () => fireEvent.keyDown(document.body, { key: 'Escape' });
const abrir = async (onClose = vi.fn()) => { render(h(SessionExportModal, { open: true, onClose, session: SESSION })); return { onClose, ta: await area() }; };

describe('reporte como hoja (diseño nuevo)', () => {
  it('el texto es exactamente el del diseño viejo', async () => {
    const { ta } = await abrir();
    const nuevo = ta.value;
    cleanup(); design.setState({ newDesign: false });
    render(h(SessionExportModal, { open: true, onClose: () => {}, session: SESSION }));
    expect((await screen.findByRole('textbox')).value).toBe(nuevo);
    expect(nuevo).toContain('=== REPORTE DE SESIÓN ===');
  });

  it('título REPORTE y ✕; sin «Cancelar», sin rótulo ni instrucciones; texto de 12 px monoespaciado sobre ic-bg', async () => {
    const { ta } = await abrir();
    expect(screen.getByRole('heading', { name: 'Reporte' }).className).toContain('font-cond');
    expect(screen.queryByText('Cancelar')).toBeNull(); expect(screen.queryByText('Compartir con coach')).toBeNull(); expect(screen.queryByText('Reporte (editable)')).toBeNull();
    for (const c of ['font-mono', 'text-[12px]', 'bg-ic-bg', 'flex-1']) expect(ta.className).toContain(c);
    expect(btn('COPIAR').className).toContain('h-14'); expect(btn('COPIAR').className).toContain('bg-volt');
    expect(screen.queryByRole('button', { name: 'Compartir…' })).toBeNull();
  });

  it('«Generando…» mientras se genera, con COPIAR deshabilitado', async () => {
    render(h(SessionExportModal, { open: true, onClose: () => {}, session: SESSION }));
    expect(screen.getByText('Generando…')).toBeTruthy(); expect(btn('COPIAR').disabled).toBe(true);
    await area();
  });

  it('copia lo que está en el editor; «COPIADO» dura 2 segundos desde el último toque', async () => {
    const { ta } = await abrir();
    fireEvent.change(ta, { target: { value: 'retocado' } });
    vi.useFakeTimers();
    await act(async () => { fireEvent.click(btn('COPIAR')); });
    expect(writeText).toHaveBeenCalledWith('retocado');
    act(() => { vi.advanceTimersByTime(1500); });
    await act(async () => { fireEvent.click(btn('COPIADO')); });
    act(() => { vi.advanceTimersByTime(1500); }); expect(btn('COPIADO')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(600); }); expect(btn('COPIAR')).toBeTruthy();
  });

  it.each([['el portapapeles rechaza', () => writeText.mockRejectedValueOnce(new Error('no'))], ['no hay portapapeles', () => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })]])(
    'si %s, se ve el error y no dice «COPIADO»', async (_, romper) => {
      const err = vi.spyOn(console, 'error').mockImplementation(() => {});
      await abrir(); romper();
      await act(async () => { fireEvent.click(btn('COPIAR')); });
      expect(screen.getByRole('alert').textContent).toBe('No se pudo copiar. Selecciona el texto y cópialo a mano.');
      expect(screen.queryByRole('button', { name: 'COPIADO' })).toBeNull();
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      await act(async () => { fireEvent.click(btn('COPIAR')); });
      expect(screen.queryByRole('alert')).toBeNull(); expect(btn('COPIADO')).toBeTruthy();
      err.mockRestore();
    });

  it('«Compartir…» solo si el teléfono lo permite, con el texto del editor', async () => {
    navigator.share = vi.fn().mockResolvedValue();
    const { ta } = await abrir();
    fireEvent.change(ta, { target: { value: 'para compartir' } });
    await act(async () => { fireEvent.click(btn('Compartir…')); });
    expect(navigator.share).toHaveBeenCalledWith({ title: 'PULL - Iron Cmdr', text: 'para compartir' });
  });

  it('sin editar cierran ✕, tocar fuera y Escape; tocar adentro no', async () => {
    const { onClose, ta } = await abrir();
    fireEvent.click(hoja()); fireEvent.click(ta); expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(btn('Cerrar')); fireEvent.click(fondo()); esc();
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('editado: tocar fuera no cierra, ✕ y Escape sí; volver al texto original lo libera', async () => {
    const { onClose, ta } = await abrir();
    const original = ta.value;
    fireEvent.change(ta, { target: { value: `${original}x` } });
    fireEvent.click(fondo()); expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(btn('Cerrar')); esc(); expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.change(ta, { target: { value: original } }); fireEvent.click(fondo()); expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('desde el Historial (tarjeta): se abre igual, no abre el detalle, y al reabrir vuelve el texto original', async () => {
    const onClick = vi.fn();
    render(h(SessionCard, { session: SESSION, onClick }));
    const reabrir = async () => { fireEvent.click(document.querySelector('svg.lucide-ellipsis').closest('button')); fireEvent.click(screen.getByText('Compartir')); return area(); };
    const ta = await reabrir();
    const original = ta.value;
    expect(hoja().parentElement.parentElement).toBe(document.body);
    fireEvent.click(ta); fireEvent.change(ta, { target: { value: 'otra cosa' } });
    await act(async () => { fireEvent.click(btn('COPIAR')); });
    fireEvent.click(btn('Cerrar')); expect(hoja()).toBeNull();
    await reabrir(); await waitFor(() => expect(screen.getByRole('textbox').value).toBe(original)); expect(btn('COPIAR')).toBeTruthy();
    fireEvent.click(fondo()); expect(hoja()).toBeNull();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('dentro de algo que escucha clics, ni el fondo ni la hoja se los pasan', async () => {
    const arriba = vi.fn();
    render(h('div', { onClick: arriba }, h(SessionExportModal, { open: true, onClose: () => {}, session: SESSION })));
    const ta = await area();
    fireEvent.click(ta); fireEvent.click(fondo()); fireEvent.click(btn('COPIAR'));
    expect(arriba).not.toHaveBeenCalled();
  });

  it('sobre el detalle del Historial: queda encima, y Escape o tocar fuera no cierran el detalle', async () => {
    const cerrarDetalle = vi.fn(); const onClose = vi.fn();
    render(h(Modal, { isOpen: true, onClose: cerrarDetalle }, h(SessionExportModal, { open: true, onClose, session: SESSION })));
    await area();
    expect(fondo().className).toContain('z-[210]');
    esc(); fireEvent.keyDown(document, { key: 'Escape' }); fireEvent.click(fondo()); fireEvent.click(hoja());
    expect(onClose).toHaveBeenCalledTimes(3); expect(cerrarDetalle).not.toHaveBeenCalled();
  });

  it('cerrado, deja de atender Escape y suelta el scroll', async () => {
    const onClose = vi.fn(); const otro = vi.fn(); document.body.style.overflow = '';
    const r = render(h(SessionExportModal, { open: true, onClose, session: SESSION })); await area();
    expect(document.body.style.overflow).toBe('hidden');
    r.rerender(h(SessionExportModal, { open: false, onClose, session: SESSION }));
    document.addEventListener('keydown', otro); esc(); document.removeEventListener('keydown', otro);
    expect(onClose).not.toHaveBeenCalled(); expect(otro).toHaveBeenCalled(); expect(document.body.style.overflow).toBe('');
  });

  it('con el teclado abierto la hoja ocupa solo la parte visible, así COPIAR no queda detrás', async () => {
    const vv = Object.assign(new EventTarget(), { height: 640, offsetTop: 0 });
    window.visualViewport = vv;
    await abrir();
    expect(fondo().style.height).toBe('640px');
    act(() => { vv.height = 330; vv.offsetTop = 40; vv.dispatchEvent(new Event('resize')); });
    expect(fondo().style.height).toBe('330px'); expect(fondo().style.top).toBe('40px'); expect(fondo().style.bottom).toBe('auto');
    act(() => { vv.offsetTop = 0; vv.dispatchEvent(new Event('scroll')); });
    expect(fondo().style.top).toBe('0px');
  });
});
