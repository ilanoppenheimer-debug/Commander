// @vitest-environment jsdom
// Dibujo de la carga para pesa rusa (equipment 'kettlebell'): antes no mostraba nada. Reusa el MISMO ícono que el botón central de la barra (KettlebellIcon).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { screen, render, cleanup } from '@testing-library/react';
import React from 'react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { LoadDrawing } from '../src/components/session-new/LoadDrawing.jsx';
import { KettlebellIcon } from '../src/components/session-new/KettlebellIcon.jsx';
import BottomNav from '../src/components/layout/BottomNav.jsx';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...extra });
const kb = (equipment) => ({ id: null, name: 'KB', exercises: [
  { id: 'e1', name: 'Swing', equipment, restSeconds: 30, sets: [st('a1', { weight: '16', reps: '10' })] },
  { id: 'e2', name: 'Goblet', equipment: 'kettlebell', restSeconds: 30, sets: [st('b1', { weight: '12', reps: '10' })] },
] });
let designMod;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); designMod = await import('../src/stores/designStore.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => { const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js'); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup(); designMod.useDesignStore.setState({ newDesign: false }); });
const bootN = (equipment) => { designMod.useDesignStore.setState({ newDesign: true }); return boot({ routine: kb(equipment), view: 'new' }); };
const sig = (svg) => [...svg.querySelectorAll('path,circle,rect')].map((n) => n.outerHTML).join('');

describe('LoadDrawing · kettlebell', () => {
  it('kettlebell dibuja la pesa rusa (decorativa, aria-hidden); grande y chica; otros implementos sin cambios', () => {
    const { container, rerender } = render(React.createElement(LoadDrawing, { equipment: 'kettlebell' }));
    const el = container.querySelector('[data-testid="load-kettlebell"]'); expect(el).toBeTruthy(); expect(el.getAttribute('aria-hidden')).toBe('true'); expect(el.className).toContain('text-ic-text');
    expect(el.querySelector('svg').getAttribute('width')).toBe('136');
    rerender(React.createElement(LoadDrawing, { equipment: 'kettlebell', small: true })); expect(container.querySelector('[data-testid="load-kettlebell"] svg').getAttribute('width')).toBe('28');
    for (const e of ['bodyweight', 'band', 'smith', 'landmine', 'other', undefined]) { rerender(React.createElement(LoadDrawing, { equipment: e })); expect(container.querySelector('[data-testid="load-kettlebell"]')).toBeNull(); }
    rerender(React.createElement(LoadDrawing, { equipment: 'dumbbell' })); expect(container.querySelector('[data-testid="load-dumbbell"]')).toBeTruthy();
  });

  it('es el MISMO ícono que el botón central de la barra (un solo componente)', () => {
    const { container } = render(React.createElement(LoadDrawing, { equipment: 'kettlebell' }));
    const a = sig(container.querySelector('svg')); expect(a).toBe(sig(render(React.createElement(KettlebellIcon)).container.querySelector('svg')));
    cleanup();
    render(React.createElement(BottomNav, { tabs: [{ id: 'routines', label: 'R', icon: () => null }, { id: 'h', label: 'H', icon: () => null }], activeTab: 'routines', isTraining: true, onSelect: () => {}, nuevo: true, enSesion: true }));
    expect(sig(screen.getByTestId('go-current').querySelector('svg'))).toBe(a);
  });

  it('en la tarjeta: la serie actual de una pesa rusa lleva el dibujo; la fila plegada (chica) también; con otro implemento no', async () => {
    let a = await bootN('kettlebell');
    expect(document.querySelectorAll('[data-testid="load-kettlebell"]').length).toBe(2); // serie actual (Swing) + fila plegada (Goblet)
    expect([...document.querySelectorAll('[data-testid="load-kettlebell"] svg')].map((s) => s.getAttribute('width')).sort()).toEqual(['136', '28']);
    a.stop(); cleanup();
    a = await bootN('bodyweight');
    expect(document.querySelectorAll('[data-testid="load-kettlebell"]').length).toBe(1); // solo la fila plegada de Goblet
    a.stop();
  }, 90000);
});
