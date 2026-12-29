// @vitest-environment jsdom
// Superset con un miembro de TIEMPO como tarjeta de grupo (zona 1 · F3): cuando toca el de tiempo, arriba va el bloque del reloj; en la fila del miembro, sus series como 0:45.
// Paridad con la vista actual en el turno del grupo, «HECHA · SIGUE» y el descanso tras el último (misma secuencia por UI en las dos vistas).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { fireEvent, screen, within, cleanup } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { timerKey } from '../src/utils/timedSetTimerStorage.js';

const LOG = [];
vi.mock('../src/utils/wakeLock.js', async (orig) => {
  const m = await orig();
  return { ...m, acquireWakeLock: (o) => { LOG.push(`wake+ ${o}`); return m.acquireWakeLock(o); }, releaseWakeLock: (o) => { LOG.push(`wake- ${o}`); return m.releaseWakeLock(o); } };
});
vi.mock('../src/services/audioService.js', async (orig) => ({ ...(await orig()), playHoldTargetBeep: () => { LOG.push('beep'); } }));

const CU = 'Curl Bayesiano'; const PL = 'Plancha'; const LA = 'Laterales polea';
const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', seconds: '', companionValue: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'ACC', exercises: [
  { id: 'e-cu', name: CU, equipment: 'dumbbell', restSeconds: 45, supersetId: 'g1', sets: [st('a1', { weight: '20', reps: '10' }), st('a2', { weight: '20', reps: '10' })] },
  { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, supersetId: 'g1', sets: [st('b1', { targetSeconds: 45 }), st('b2', { targetSeconds: 45 })] },
  { id: 'e-la', name: LA, equipment: 'cable', restSeconds: 90, sets: [st('c1', { weight: '7.5', reps: '15' })] },
] });
let metaMod;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); metaMod = await import('../src/constants/exerciseMetadata.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup();
});
const bootV = (view, rt) => boot({ routine: rt ? rt() : routine(), view, before: () => { metaMod.setMeasurement(PL, 'time'); metaMod.setCompanion(PL, 'difficulty'); metaMod.setTimedMode(PL, 'timer'); } });
const at = async (a, s) => { a.tick(s); await a.wait(330); };
const holdKeys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => k?.startsWith('ironcmdr_timedset_timer_')).sort();
const wakeLog = (log) => { const held = new Set(log.filter((l) => l.startsWith('wake+')).map((l) => l.slice(6))); return log.filter((l, i, arr) => (l === 'beep' || held.has(l.slice(6))) && l !== arr[i - 1]); };
const members = (a) => ['e-cu', 'e-pl'].map((id) => a.store().exercises.find((e) => e.id === id).sets.map((s) => ({ seconds: s.seconds || '', completed: !!s.completed, weight: s.weight || '' })));
const outcome = (a) => ({ sets: members(a), events: a.events.splice(0).map((e) => `${e.exerciseName}:${e.seconds}:${e.next ?? ''}`), keys: holdKeys(), log: wakeLog(LOG.splice(0)) });

// Una ronda completa por vista: A (reps) → B (tiempo, corriendo y completar con HECHA) → descanso del último.
const oldCard = (a, n) => within(a.card(n));
const V = {
  old: {
    doneA: (a, i) => a.click(oldCard(a, CU).getAllByLabelText(/^(Completar|Desmarcar)$/)[i]),
    startB: (a, i = 0) => a.click(oldCard(a, PL).getAllByLabelText(/^(Iniciar timer|Cancelar timer|Detener timer|Descartar tiempo y reintentar|Editando tiempo)$/)[i]),
    doneB: (a, i) => a.click(oldCard(a, PL).getAllByLabelText(/^(Completar|Desmarcar)$/)[i]),
  },
  new: {
    doneA: (a) => a.click(screen.getByRole('button', { name: /^HECHA/ })),
    startB: (a) => a.click(screen.getByLabelText('Iniciar timer')),
    doneB: (a) => a.click(screen.getByRole('button', { name: /^HECHA/ })),
  },
};

describe('paridad con la vista actual', () => {
  const same = async (fn) => {
    const run = async (view) => { const a = await bootV(view); window.__a = a; LOG.length = 0; a.events.length = 0; await fn(a, V[view]); const o = outcome(a); a.stop(); return o; };
    const o = await run('old'); const n = await run('new'); if (process.env.DBG) console.log(JSON.stringify({ o, n })); expect(n).toEqual(o); return n;
  };

  it('turno del grupo y descanso tras el último: A, B con el hold corriendo, descanso con «B · 60 s» y lo que sigue', async () => {
    const r = await same(async (a, v) => {
      await v.doneA(a, 0); expect(a.events).toHaveLength(0); // A no es el último del grupo: sin descanso
      await v.startB(a); await at(a, 14);
      await v.doneB(a, 0);
    });
    expect(r.events).toEqual([expect.stringMatching(/^Plancha:60:Curl Bayesiano · serie 2$/)]);
    expect(r.sets[1][0]).toMatchObject({ completed: true }); expect(Number(r.sets[1][0].seconds)).toBeGreaterThan(5); expect(r.keys).toEqual([]);
  }, 120000);

  it('dos rondas: el descanso sale tras cada B y la ronda 2 repite el turno (A → B)', async () => {
    const r = await same(async (a, v) => {
      await v.doneA(a, 0); await v.startB(a); await at(a, 10); await v.doneB(a, 0);
      await v.doneA(a, 1); await v.startB(a, 1); await at(a, 10); await v.doneB(a, 1);
    });
    expect(r.events).toHaveLength(2); expect(r.sets.flat().every((s) => s.completed)).toBe(true);
  }, 120000);

  it('un hold corriendo en B no deja arrancar el descanso hasta que se completa (corriendo → HECHA lo detiene y guarda)', async () => {
    const r = await same(async (a, v) => {
      await v.doneA(a, 0); await v.startB(a); await at(a, 8);
      expect(a.events).toHaveLength(0);
      await v.doneB(a, 0);
    });
    expect(r.events).toHaveLength(1);
  }, 120000);
});

describe('tarjeta de grupo con un miembro de tiempo', () => {
  const hecha = () => screen.getByRole('button', { name: /^HECHA/ });
  const clockState = () => document.querySelector('[data-clock]')?.getAttribute('data-clock');

  it('es UNA tarjeta de grupo (sin caer a miembros sueltos): dueto, ronda 1 de 2, y descanso del último', async () => {
    const a = await bootV('new');
    expect(screen.getByText('DUETO', { exact: false })).toBeTruthy(); expect(document.querySelector('section span.tracking-normal').textContent).toBe('· ronda 1 de 2');
    expect(screen.getByText('Descanso al terminar B · 1:00')).toBeTruthy();
    expect(document.querySelectorAll('section').length).toBe(1);
    a.stop();
  }, 60000);

  it('cuando toca A (reps) va su peso grande y HECHA · SIGUE B; al hacerla toca B: arriba el bloque del reloj y HECHA · SIGUE A', async () => {
    const a = await bootV('new');
    expect(screen.getByRole('heading', { name: CU })).toBeTruthy(); expect(clockState()).toBeUndefined(); expect(hecha().textContent).toBe('HECHA · SIGUE B');
    await a.click(hecha());
    expect(screen.getByRole('heading', { name: PL })).toBeTruthy(); expect(clockState()).toBe('idle');
    expect(screen.getByLabelText('Tiempo de la serie').textContent).toBe('0:45');
    ['Baja', 'Media', 'Alta'].forEach((n) => expect(screen.getByRole('button', { name: n })).toBeTruthy());
    expect(hecha().textContent).toBe('HECHA · SIGUE A'); expect(hecha().disabled).toBe(true); // sin tiempo, gris
    a.stop();
  }, 60000);

  it('en la fila del miembro de tiempo las series van como 0:45 (el tiempo real una vez hecha); tocar una escribe su resultado con el teclado de segundos', async () => {
    const a = await bootV('new');
    const row = (n) => screen.getByLabelText(`Series de ${n}`).closest('div');
    expect(within(row(PL)).getByLabelText(`Editar ${PL} serie 1`).textContent).toBe('0:45');
    await a.click(within(row(PL)).getByLabelText(`Editar ${PL} serie 2`));
    for (const d of '30') await a.click(screen.getByRole('button', { name: d }));
    await a.click(screen.getByRole('button', { name: 'Listo' }));
    expect(members(a)[1][1].seconds).toBe('30'); expect(within(row(PL)).getByLabelText(`Editar ${PL} serie 2`).textContent).toBe('0:30');
    a.stop();
  }, 60000);

  it('HECHA corriendo en B detiene, guarda y pasa el turno (HECHA · SIGUE A → ronda 2); desmarcar un tiempo hecho usa completeTimedSet', async () => {
    const a = await bootV('new');
    await a.click(hecha()); await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 14);
    expect(clockState()).toBe('running'); expect(hecha().disabled).toBe(false);
    await a.click(hecha());
    expect(members(a)[1][0].completed).toBe(true); expect(Number(members(a)[1][0].seconds)).toBeGreaterThan(5);
    expect(screen.getByRole('heading', { name: CU })).toBeTruthy(); expect(document.querySelector('section span.tracking-normal').textContent).toBe('· ronda 2 de 2');
    const row = screen.getByLabelText(`Series de ${PL}`).closest('div');
    await a.click(within(row).getByLabelText('Desmarcar')); a.events.length = 0;
    expect(members(a)[1][0].completed).toBe(false); expect(a.events).toHaveLength(0); // desmarcar no arranca descanso
    a.stop();
  }, 90000);

  it('con un hold corriendo en B la tarjeta del grupo sigue abierta y otro ejercicio no la reemplaza («Tiempo en curso»)', async () => {
    const a = await bootV('new');
    await a.click(hecha()); await a.click(screen.getByLabelText('Iniciar timer'));
    await a.click(screen.getByRole('button', { name: /Laterales polea/ }));
    expect(screen.queryByRole('heading', { name: LA })).toBeNull(); expect(screen.getByRole('heading', { name: PL })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Laterales polea/ }).textContent).toContain('Tiempo en curso');
    a.stop();
  }, 60000);

  it('la hoja de series del miembro de tiempo lista tiempos (no peso × reps) y la de reps sigue igual', async () => {
    const a = await bootV('new');
    await a.click(screen.getByLabelText(`Series de ${PL}`));
    const sheet = screen.getByRole('dialog', { name: `Series de ${PL}` });
    expect(within(sheet).getAllByLabelText(/^Editar serie/).map((b) => b.textContent)).toEqual(['0:45', '0:45']);
    fireEvent.keyDown(document, { key: 'Escape' }); await a.settle();
    await a.click(screen.getByLabelText(`Series de ${CU}`));
    expect(within(screen.getByRole('dialog', { name: `Series de ${CU}` })).getAllByLabelText(/^Editar serie/).map((b) => b.textContent)).toEqual(['20 × 10', '20 × 10']);
    a.stop();
  }, 60000);

  it('dos miembros de tiempo: al pasar el turno el bloque del reloj parte limpio (no arrastra el tiempo ni el objetivo del anterior)', async () => {
    const rt = () => ({ id: null, name: 'X', exercises: [
      { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, supersetId: 'g1', sets: [st('b1', { targetSeconds: 45 }), st('b2', { targetSeconds: 45 })] },
      { id: 'e-ho', name: 'Hollow hold', equipment: 'bodyweight', restSeconds: 60, supersetId: 'g1', sets: [st('h1', { targetSeconds: 30 }), st('h2', { targetSeconds: 30 })] },
    ] });
    const a = await boot({ routine: rt(), view: 'new', before: () => { metaMod.setMeasurement(PL, 'time'); metaMod.setMeasurement('Hollow hold', 'time'); metaMod.setCompanion(PL, 'difficulty'); metaMod.setCompanion('Hollow hold', 'difficulty'); } });
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 14);
    await a.click(screen.getByRole('button', { name: 'Media' }));
    await a.click(hecha()); // pasa a Hollow hold
    expect(screen.getByRole('heading', { name: 'Hollow hold' })).toBeTruthy();
    expect(clockState()).toBe('idle'); expect(screen.getByLabelText('Tiempo de la serie').textContent).toBe('0:30');
    expect(screen.getByRole('button', { name: 'Media' }).getAttribute('aria-pressed')).toBe('false'); // la dificultad de Plancha no pasa a Hollow
    a.stop();
  }, 90000);

  it('dos miembros de tiempo: un hold detenido que ya tenía el siguiente miembro se restaura al llegarle el turno', async () => {
    const rt = () => ({ id: null, name: 'X', exercises: [
      { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, supersetId: 'g1', sets: [st('b1', { targetSeconds: 45 })] },
      { id: 'e-ho', name: 'Hollow hold', equipment: 'bodyweight', restSeconds: 60, supersetId: 'g1', sets: [st('h1', { targetSeconds: 30 })] },
    ] });
    const a = await boot({ routine: rt(), view: 'new', before: () => { metaMod.setMeasurement(PL, 'time'); metaMod.setMeasurement('Hollow hold', 'time'); } });
    localStorage.setItem(timerKey('e-ho', 1), JSON.stringify({ startedAt: Date.now() - 60000, stoppedAt: Date.now() - 20000 })); // pendiente de 35 s
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 10);
    await a.click(hecha());
    expect(screen.getByRole('heading', { name: 'Hollow hold' })).toBeTruthy();
    expect(clockState()).toBe('repeat'); expect(screen.getByLabelText('Tiempo de la serie').textContent).toBe('0:35');
    a.stop();
  }, 90000);

  it('el objetivo escrito en el miembro de tiempo se guarda en sus series sin hacer (y no en las del otro miembro)', async () => {
    const a = await bootV('new');
    await a.click(hecha()); await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo'));
    const goal = (id) => a.store().exercises.find((e) => e.id === id).sets.map((x) => x.goalSeconds ?? null);
    expect(goal('e-pl')).toEqual([60, 60]); expect(goal('e-cu')).toEqual([null, null]);
    expect(within(screen.getByLabelText(`Series de ${PL}`).closest('div')).getByLabelText(`Editar ${PL} serie 2`).textContent).toBe('1:00');
    a.stop();
  }, 60000);

  it('el grupo cuyo primer turno es de tiempo abre con el reloj; un grupo sin tiempo no tiene reloj', async () => {
    const rt = () => ({ id: null, name: 'X', exercises: [
      { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, supersetId: 'g1', sets: [st('b1', { targetSeconds: 45 })] },
      { id: 'e-cu', name: CU, equipment: 'dumbbell', restSeconds: 45, supersetId: 'g1', sets: [st('a1', { weight: '20', reps: '10' })] },
    ] });
    const a = await bootV('new', rt);
    expect(clockState()).toBe('idle'); expect(hecha().textContent).toBe('HECHA · SIGUE B');
    a.stop();
  }, 60000);
});
