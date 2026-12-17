// @vitest-environment jsdom
// «Diseño nuevo»: la burbuja del descanso (AdvancedTimer) se ancla abajo para no tapar la cabecera ni la tarjeta; apagado, queda como siempre.
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';

let AdvancedTimer; let useDesignStore; let useSessionStore;
const H = 800; const W = 390;
const pos = (el) => { const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform); return m ? { x: Number(m[1]), y: Number(m[2]) } : null; };
const bubble = (container) => container.querySelector('div.fixed.top-0.left-0');

beforeEach(async () => {
  ({ default: AdvancedTimer } = await import('../src/features/AdvancedTimer.jsx'));
  ({ useDesignStore } = await import('../src/stores/designStore.js'));
  ({ useSessionStore } = await import('../src/stores/sessionStore.js'));
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: W });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: H });
  localStorage.clear(); useDesignStore.setState({ newDesign: false });
  useSessionStore.setState({ session: { id: 's', exercises: [] }, hydrated: true });
});
afterEach(() => { cleanup(); useSessionStore.setState({ session: null }); });

describe('AdvancedTimer · esquina de la burbuja', () => {
  it('apagado: la esquina guardada se respeta (arriba a la derecha queda arriba)', () => {
    localStorage.setItem('timerCorner', 'tr');
    const { container } = render(React.createElement(AdvancedTimer));
    const p = pos(bubble(container));
    expect(p.y).toBeLessThan(H / 2); // arriba, como siempre
  });
  it('apagado: sin esquina guardada va abajo a la derecha (por defecto)', () => {
    const { container } = render(React.createElement(AdvancedTimer));
    const p = pos(bubble(container));
    expect(p.y).toBeGreaterThan(H / 2); expect(p.x).toBeGreaterThan(W / 2);
  });
  it('encendido: una esquina de arriba pasa abajo, del mismo lado, sin borrar lo guardado', () => {
    useDesignStore.setState({ newDesign: true });
    localStorage.setItem('timerCorner', 'tl');
    const { container } = render(React.createElement(AdvancedTimer));
    const p = pos(bubble(container));
    expect(p.y).toBeGreaterThan(H / 2); expect(p.x).toBeLessThan(W / 2);
    expect(localStorage.getItem('timerCorner')).toBe('tl');
  });
  it('encender y apagar el interruptor con la burbuja puesta la mueve y la devuelve', () => {
    localStorage.setItem('timerCorner', 'tr');
    const { container } = render(React.createElement(AdvancedTimer));
    const arriba = pos(bubble(container));
    act(() => { useDesignStore.setState({ newDesign: true }); });
    const abajo = pos(bubble(container));
    expect(abajo.y).toBeGreaterThan(H / 2); expect(abajo.x).toBe(arriba.x);
    act(() => { useDesignStore.setState({ newDesign: false }); });
    expect(pos(bubble(container))).toEqual(arriba);
  });
});
