// @vitest-environment jsdom
// E8: useSessionClose y useVolumeHint llamados directo (el cierre no usa ningún hook de React: son funciones que cierran sobre lo
// que reciben), para lo que la interfaz no alcanza: la red de seguridad de la sesión vacía, el redondeo de la duración corregida,
// qué series recibe cada escritura de plantilla y que los backups posteriores no se esperan.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const L = vi.hoisted(() => ({ slowTrigger: null, release: null, triggers: [], failBlocks: false }));
vi.mock('../src/services/backupService', async (io) => {
  const m = await io();
  return { ...m, createAutoBackup: (t) => { L.triggers.push(t); return L.slowTrigger === t ? new Promise((r) => { L.release = () => r({ success: true }); }) : m.createAutoBackup(t); } };
});
vi.mock('../src/db/blocks', async (io) => { const m = await io(); return { ...m, getActiveBlocks: (...a) => (L.failBlocks ? Promise.reject(new Error('bloques')) : m.getActiveBlocks(...a)) }; });
vi.mock('../src/services/googleDriveService', async (io) => ({ ...(await io()), isSignedIn: async () => false, performDriveBackup: async () => {} }));

let db; let useSessionClose; let useVolumeHint; let store; let saveClosedSession; let closeIdsFor;
beforeAll(async () => {
  ({ db } = await import('../src/db/database.js'));
  ({ useSessionClose } = await import('../src/hooks/useSessionClose.js'));
  ({ useVolumeHint } = await import('../src/hooks/useVolumeHint.js'));
  ({ useSessionStore: store } = await import('../src/stores/sessionStore.js'));
  ({ saveClosedSession } = await import('../src/db/repository.js'));
  ({ closeIdsFor } = await import('../src/utils/sessionCompletion.js'));
});
beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())); L.slowTrigger = null; L.release = null; L.triggers.length = 0; L.failBlocks = false; });

const st = (id, weight, reps, completed) => ({ id, type: 'normal', weight, reps, rpe: '', completed });
const ex = (sets) => ({ id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets });
const routine = (name, id = 'r1') => ({ routineId: id, id, name, archived: false, lastPerformed: null, exercises: [ex([st('s1', 80, 5, false), st('s2', 70, 5, false)])] });
// el hook usa useRef: se llama dentro de un componente de prueba y se devuelve su resultado
const use = (p) => renderHook(() => useSessionClose(p)).result.current;
const props = (over = {}) => ({
  session: { id: 'session-1795953600000', name: 'LEGS', routineId: null, startTime: new Date(Date.now() - 45 * 60000).toISOString() },
  safeRoutines: [], showNotify: vi.fn(), storeFinish: vi.fn(), setShowPostSessionBanner: vi.fn(), pendingDurationSave: null, setPendingDurationSave: vi.fn(), confirm: vi.fn(async () => true), ...over,
});

describe('useSessionClose', () => {
  it('sesión sin series completadas: aviso y nada se escribe (red de seguridad que la interfaz ya no deja alcanzar)', async () => {
    const p = props(); const c = use(p);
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
      await use(p)[name](...args);
      expect(p.setPendingDurationSave).toHaveBeenCalledWith(null);
      return (await db.history.toArray())[0];
    };
    expect((await run('resolveDurationKeep')).durationSec).toBe(57600);
    expect('durationSec' in (await run('resolveDurationDiscard'))).toBe(false);
    expect((await run('resolveDurationCorrect', 1.01)).durationSec).toBe(61); // 1.01 min = 60.6 s → se redondea a 61
    const sin = props(); await use(sin).resolveDurationKeep(); // sin pendiente: no hace nada
    expect(sin.setPendingDurationSave).not.toHaveBeenCalled();
  });

  it('actualizar plantilla recibe solo las series guardables; la plantilla nueva conserva lo planificado, con nombre único', async () => {
    await db.routines.add(routine('TORSO', 'r-torso'));
    await db.routines.add(routine('LEGS', 'r-legs'));
    const hecho = [ex([st('s1', '85', '5', true), st('s2', '75', '9', false)])]; // la 2ª serie no se hizo: su 9 reps no debe llegar a la plantilla
    const p = props({ session: { id: 's', name: 'TORSO', routineId: 'r-torso', startTime: new Date(Date.now() - 600000).toISOString() }, safeRoutines: await db.routines.toArray() });
    await use(p).handleFinishMission('TORSO', hecho, { updateRoutineId: 'r-torso' });
    const extra = { id: 'e9', name: 'Ejercicio extra', equipment: 'cable', tag: 'accessory', sets: [st('z1', '10', '10', false)] }; // ninguna serie hecha: no debe entrar a la plantilla
    await use(props({ session: p.session, safeRoutines: await db.routines.toArray() })).handleFinishMission('TORSO', [...hecho, extra], { updateRoutineId: 'r-torso' });
    expect((await db.routines.where('routineId').equals('r-torso').first()).exercises.map((e) => e.name)).toEqual(['Sentadilla']);
    const t = (await db.routines.where('routineId').equals('r-torso').first()).exercises[0].sets;
    expect(t.map((s) => [s.weight, s.reps])).toEqual([[85, 5], [70, 5]]); // la serie 2 queda como estaba (70×5)
    // plantilla nueva desde otra sesión: toda la planificación, en 0, y con el nombre repetido ya resuelto
    const libre = [ex([st('a', '100', '5', true), st('b', '90', '6', false)])];
    const q = props({ safeRoutines: await db.routines.toArray() });
    await use(q).handleFinishMission('LEGS', libre, true);
    const nueva = (await db.routines.toArray()).find((r) => r.routineId.startsWith('routine-'));
    expect(nueva.name).not.toBe('LEGS'); expect(nueva.name).toMatch(/LEGS/);
    expect(nueva.exercises[0].sets.length).toBe(2); expect(nueva.exercises[0].sets.every((s) => s.weight === 0 && s.reps === 0)).toBe(true);
  });

  it('los backups posteriores al guardado no se esperan (el cierre termina aunque sigan en curso)', async () => {
    L.slowTrigger = 'session-completed';
    const p = props();
    await use(p).handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false); // si esperara el backup lento, este await no volvería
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
    expect(showNotify).toHaveBeenCalledWith('🔊 Sube el volumen multimedia: la alarma usa ese canal', 'info', 5000);
    act(() => store.setState({ volumeHintNonce: 2 }));
    expect(showNotify).toHaveBeenCalledTimes(2);
  });
});

describe('cierre idempotente', () => {
  const sesion = (id = 'session-1795953600000') => ({ id, name: 'LEGS', routineId: null, startTime: new Date(Date.now() - 45 * 60000).toISOString() });

  it('closeIdsFor: derivan del id de la sesión; sin ese formato cae a la hora actual', () => {
    expect(closeIdsFor({ id: 'session-1795953600000' }, 5)).toEqual({ historyId: 'hist-1795953600000', newRoutineId: 'routine-1795953600000-s' });
    expect(closeIdsFor({ id: 'otra-cosa' }, 5)).toEqual({ historyId: 'hist-5', newRoutineId: null });
    expect(closeIdsFor(null, 7)).toEqual({ historyId: 'hist-7', newRoutineId: null });
    expect(closeIdsFor({ id: 'session-12x' }, 9).historyId).toBe('hist-9');
  });

  it('saveClosedSession: inserta la primera vez y después reemplaza la MISMA fila por historyId (sin tocar las demás)', async () => {
    await db.history.add({ historyId: 'otra', name: 'OTRA', completedAt: '2026-01-01T00:00:00Z', exercises: [] });
    await saveClosedSession({ historyId: 'hist-1', name: 'A', completedAt: 'x', exercises: [] });
    const primera = await db.history.where('historyId').equals('hist-1').toArray();
    await saveClosedSession({ historyId: 'hist-1', name: 'B', completedAt: 'y', exercises: [{ id: 'e' }] });
    const filas = await db.history.where('historyId').equals('hist-1').toArray();
    expect(filas.length).toBe(1); expect(filas[0]._id).toBe(primera[0]._id); expect(filas[0].name).toBe('B'); expect(filas[0].exercises.length).toBe(1);
    expect(await db.history.count()).toBe(2);
    expect((await db.history.where('historyId').equals('otra').first()).name).toBe('OTRA');
  });

  it('reintentar con otras series reemplaza la fila (gana el último cierre) y usa siempre el mismo historyId', async () => {
    const p = props({ session: sesion() });
    await use(p).handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false);
    await use(p).handleFinishMission('LEGS', [ex([st('a', '100', '5', true), st('b', '110', '3', true)])], false);
    const h = await db.history.toArray();
    expect(h.length).toBe(1); expect(h[0].historyId).toBe('hist-1795953600000'); expect(h[0].exercises[0].sets.length).toBe(2);
  });

  it('plantilla nueva con id derivado: reintentar actualiza la misma fila y no se renombra contra sí misma', async () => {
    const libre = [ex([st('a', '100', '5', true)])];
    await use(props({ session: sesion() })).handleFinishMission('PUSH', libre, true);
    const una = await db.routines.toArray();
    expect(una.length).toBe(1); expect(una[0].routineId).toBe('routine-1795953600000-s'); expect(una[0].name).toBe('PUSH');
    await use(props({ session: sesion(), safeRoutines: una })).handleFinishMission('PUSH', libre, true); // reintento con la plantilla ya en la lista
    const dos = await db.routines.toArray();
    expect(dos.length).toBe(1); expect(dos[0].name).toBe('PUSH');
  });

  it('una sola ejecución a la vez: un segundo cierre mientras hay uno en curso se ignora; después se libera, también tras una falla', async () => {
    L.slowTrigger = 'pre-data-sprint';
    const p = props({ session: sesion() }); const c = use(p);
    const primero = c.handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false);
    await new Promise((r) => setTimeout(r, 50));
    await c.handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false); // ignorado: no espera ni escribe
    expect(L.triggers).toEqual(['pre-data-sprint']); expect(await db.history.count()).toBe(0);
    L.release(); await primero;
    expect(await db.history.count()).toBe(1); expect(L.triggers.filter((t) => t === 'pre-data-sprint').length).toBe(1);
    L.slowTrigger = null;
    await c.handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false); // liberado: este sí corre (misma fila)
    expect(await db.history.count()).toBe(1); expect(L.triggers.filter((t) => t === 'pre-data-sprint').length).toBe(2);
    const roto = props({ session: sesion('session-1795953600001'), storeFinish: vi.fn(() => { throw new Error('falla'); }) });
    const cr = use(roto);
    await expect(cr.handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false)).rejects.toThrow('falla');
    roto.storeFinish.mockImplementation(() => {});
    await cr.handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false); // tras la falla se puede reintentar
    expect(roto.storeFinish).toHaveBeenCalledTimes(2);
  });

  it('las salidas del aviso de duración también corren de a una (un doble toque no repite las escrituras)', async () => {
    await db.routines.add(routine('TORSO', 'r-torso'));
    const completedSession = { historyId: 'hist-1795953600000', name: 'TORSO', completedAt: '2026-11-29T12:00:00Z', durationSec: 57600, exercises: [ex([st('a', '100', '5', true)])], routineId: 'r-torso', blockIds: [] };
    const extras = { safeFinalExercises: completedSession.exercises, sessionName: 'TORSO', saveAsTemplate: { updateRoutineId: 'r-torso' }, untaggedCount: 0 };
    for (const [name, args] of [['resolveDurationKeep', []], ['resolveDurationDiscard', []], ['resolveDurationCorrect', [30]]]) {
      L.triggers.length = 0; L.slowTrigger = 'pre-routine-update-from-session'; L.release = null;
      const c = use(props({ session: sesion(), pendingDurationSave: { completedSession, extras } }));
      const primero = c[name](...args);
      await new Promise((r) => setTimeout(r, 50));
      await c[name](...args); // ignorado mientras el primero sigue en curso
      expect(L.triggers.filter((t) => t === 'pre-routine-update-from-session').length, name).toBe(1);
      L.release(); await primero;
    }
  });

  it('si falla la lectura de bloques pregunta: "Guardar sin bloque" guarda con blockIds vacío; "Volver" no escribe datos', async () => {
    L.failBlocks = true;
    const si = props({ session: sesion(), confirm: vi.fn(async () => true) });
    await use(si).handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false);
    expect(si.confirm).toHaveBeenCalledTimes(1);
    expect(si.confirm.mock.calls[0][0]).toMatchObject({ confirmLabel: 'Guardar sin bloque', cancelLabel: 'Volver' });
    const h = await db.history.toArray(); expect(h.length).toBe(1); expect(h[0].blockIds).toEqual([]);
    await db.history.clear();
    const no = props({ session: sesion('session-1795953600002'), confirm: vi.fn(async () => false) });
    await use(no).handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false);
    expect(await db.history.count()).toBe(0); expect(no.storeFinish).not.toHaveBeenCalled(); expect(no.showNotify).not.toHaveBeenCalled();
    L.failBlocks = false;
    const ok = props({ session: sesion('session-1795953600003'), confirm: vi.fn(async () => true) });
    await use(ok).handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false);
    expect(ok.confirm).not.toHaveBeenCalled(); // sin falla no pregunta
  });
});

describe('useSessionClose: la sesión recién guardada llega al banner', () => {
  const settle = () => new Promise((r) => setTimeout(r, 500)); // los backups posteriores no se esperan: que terminen antes del test siguiente
  it('entrega la sesión recién guardada (la que se escribió en el historial) para que el banner abra su reporte', async () => {
    const setClosedSession = vi.fn();
    const p = props({ setClosedSession }); const c = use(p);
    await c.handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false);
    expect(setClosedSession).toHaveBeenCalledTimes(1);
    const row = (await db.history.toArray())[0];
    expect(setClosedSession.mock.calls[0][0]).toMatchObject({ historyId: row.historyId, name: 'LEGS', completedAt: row.completedAt, durationSec: row.durationSec });
    expect(setClosedSession.mock.calls[0][0].exercises).toEqual(row.exercises);
    expect(p.setShowPostSessionBanner).toHaveBeenCalledWith(true);
    await settle();
  });

  it('con la duración corregida en el aviso, el banner recibe la sesión con la duración corregida', async () => {
    const setClosedSession = vi.fn();
    const completedSession = { historyId: 'hist-9', name: 'LEGS', completedAt: '2026-11-29T12:00:00Z', durationSec: 57600, exercises: [ex([st('a', '100', '5', true)])], routineId: null, blockIds: [] };
    const extras = { safeFinalExercises: completedSession.exercises, sessionName: 'LEGS', saveAsTemplate: false, untaggedCount: 0 };
    await use(props({ setClosedSession, pendingDurationSave: { completedSession, extras } })).resolveDurationCorrect(50);
    expect(setClosedSession.mock.calls[0][0]).toMatchObject({ historyId: 'hist-9', durationSec: 3000 });
    await settle();
  });

  it('sin el setter (tests y llamadas antiguas) no falla', async () => {
    const c = use(props()); await c.handleFinishMission('LEGS', [ex([st('a', '100', '5', true)])], false);
    expect(await db.history.count()).toBe(1);
    await settle();
  });
});
