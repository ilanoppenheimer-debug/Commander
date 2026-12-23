// @vitest-environment jsdom
// La barra del teléfono (position de la notificación) avanza con lo que PASÓ, con cualquiera de los dos diseños.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { startBackground, stopBackground, setBackgroundMode } from '../src/features/restBackground.js';

afterEach(() => { stopBackground(); setBackgroundMode('music'); vi.restoreAllMocks(); vi.unstubAllGlobals(); delete navigator.mediaSession; });

describe('notificación del descanso', () => {
  it.each([false, true])('newDesign=%s: position = total − restante', async (newDesign) => {
    const setPositionState = vi.fn();
    Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: { setPositionState, setActionHandler() {}, metadata: null, playbackState: 'none' } });
    vi.stubGlobal('MediaMetadata', class { constructor(x) { Object.assign(this, x); } });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
    vi.spyOn(console, 'info').mockImplementation(() => {});
    setBackgroundMode('locked');
    expect(await startBackground({ getSnapshot: () => ({ remainingSecs: 54, totalSecs: 60, name: 'X', newDesign }), onStop() {}, onDismiss() {} })).toBe(true);
    expect(setPositionState).toHaveBeenCalledWith({ duration: 60, playbackRate: 1, position: 6 });
  });
});
