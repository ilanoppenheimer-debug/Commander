// @vitest-environment jsdom
// E8: useSessionClose y useVolumeHint llamados directo (el cierre no usa ningún hook de React: son funciones que cierran sobre lo
// que reciben), para lo que la interfaz no alcanza: la red de seguridad de la sesión vacía, el redondeo de la duración corregida,
// qué series recibe cada escritura de plantilla y que los backups posteriores no se esperan.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const L = vi.hoisted(() => ({ slowTrigger: null, release: null, triggers: [] }));
vi.mock('../src/services/backupService', async (io) => {
  const m = await io();
  return { ...m, createAutoBackup: (t) => { L.triggers.push(t); return L.slowTrigger === t ? new Promise((r) => { L.release = () => r({ success: true }); }) : m.createAutoBackup(t); } };
});
vi.mock('../src/services/googleDriveService', async (io) => ({ ...(await io()), isSignedIn: async () => false, performDriveBackup: async () => {} }));

let db; let useSessionClose; let useVolumeHint; let store;
beforeAll(async () => {
  ({ db } = await import('../src/db/database.js'));
  ({ useSessionClose } = await import('../src/hooks/useSessionClose.js'));
  ({ useVolumeHint } = await import('../src/hooks/useVolumeHint.js'));
  ({ useSessionStore: store } = await import('../src/stores/sessionStore.js'));
});
beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())); L.slowTrigger = null; L.release = null; L.triggers.length = 0; });

const st = (id, weight, reps, completed) => ({ id, type: 'normal', weight, reps, rpe: '', completed });
const ex = (sets) => ({ id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets });
const routine = (name, id = 'r1') => ({ routineId: id, id, name, archived: false, lastPerformed: null, exercises: [ex([st('s1', 80, 5, false), st('s2', 70, 5, false)])] });
const props = (over = {}) => ({
  session: { id: 'session-1', name: 'LEGS', routineId: null, startTime: new Date(Date.now() - 45 * 60000).toISOString() },
  safeRoutines: [], showNotify: vi.fn(), storeFinish: vi.fn(), setShowPostSessionBanner: vi.fn(), pendingDurationSave: null, setPendingDurationSave: vi.fn(), ...over,
});

describe('useSessionClose', () => {
  it('sesión sin series completadas: aviso y nada se escribe (red de seguridad que la interfaz ya no deja alcanzar)', async () => {
    const p = props(); const c = useSessionClose(p);
    await c.handleFinishMission('LEGS', [ex([st('a', '100', '5', false)])], false);
    expect(p.showNotify).toHaveBeenCalledWith('Esta sesión no tiene series registradas: no se guardó', 'info');
    expect(await db.history.count()).toBe(0); expect(await db.backups.count()).toBe(0); expect(p.storeFinish).not.toHaveBeenCalled();
    await c.handleFinishMission('LEGS', 'no es una lista', false); // entrada inválida: igual que vacía
    expect(await db.history.count()).toBe(0);
  });

  it('las tres salidas del aviso de duración limpian el pendiente y guardan con la duración que corresponde', async () => {
    const completedSession = { historyId: 'hist-1', name: 'LEGS', completedAt: '2026-11-29T12:00:00Z', durationSec: 57600, exercises: [ex([st('a', '100', '5', true)])], routineId: null, blockIds: [] };
    const extras = { safeFinalExercises: completedSession.exercises, sessionName: 'LEGS', saveAsTemplate: false, untaggedCount: 0 };
    const run = async (name, ...args) => {
      await Promise.all(db.tables.map((t) => t.clear()));
      const p = props({ pendingDurationSave: { completedSession, extras } });
      await useSessionClose(p)[name](...args);
      expect(p.setPendingDurationSave).toHaveBeenCalledWith(null);
      return (await db.history.toArray())[0];
    };
    expect((await run('resolveDurationKeep')).durationSec).toBe(57600);
    expect('durationSec' in (await run('resolveDurationDiscard'))).toBe(false);
    expect((await run('resolveDurationCorrect', 1.01)).durationSec).toBe(61); // 1.01 min = 60.6 s → se redondea a 61
    const sin = props(); await useSessionClose(sin).resolveDurationKeep(); // sin pendiente: no hace nada
    expect(sin.setPendingDurationSave).not.toHaveBeenCalled();
  });

  it('actualizar plantilla recibe solo las series guardables; la plantilla nueva conserva lo planificado, con nombre único', async () => {
    await db.routines.add(routine('TORSO', 'r-torso'));
    await db.routines.add(routine('LEGS', 'r-legs'));
    const hecho = [ex([st('s1', '85', '5', true), st('s2', '75', '9', false)])]; // la 2ª serie no se hizo: su 9 reps no debe llegar a la plantilla
    const p = props({ session: { id: 's', name: 'TORSO', routineId: 'r-torso', startTime: new Date(Date.now() - 600000).toISOString() }, safeRoutines: await db.routines.toArray() });
    await useSessionClose(p).handleFinishMission('TORSO', hecho, { updateRoutineId: 'r-torso' });
    const extra = { id: 'e9', name: 'Ejercicio extra', equipment: 'cable', tag: 'accessory', sets: [st('z1', '10', '10', false)] }; // ninguna serie hecha: no debe entrar a la plantilla
    await useSessionClose(props({ session: p.session, safeRoutines: await db.routines.toArray() })).handleFinishMission('TORSO', [...hecho, extra], { updateRoutineId: 'r-torso' });
    expect((await db.routines.where('routineId').equals('r-torso').first()).exercises.map((e) => e.name)).toEqual(['Sentadilla']);
    const t = (await db.routines.where('routineId').equals('r-torso').first()).exercises[0].sets;
    expect(t.map((s) => [s.weight, s.reps])).toEqual([[85, 5], [70, 5]]); // la serie 2 queda como estaba (70×5)
    // plantilla nueva desde otra sesión: toda la planificación, en 0, y con el nombre repetido ya resuelto
    const libre = [ex([st('a', '100', '5', true), st('b', '90', '6', false)])];
    const q = props({ safeRoutines: await db.routines.toArray() });
    await useSessionClose(q).handleFinishMission('LEGS', libre, true);
    const nueva = (await db.routines.toArray()).find((r) => r.routineId.startsWith('routine-'));
    expect(nueva.name).not.toBe('LEGS'); expect(nueva.name).toMatch(/LEGS/);
    expect(nueva.exercises[0].sets.length).toBe(2); expect(nueva.exercises[0].sets.every((s) => s.weight === 0 && s.reps === 0)).toBe(true);
  });

  it('los backups posteriores al guardado no se esperan (el cierre termina aunque sigan en curso)', async () => {
    L.slowTrigger = 'session-completed';
    const p = props();
    await useSessionClose(p).handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false); // si esperara el backup lento, este await no volvería
    expect(await db.history.count()).toBe(1);
    expect(p.storeFinish).toHaveBeenCalledTimes(1); expect(p.setShowPostSessionBanner).toHaveBeenCalledWith(true);
    expect(L.triggers).toEqual(['pre-data-sprint', 'session-completed']);
    L.release?.();
  });
});

describe('useVolumeHint', () => {
  it('avisa al subir el contador de sesiones iniciadas (5 s, tipo info) y no antes', () => {
    store.setState({ volumeHintNonce: 0 });
    const showNotify = vi.fn();
    renderHook(() => useVolumeHint(showNotify));
    expect(showNotify).not.toHaveBeenCalled();
    act(() => store.setState({ volumeHintNonce: 1 }));
    expect(showNotify).toHaveBeenCalledTimes(1);
    expect(showNotify).toHaveBeenCalledWith('🔊 Subí el volumen multimedia: la alarma usa ese canal', 'info', 5000);
    act(() => store.setState({ volumeHintNonce: 2 }));
    expect(showNotify).toHaveBeenCalledTimes(2);
  });
});
