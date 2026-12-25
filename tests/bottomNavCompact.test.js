// @vitest-environment jsdom
// Barra inferior compacta (solo íconos, ~52 px) con el «Diseño nuevo» y sesión activa; normal fuera de la sesión y con el interruptor apagado.
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup, act, fireEvent } from '@testing-library/react';
import { ClipboardList, Clock } from 'lucide-react';
import BottomNav from '../src/components/layout/BottomNav';

const tabs = [{ id: 'routines', label: 'Rutinas', icon: ClipboardList }, { id: 'history', label: 'Historial', icon: Clock }];
afterEach(() => cleanup());

describe('BottomNav', () => {
  it('normal: con etiquetas y sin cambios en el marcado', () => {
    const { container } = render(React.createElement(BottomNav, { tabs, activeTab: 'routines', isTraining: false, onSelect: () => {} }));
    expect(screen.getByText('Rutinas')).toBeTruthy(); expect(screen.getByText('Historial')).toBeTruthy();
    expect(container.querySelector('nav').className).toContain('bg-slate-900/90'); expect(container.querySelector('[data-testid="bottom-nav-compact"]')).toBeNull();
  });
  it('compacta: solo íconos (sin texto visible), cada pestaña con su nombre accesible, 52 px y fija abajo', () => {
    const picked = []; const { container } = render(React.createElement(BottomNav, { tabs, activeTab: 'routines', isTraining: true, onSelect: (id) => picked.push(id), nuevo: true, enSesion: true }));
    expect(container.textContent).toBe(''); // sin etiquetas
    const nav = screen.getByTestId('bottom-nav-compact'); expect(nav.className).toContain('fixed'); expect(nav.className).toContain('bottom-0');
    const b = screen.getByRole('button', { name: 'Historial' }); expect(b.className).toContain('h-[52px]'); b.click(); expect(picked).toEqual(['history']);
    expect(screen.getByRole('button', { name: 'Rutinas' }).getAttribute('aria-current')).toBeNull(); // dentro de la sesión ninguna va marcada
  });
});

describe('BottomNav compacta con las 4 pestañas', () => {
  it('dos pestañas, el hueco central y dos pestañas', async () => {
    const { Layers, TrendingUp } = await import('lucide-react');
    const four = [...tabs, { id: 'blocks', label: 'Bloques', icon: Layers }, { id: 'work', label: 'Fuerza', icon: TrendingUp }];
    render(React.createElement(BottomNav, { tabs: four, activeTab: 'routines', isTraining: true, onSelect: () => {}, nuevo: true, enSesion: true }));
    const kids = [...screen.getByTestId('bottom-nav-compact').firstChild.children];
    expect(kids.map((k) => (k.getAttribute('aria-hidden') === 'true' ? 'hueco' : k.getAttribute('aria-label')))).toEqual(['Rutinas', 'Historial', 'hueco', 'Bloques', 'Fuerza', 'Ir a la serie en curso']); // + el botón central (siempre, absoluto sobre el hueco)
  });
});

describe('App: cuándo va compacta', () => {
  let App; let db; let setSetting; let useSessionStore; let useDesignStore;
  const routine = { id: null, name: 'LEGS', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 90, sets: [{ id: 's1', type: 'normal', weight: '100', reps: '5', rpe: '', completed: false }] }] };
  beforeEach(async () => {
    ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js')); ({ setSetting } = await import('../src/db/repository.js'));
    ({ useSessionStore } = await import('../src/stores/sessionStore.js')); ({ useDesignStore } = await import('../src/stores/designStore.js'));
  });
  const mount = async (flag, withSession) => {
    cleanup(); await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
    await setSetting('newDesign', flag); await setSetting('activeTab', 'routines');
    useDesignStore.setState({ newDesign: false }); useSessionStore.setState({ session: null, lastDeleted: null });
    if (withSession) useSessionStore.getState().startSession(routine);
    render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  };
  it('compacta con el diseño nuevo y sesión activa; cuatro íconos sin sesión; normal con el interruptor apagado', async () => {
    await mount(true, true); await waitFor(() => expect(screen.queryByTestId('bottom-nav-compact')).toBeTruthy(), { timeout: 5000 });
    const main = document.querySelector('main'); expect(main.className).toContain('pb-[calc(7.25rem');
    expect(screen.queryByTestId('go-current')).toBeTruthy(); // con sesión: el botón central siempre
    await mount(true, false); await waitFor(() => expect(screen.queryByTestId('bottom-nav-plain')).toBeTruthy()); expect(screen.queryByTestId('bottom-nav-compact')).toBeNull(); expect(screen.queryByTestId('go-current')).toBeNull(); // fuera de la sesión no aparece
    await mount(false, true); await waitFor(() => expect(screen.queryByText('Historial')).toBeTruthy()); expect(screen.queryByTestId('bottom-nav-compact')).toBeNull();
  }, 90000);
});

describe('AdvancedTimer: la burbuja y la barra compacta', () => {
  it('apagado: la burbuja abajo a la derecha sube 80 px de la barra normal, como siempre; encendido NO se dibuja (el descanso es la fila, la hoja y el ícono de la barra)', async () => {
    const { default: AdvancedTimer } = await import('../src/features/AdvancedTimer.jsx');
    const { useDesignStore } = await import('../src/stores/designStore.js'); const { useSessionStore } = await import('../src/stores/sessionStore.js');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 }); Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    localStorage.clear(); useSessionStore.setState({ session: { id: 's', exercises: [] }, hydrated: true });
    const bubble = () => document.querySelector('div.fixed.top-0.left-0');
    const y = () => Number(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(bubble().style.transform)[2]);
    useDesignStore.setState({ newDesign: false }); const r = render(React.createElement(AdvancedTimer));
    expect(y()).toBe(800 - 56 - 80 - 16);
    act(() => { useDesignStore.setState({ newDesign: true }); }); expect(bubble()).toBeNull();
    act(() => { useDesignStore.setState({ newDesign: false }); }); expect(y()).toBe(800 - 56 - 80 - 16);
    r.unmount(); useSessionStore.setState({ session: null });
  });

  it('al arrastrar y soltar la burbuja abajo (apagado), se ancla con la barra normal (80)', async () => {
    const { default: AdvancedTimer } = await import('../src/features/AdvancedTimer.jsx');
    const { useDesignStore } = await import('../src/stores/designStore.js'); const { useSessionStore } = await import('../src/stores/sessionStore.js');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 }); Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    localStorage.clear(); useDesignStore.setState({ newDesign: false }); useSessionStore.setState({ session: { id: 's', exercises: [] }, hydrated: true });
    const r = render(React.createElement(AdvancedTimer)); const el = document.querySelector('div.fixed.top-0.left-0');
    fireEvent.mouseDown(el, { clientX: 100, clientY: 100 }); fireEvent.mouseMove(el, { clientX: 340, clientY: 700 }); fireEvent.mouseUp(el);
    expect(Number(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform)[2])).toBe(800 - 56 - 80 - 16);
    r.unmount(); useSessionStore.setState({ session: null });
  });
});
