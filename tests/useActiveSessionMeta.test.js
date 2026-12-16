// @vitest-environment jsdom
import 'fake-indexeddb/auto';
// Escrituras de metadata del hook (tag, medición, compañero, modo del timer): guardan Y refrescan la vista.
// El golden no toca el interruptor del modo del timer (vive en el overlay de la serie por tiempo), así que
// este archivo lo cubre directamente.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useSessionStore, cancelPendingSessionPersist } from '../src/stores/sessionStore';
import { useActiveSession } from '../src/hooks/useActiveSession';
import { getExerciseMeta, getMeasurement, getCompanion, getTimedMode } from '../src/constants/exerciseMetadata';

const NAME = 'Plancha';
let renders;
const mount = () => renderHook(() => { renders += 1; return useActiveSession({ onFinishMission: () => {}, onDiscardSession: () => {}, history: [], showNotify: () => {} }); });

beforeEach(() => {
  localStorage.clear(); renders = 0;
  cancelPendingSessionPersist();
  useSessionStore.setState({ session: null, lastDeleted: null });
  useSessionStore.getState().startSession({ id: null, name: 'LIBRE', exercises: [
    { id: 'e1', name: NAME, equipment: 'bodyweight', restSeconds: 90, sets: [{ id: 's1', type: 'normal', seconds: '', completed: false }] },
  ] });
});
afterEach(() => { cleanup(); cancelPendingSessionPersist(); });

describe('useActiveSession · metadata', () => {
  it('modo del timer: se guarda y la vista se vuelve a renderizar', () => {
    const { result } = mount();
    const before = renders;
    act(() => { result.current.setExerciseTimedMode(NAME, 'timer'); });
    expect(getTimedMode(NAME)).toBe('timer');
    expect(renders).toBeGreaterThan(before);
  });

  it('medición: se guarda y la vista se vuelve a renderizar', () => {
    const { result } = mount();
    const before = renders;
    act(() => { result.current.setExerciseMeasurement(NAME, 'time'); });
    expect(getMeasurement(NAME)).toBe('time');
    expect(renders).toBeGreaterThan(before);
  });

  it('compañero: se guarda y la vista se vuelve a renderizar', () => {
    const { result } = mount();
    const before = renders;
    act(() => { result.current.setExerciseCompanion(NAME, 'hr'); });
    expect(getCompanion(NAME)).toBe('hr');
    expect(renders).toBeGreaterThan(before);
  });

  it('tag: se guarda como asignación manual y la vista se vuelve a renderizar', () => {
    const { result } = mount();
    const before = renders;
    act(() => { result.current.setExerciseTag(NAME, 'accessory'); });
    const meta = getExerciseMeta(NAME);
    expect(meta.defaultTag).toBe('accessory');
    expect(meta.tagOverride).toBe(true);
    expect(meta.tagAssignedBy).toBe('user-manual');
    expect(renders).toBeGreaterThan(before);
  });

  it('refreshBlocks vuelve a renderizar', () => {
    const { result } = mount();
    const before = renders;
    act(() => { result.current.refreshBlocks(); });
    expect(renders).toBeGreaterThan(before);
  });
});
