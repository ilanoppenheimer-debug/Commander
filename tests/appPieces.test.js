// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import Toast from '../src/components/ui/Toast.jsx';
import AppHeader from '../src/components/layout/AppHeader.jsx';
import BottomNav from '../src/components/layout/BottomNav.jsx';
import PostSessionBanner from '../src/components/PostSessionBanner.jsx';
import DurationAlarmModal from '../src/components/modals/DurationAlarmModal.jsx';
import { useDesignStore } from '../src/stores/designStore.js';

beforeEach(() => { useDesignStore.setState({ newDesign: false }); }); // diseño anterior, encendido a propósito

// Piezas sin estado extraídas de App.jsx (E2 del refactor). Su HTML completo dentro de App está fijado en
// appPiecesGolden.test.js; acá se prueba cada una sola, con props, y sus callbacks.
afterEach(() => cleanup());

describe('Toast', () => {
  it('muestra el mensaje y se cierra al tocar el texto (onDismiss)', () => {
    const onDismiss = vi.fn();
    render(h(Toast, { notification: { msg: 'Hola', type: 'info', action: null }, onDismiss }));
    fireEvent.click(screen.getByText('Hola'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
  it('colores por tipo: error rojo, success verde, info celeste', () => {
    const cls = (type) => { const { container } = render(h(Toast, { notification: { msg: type, type }, onDismiss: () => {} })); const c = container.firstChild.className; cleanup(); return c; };
    expect(cls('error')).toMatch(/bg-red-600/);
    expect(cls('success')).toMatch(/bg-emerald-600/);
    expect(cls('info')).toMatch(/border-sky-500/);
    for (const type of ['info', 'success', 'error']) { const { container } = render(h(Toast, { notification: { msg: type, type }, onDismiss: () => {} })); expect(container.querySelector('svg').getAttribute('class')).toContain('lucide-info'); cleanup(); } // diseño viejo: siempre el mismo ícono
  });
  it('«Diseño nuevo»: ic-line + ic-text sin celeste; error y advertencia con su ícono y color; la acción en volt sin relleno', async () => {
    const { useDesignStore } = await import('../src/stores/designStore.js');
    useDesignStore.setState({ newDesign: true });
    try {
      const view = (type, action = null) => { const { container } = render(h(Toast, { notification: { msg: type, type, action }, onDismiss: () => {} })); const out = { box: container.firstChild.className, icon: container.querySelector('svg').getAttribute('class'), btn: container.querySelector('button')?.className, html: container.innerHTML }; cleanup(); return out; };
      const all = ['info', 'success', 'error', 'warning'].map((t) => view(t, { label: 'Deshacer', onClick() {} }));
      for (const v of all) { expect(v.box).toContain('bg-ic-line'); expect(v.box).toContain('text-ic-text'); expect(v.html).not.toMatch(/sky-|bg-red|bg-emerald|bg-slate/); expect(v.btn).toContain('text-volt'); expect(v.btn).not.toMatch(/\sbg-/); expect(v.btn).toContain('min-h-[44px]'); }
      const [info, ok, error, warn] = all;
      expect(error.icon).toContain('lucide-circle-alert'); expect(error.icon).toContain('text-int-red'); expect(error.box).toContain('border-int-red');
      expect(warn.icon).toContain('lucide-triangle-alert'); expect(warn.icon).toContain('text-int-yellow'); expect(warn.box).toContain('border-int-yellow');
      expect(info.icon).toContain('lucide-info'); expect(ok.icon).toContain('text-int-green');
      expect(new Set(all.map((v) => v.icon.match(/lucide-[a-z0-9-]+/)[0])).size).toBe(4);
    } finally { useDesignStore.setState({ newDesign: false }); }
  });
  it('el botón de acción cierra PRIMERO y después ejecuta su onClick, sin disparar el cierre del contenedor dos veces', () => {
    const calls = [];
    const onDismiss = vi.fn(() => calls.push('dismiss'));
    render(h(Toast, { notification: { msg: 'Serie borrada', type: 'info', action: { label: 'Deshacer', onClick: () => calls.push('accion') } }, onDismiss }));
    const btn = screen.getByRole('button', { name: 'Deshacer' });
    expect(btn.className).toMatch(/min-h-\[44px\]/);
    fireEvent.click(btn);
    expect(calls).toEqual(['dismiss', 'accion']);
    expect(onDismiss).toHaveBeenCalledTimes(1); // stopPropagation: no sube al contenedor
  });
});

describe('AppHeader', () => {
  const base = { isTraining: false, history: [], onHome: () => {}, onOpenSettings: () => {} };
  it('sin historial: "Sin sesiones aún"; con historial: cantidad y fecha de la última', () => {
    render(h(AppHeader, base));
    expect(screen.getByText('Sin sesiones aún')).toBeTruthy();
    cleanup();
    render(h(AppHeader, { ...base, history: [{ completedAt: '2026-11-25T10:00:00Z' }, { completedAt: '2026-11-20T10:00:00Z' }] }));
    expect(screen.getByText(/2 sesiones · Última: /)).toBeTruthy();
    cleanup();
    render(h(AppHeader, { ...base, history: [{}] }));
    expect(screen.getByText('1 sesión · Última: —')).toBeTruthy();
  });
  it('entrenando: muestra "Sesión activa" en vez del resumen', () => {
    render(h(AppHeader, { ...base, isTraining: true, history: [{ completedAt: '2026-11-25T10:00:00Z' }] }));
    expect(screen.getByText('Sesión activa')).toBeTruthy();
    expect(screen.queryByText(/sesiones · Última/)).toBeNull();
  });
  it('el logo llama a onHome y el engranaje a onOpenSettings', () => {
    const onHome = vi.fn(); const onOpenSettings = vi.fn();
    render(h(AppHeader, { ...base, onHome, onOpenSettings }));
    fireEvent.click(screen.getByText('Iron Cmdr'));
    fireEvent.click(screen.getByTitle('Configuración'));
    expect(onHome).toHaveBeenCalledTimes(1); expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});

describe('BottomNav', () => {
  const Icon = (p) => h('svg', p);
  const tabs = [{ id: 'routines', label: 'Rutinas', icon: Icon }, { id: 'history', label: 'Historial', icon: Icon }];
  it('marca la pestaña activa (barra superior) y llama onSelect con el id al tocar', () => {
    const onSelect = vi.fn();
    const { container } = render(h(BottomNav, { tabs, activeTab: 'history', isTraining: false, onSelect }));
    expect(container.querySelectorAll('span.absolute.-top-1')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Historial' }).className).toMatch(/text-accent-500/);
    fireEvent.click(screen.getByRole('button', { name: 'Rutinas' }));
    expect(onSelect).toHaveBeenCalledWith('routines');
  });
  it('punto verde en Rutinas SOLO si hay sesión en curso y Rutinas no es la pestaña activa', () => {
    const dot = (activeTab, isTraining) => { const { container } = render(h(BottomNav, { tabs, activeTab, isTraining, onSelect: () => {} })); const n = container.querySelectorAll('span.animate-pulse').length; cleanup(); return n; };
    expect(dot('history', true)).toBe(1);
    expect(dot('routines', true)).toBe(0);
    expect(dot('history', false)).toBe(0);
  });
});

describe('PostSessionBanner', () => {
  it('"Enviar" y la X llaman a sus callbacks; el texto es el del reporte al Coach', () => {
    const onSend = vi.fn(); const onClose = vi.fn();
    render(h(PostSessionBanner, { onSend, onClose }));
    expect(screen.getByText('¿Enviar el reporte al Coach?')).toBeTruthy();
    expect(screen.getByText('Es el reporte de la sesión que acabas de guardar.')).toBeTruthy();
    expect(screen.queryByText('¿Pedís rutina al coach?')).toBeNull();
    expect(screen.queryByText('Generar')).toBeNull();
    fireEvent.click(screen.getByText('Enviar'));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onSend).toHaveBeenCalledTimes(1); expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('con showReport=false solo queda la tarjeta de Drive (y viceversa), todas con su propia X', () => {
    const onClose = vi.fn(); const onCloseDrive = vi.fn();
    const { rerender } = render(h(PostSessionBanner, { showReport: false, driveOffer: true, onSend: vi.fn(), onClose, onCloseDrive }));
    expect(screen.queryByText('¿Enviar el reporte al Coach?')).toBeNull();
    expect(screen.getByText('Tu sesión de Drive venció')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onCloseDrive).toHaveBeenCalledTimes(1); expect(onClose).not.toHaveBeenCalled();
    rerender(h(PostSessionBanner, { showReport: true, driveOffer: false, onSend: vi.fn(), onClose, onCloseDrive }));
    expect(screen.queryByText('Tu sesión de Drive venció')).toBeNull();
    expect(screen.getByText('¿Enviar el reporte al Coach?')).toBeTruthy();
  });

  it('las dos tarjetas van en la misma columna (flex-col con separación): Drive arriba y el reporte abajo, sin posiciones fijas separadas que puedan encimarse', () => {
    const { container } = render(h(PostSessionBanner, { driveOffer: true, onSend: vi.fn(), onClose: vi.fn(), onCloseDrive: vi.fn() }));
    const fixed = container.querySelectorAll('div.fixed');
    expect(fixed.length).toBe(1);
    expect(fixed[0].className).toMatch(/flex-col/); expect(fixed[0].className).toMatch(/gap-2/);
    expect([...fixed[0].children].map((c) => c.textContent.includes('Drive'))).toEqual([true, false]);
  });
});

describe('DurationAlarmModal', () => {
  const props = () => ({ durationSec: 14 * 3600 + 5 * 60, onKeepAsIs: vi.fn(), onDiscardDuration: vi.fn(), onCorrect: vi.fn(), onCancel: vi.fn() });
  it('muestra la duración (con horas y sin horas) y las tres salidas', async () => {
    const p = props();
    render(h(DurationAlarmModal, p));
    expect(screen.getByText(/14h 5min/)).toBeTruthy();
    // los botones quedan deshabilitados mientras se guarda (cierre idempotente): se espera a que termine cada uno
    await act(async () => { fireEvent.click(screen.getByText('Sí, guardar así')); });
    await act(async () => { fireEvent.click(screen.getByText('No registrar duración')); });
    expect(p.onKeepAsIs).toHaveBeenCalledTimes(1); expect(p.onDiscardDuration).toHaveBeenCalledTimes(1);
    cleanup();
    render(h(DurationAlarmModal, { ...props(), durationSec: 50 * 60 }));
    expect(screen.getByText(/50min\./)).toBeTruthy();
  });
  it('mientras se guarda, los botones quedan deshabilitados y un segundo toque no llama dos veces', async () => {
    let release; const p = { ...props(), onKeepAsIs: vi.fn(() => new Promise((r) => { release = r; })) };
    render(h(DurationAlarmModal, p));
    fireEvent.click(screen.getByText('Sí, guardar así'));
    expect(screen.getByText('Sí, guardar así').disabled).toBe(true); expect(screen.getByText('No registrar duración').disabled).toBe(true);
    fireEvent.click(screen.getByText('Sí, guardar así'));
    expect(p.onKeepAsIs).toHaveBeenCalledTimes(1);
    await act(async () => { release(); });
    expect(screen.getByText('Sí, guardar así').disabled).toBe(false);
  });
  it('Corregir: mientras guarda con la duración corregida, el botón queda deshabilitado y un segundo toque no repite', async () => {
    let release; const p = { ...props(), onCorrect: vi.fn(() => new Promise((r) => { release = r; })) };
    render(h(DurationAlarmModal, p));
    fireEvent.click(screen.getByText('Corregir'));
    fireEvent.change(screen.getByPlaceholderText('Minutos reales'), { target: { value: '55' } });
    fireEvent.click(screen.getByText('Guardar con esta duración'));
    expect(screen.getByText('Guardar con esta duración').disabled).toBe(true);
    fireEvent.click(screen.getByText('Guardar con esta duración'));
    expect(p.onCorrect).toHaveBeenCalledTimes(1);
    await act(async () => { release(); });
  });
  it('Corregir: pide minutos; solo acepta > 0; Volver regresa a las tres salidas', () => {
    const p = props();
    render(h(DurationAlarmModal, p));
    fireEvent.click(screen.getByText('Corregir'));
    const input = screen.getByPlaceholderText('Minutos reales');
    const guardar = screen.getByText('Guardar con esta duración');
    expect(guardar.disabled).toBe(true);
    fireEvent.change(input, { target: { value: '0' } }); expect(guardar.disabled).toBe(true);
    fireEvent.change(input, { target: { value: '55' } }); expect(guardar.disabled).toBe(false);
    fireEvent.click(guardar);
    expect(p.onCorrect).toHaveBeenCalledWith(55);
    fireEvent.click(screen.getByText('Volver'));
    expect(screen.getByText('Sí, guardar así')).toBeTruthy();
  });
  it('Escape cancela (onCancel)', () => {
    const p = props();
    render(h(DurationAlarmModal, p));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(p.onCancel).toHaveBeenCalled();
  });
});
