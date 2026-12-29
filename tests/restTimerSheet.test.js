// @vitest-environment jsdom
// La hoja del descanso (vista de useRestTimer): con un descanso que arranca por el evento de una serie se abre sola; un hold que arranca (cancel-rest-timer) con la hoja
// todavía abierta la cierra y resetea el descanso. (El golden del descanso cubre el resto; esto es lo que el golden no ve: la hoja abierta en el instante de cancelar.)
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import { useDesignStore } from '../src/stores/designStore.js';

beforeEach(() => { useDesignStore.setState({ newDesign: false }); }); // diseño anterior, encendido a propósito

vi.mock('../src/features/restBackground', async (orig) => ({ ...(await orig()), startBackground: async () => {}, stopBackground: () => {}, bgPreAlert: async () => false, bgComplete: () => {}, bgHandlesAlarm: () => false, bgAlarming: () => false }));
vi.mock('../src/services/audioService.js', async (orig) => ({ ...(await orig()), playTacticalAlarm: () => {}, playPreAlert: () => {}, stopAlarm: () => {} }));

let AdvancedTimer; let useSessionStore;
const sheet = () => document.querySelector('div.fixed.inset-0.z-\\[99\\]');
beforeEach(async () => {
  vi.useFakeTimers();
  ({ default: AdvancedTimer } = await import('../src/features/AdvancedTimer.jsx'));
  ({ useSessionStore } = await import('../src/stores/sessionStore.js'));
  localStorage.clear(); useSessionStore.setState({ session: { id: 's', exercises: [] }, hydrated: true });
});
afterEach(() => { cleanup(); useSessionStore.setState({ session: null }); vi.useRealTimers(); });
const mount = async () => { await act(async () => { render(React.createElement(AdvancedTimer)); }); };
const fire = (type, detail) => act(async () => { window.dispatchEvent(new CustomEvent(type, { detail })); });

describe('hoja del descanso', () => {
  it('el evento de una serie la abre sola y se cierra a los 3 s', async () => {
    await mount(); expect(sheet()).toBeNull();
    await fire('iron-cmdr:start-rest-timer', { seconds: 60, exerciseName: 'Sentadilla', next: null }); expect(sheet()).not.toBeNull();
    await act(async () => { vi.advanceTimersByTime(2900); }); expect(sheet()).not.toBeNull();
    await act(async () => { vi.advanceTimersByTime(200); }); expect(sheet()).toBeNull();
  });

  it('un hold que arranca con la hoja abierta la cierra y resetea el descanso; y su cierre automático ya no corre', async () => {
    await mount();
    await fire('iron-cmdr:start-rest-timer', { seconds: 60, exerciseName: 'Sentadilla', next: null }); expect(sheet()).not.toBeNull();
    await fire('iron-cmdr:cancel-rest-timer'); expect(sheet()).toBeNull(); expect(localStorage.getItem('ironcmdr_active_timer')).toBeNull();
    await fire('iron-cmdr:start-rest-timer', { seconds: 60, exerciseName: 'Sentadilla', next: null }); // abre otra vez
    await act(async () => { vi.advanceTimersByTime(2000); }); expect(sheet()).not.toBeNull();
  });

  it('el unmount limpia el cierre automático (sin avisos de estado tras desmontar)', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await mount(); await fire('iron-cmdr:start-rest-timer', { seconds: 60, exerciseName: 'X', next: null });
    cleanup(); await act(async () => { vi.advanceTimersByTime(5000); });
    expect(err).not.toHaveBeenCalled(); err.mockRestore();
  });
});
