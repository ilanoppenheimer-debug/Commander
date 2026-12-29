// @vitest-environment jsdom
// Serie de tiempo en la tarjeta de la vista NUEVA (zona 1 · F2): paridad con la vista actual (misma secuencia de toques → mismo store, mismos avisos de descanso,
// mismas claves de hold y mismo Wake Lock) y lo propio del diseño nuevo (reloj, −15/+15 antes de empezar, Cancelar, HECHA gris/volt, compañero, bloqueo de ejercicio).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { act, fireEvent, screen, within, cleanup } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { timerKey } from '../src/utils/timedSetTimerStorage.js';

const LOG = [];
vi.mock('../src/utils/wakeLock.js', async (orig) => {
  const m = await orig();
  return { ...m, acquireWakeLock: (o) => { LOG.push(`wake+ ${o}`); return m.acquireWakeLock(o); }, releaseWakeLock: (o) => { LOG.push(`wake- ${o}`); return m.releaseWakeLock(o); } };
});
vi.mock('../src/services/audioService.js', async (orig) => {
  const m = await orig();
  return { ...m, playHoldTargetBeep: () => { LOG.push('beep'); } };
});

const PL = 'Plancha'; const BI = 'Bicicleta'; const MX = 'Plancha lateral'; const CU = 'Curl';
const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', seconds: '', companionValue: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'TIEMPO', exercises: [
  { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [st('p1', { targetSeconds: 45, planned: { reps: '45s' } }), st('p2', { targetSeconds: 45, planned: { reps: '45s' } })] },
  { id: 'e-bi', name: BI, equipment: 'machine', restSeconds: 60, sets: [st('b1', { targetSeconds: 600 })] },
  { id: 'e-mx', name: MX, equipment: 'bodyweight', restSeconds: 60, sets: [st('m1', { planned: { reps: 'máx s' } })] },
  { id: 'e-cu', name: CU, equipment: 'dumbbell', restSeconds: 60, sets: [st('c1', { weight: '10', reps: '10' })] },
] });
let metaMod;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); metaMod = await import('../src/constants/exerciseMetadata.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup();
});
const meta = (mode = 'timer', comp = true) => () => {
  [PL, BI, MX].forEach((n) => metaMod.setMeasurement(n, 'time'));
  if (comp) { metaMod.setCompanion(PL, 'difficulty'); metaMod.setCompanion(BI, 'hr'); metaMod.setCompanion(MX, 'difficulty'); }
  if (mode) metaMod.setTimedMode(PL, mode);
};
const bootV = (view, { mode = 'timer', rt, comp = true } = {}) => boot({ routine: rt ? rt() : routine(), before: meta(mode, comp), view });
const goals = (name) => window.__a.store().exercises.find((e) => e.name === name).sets.map((x) => x.goalSeconds ?? null);
const padKeys = async (a, t) => { for (const d of t) await a.click(screen.getByRole('button', { name: d })); };
const ok = (a) => a.click(screen.getByRole('button', { name: /^(✓|Listo)$/ }));
const at = async (a, s) => { a.tick(s); await a.wait(330); };
const storeSets = (name) => window.__a.store().exercises.find((e) => e.name === name).sets.map((s) => ({ seconds: s.seconds || '', companionValue: s.companionValue || '', completed: !!s.completed }));
const holdKeys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => k?.startsWith('ironcmdr_timedset_timer_')).sort();
// Wake Lock: solo los locks que alguien pidió (wake+) y sus releases; los releases de filas que nunca lo pidieron (las filas se desmontan al remontar la lista)
// son ruido idempotente que la vista actual (todas las filas montadas) y la nueva (solo la serie actual) hacen en distinta cantidad.
const wakeLog = (log) => { const held = new Set(log.filter((l) => l.startsWith('wake+')).map((l) => l.slice(6))); return log.filter((l, i, arr) => (l === 'beep' || held.has(l.slice(6))) && l !== arr[i - 1]); };
const outcome = (a) => ({ sets: storeSets(PL), events: a.events.splice(0).map((e) => `${e.exerciseName}:${e.seconds}`), keys: holdKeys(), log: wakeLog(LOG.splice(0)) });

// Acciones por vista. Vista actual: la fila de la serie (grid de 56 px). Vista nueva: el bloque de la serie actual de la tarjeta.
const oldRow = (a, i = 0) => within(a.card(PL));
const oldCtl = (a, i = 0) => oldRow(a).getAllByLabelText(/^(Iniciar timer|Cancelar timer|Detener timer|Descartar tiempo y reintentar|Editando tiempo)$/)[i];
const V = {
  old: {
    start: (a) => a.click(oldCtl(a)),
    cancelCount: (a) => a.click(oldCtl(a)),
    complete: (a, i = 0) => a.click(oldRow(a).getAllByLabelText(/^(Completar|Desmarcar)$/)[i]),
    stop: (a) => a.click(oldCtl(a)),
    level: (a, n) => a.click(oldRow(a).getAllByLabelText(`Dificultad ${n}`)[0]),
    addSet: (a) => a.click(within(a.card(PL)).getByRole('button', { name: 'Serie' })),
  },
  new: {
    start: (a) => a.click(screen.getByLabelText('Iniciar timer')),
    cancelCount: (a) => a.click(screen.getByLabelText('Cancelar timer')),
    stop: (a) => a.click(screen.getByLabelText('Detener timer')),
    complete: (a) => a.click(screen.getByRole('button', { name: 'HECHA' })),
    level: (a, n) => a.click(screen.getByRole('button', { name: { 1: 'Baja', 2: 'Media', 3: 'Alta' }[n] })),
    addSet: (a) => a.click(screen.getByRole('button', { name: '+ Serie' })),
  },
};

describe('paridad con la vista actual', () => {
  const run = async (view, fn) => { const a = await bootV(view); window.__a = a; LOG.length = 0; a.events.length = 0; await fn(a, V[view]); const o = outcome(a); a.stop(); return o; };
  const same = async (fn) => { const o = await run('old', fn); const n = await run('new', fn); if (process.env.DBG) console.log(JSON.stringify({ o, n }, null, 1)); expect(n).toEqual(o); return n; };

  it('iniciar y cancelar en la cuenta: sin tiempo, sin claves, Wake Lock soltado', async () => {
    const r = await same(async (a, v) => { await v.start(a); await at(a, 2); await v.cancelCount(a); });
    expect(r.keys).toEqual([]); expect(r.sets[0].seconds).toBe('');
    expect(r.log.filter((l) => l.startsWith('wake'))).toEqual(['wake+ timedset:' + timerKey('e-pl', 1), 'wake- timedset:' + timerKey('e-pl', 1)]);
  }, 90000);

  it('completar con el hold corriendo: detiene, guarda los segundos, marca la serie y arranca el descanso', async () => {
    const r = await same(async (a, v) => { await v.start(a); await at(a, 14); await v.complete(a); });
    expect(r.sets[0]).toMatchObject({ completed: true }); expect(Number(r.sets[0].seconds)).toBeGreaterThan(5);
    expect(r.events).toHaveLength(1); expect(r.keys).toEqual([]);
  }, 90000);

  it('STOP corriendo (como el Detener de hoy): queda pendiente sin guardar y HECHA lo confirma', async () => {
    const r = await same(async (a, v) => { await v.start(a); await at(a, 14); await v.stop(a); expect(storeSets(PL)[0].seconds).toBe(''); await v.complete(a); });
    expect(r.sets[0]).toMatchObject({ completed: true }); expect(Number(r.sets[0].seconds)).toBeGreaterThan(5); expect(r.keys).toEqual([]);
  }, 90000);

  it('el hold pendiente (detenido, sin confirmar) se restaura y HECHA lo confirma', async () => {
    const r = await same(async (a, v) => {
      localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: Date.now() - 60000, stoppedAt: Date.now() - 5000 }));
      await v.addSet(a); await a.wait(330);
      await v.complete(a);
    });
    expect(r.sets[0]).toMatchObject({ seconds: '50', completed: true }); expect(r.keys).toEqual([]);
  }, 90000);

  it('recargar con el hold corriendo lo restaura (cuenta sigue) y completar guarda el tiempo real', async () => {
    const r = await same(async (a, v) => {
      localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: Date.now() - 25000 }));
      await v.addSet(a); await a.wait(330); await at(a, 3);
      await v.complete(a);
    });
    expect(r.sets[0]).toMatchObject({ seconds: '25', completed: true });
  }, 90000);

  it('el −15/+15 en reposo escribe goalSeconds en la serie actual y en las siguientes SIN hacer (no en las hechas), sin tocar targetSeconds', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'X', exercises: [{ id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [
      st('p1', { targetSeconds: 45 }), st('p2', { targetSeconds: 45 }), st('p3', { targetSeconds: 45 })] }] }) }); window.__a = a;
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); const g = useSessionStore.getState(); g.updateSet('e-pl', 0, 'seconds', '47'); g.toggleSetCompleted('e-pl', 0); }); // startSession limpia lo hecho: se marca aquí
    await a.settle();
    await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo'));
    expect(screen.getByLabelText('Tiempo de la serie').textContent).toBe('1:00');
    expect(goals(PL)).toEqual([null, 60, 60]);
    expect(window.__a.store().exercises[0].sets.map((x) => x.targetSeconds)).toEqual([45, 45, 45]);
    expect(holdKeys()).toEqual([]);
    await a.click(screen.getByLabelText('Iniciar timer')); // al iniciar no escribe ningún targetAdjust
    expect(JSON.parse(localStorage.getItem(timerKey('e-pl', 2))).targetAdjust).toBeUndefined();
    a.stop();
  }, 60000);

  it('el objetivo escrito no pisa una serie siguiente que ya está hecha (la actual es la primera pendiente)', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'X', exercises: [{ id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [
      st('p1', { targetSeconds: 45 }), st('p2', { targetSeconds: 45 }), st('p3', { targetSeconds: 45 })] }] }) }); window.__a = a;
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); const g = useSessionStore.getState(); g.updateSet('e-pl', 2, 'seconds', '40'); g.toggleSetCompleted('e-pl', 2); });
    await a.settle();
    await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo'));
    expect(goals(PL)).toEqual([60, 60, null]);
    a.stop();
  }, 60000);

  it('en «máx» el número en reposo abre el teclado del RESULTADO (no hay objetivo); un objetivo escrito en 0 no se guarda', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'M', exercises: [{ id: 'e-mx', name: MX, equipment: 'bodyweight', restSeconds: 60, sets: [st('m1', { planned: { reps: 'máx s' } })] }] }) }); window.__a = a;
    await a.click(screen.getByLabelText('Tiempo de la serie'));
    expect(screen.queryByText('OBJETIVO')).toBeNull();
    await padKeys(a, '40'); await ok(a);
    expect(window.__a.store().exercises[0].sets[0].seconds).toBe('40'); expect(goals(MX)).toEqual([null]);
    a.stop();
  }, 60000);

  it('un objetivo de 0 s escrito a mano no se guarda', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'X', exercises: [{ id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [st('p1'), st('p2')] }] }) }); window.__a = a;
    await a.click(screen.getByLabelText('Tiempo de la serie'));
    await padKeys(a, '0'); await ok(a);
    expect(goals(PL)).toEqual([null, null]); expect(screen.getByLabelText('Tiempo de la serie').textContent).toBe('0:00');
    a.stop();
  }, 60000);

  it('el objetivo sobrevive a recargar y «+ Serie» hereda goalSeconds de la serie anterior', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo'));
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    await a.wait(600); // la sesión se guarda en Dexie con 500 ms de debounce: lo que lee una recarga
    const { getSetting } = await import('../src/db/repository.js');
    expect((await getSetting('activeSession')).exercises[0].sets.map((x) => x.goalSeconds)).toEqual([60, 60]);
    expect(goals(PL)).toEqual([60, 60]);
    await a.click(screen.getByRole('button', { name: '+ Serie' }));
    expect(goals(PL)).toEqual([60, 60, 60]);
    // «recargar»: el store (que se guarda en Dexie) es la fuente; al remontar la vista el objetivo sigue siendo el escrito
    expect(useSessionStore.getState().session.exercises[0].sets[0].goalSeconds).toBe(60);
    expect(screen.getByLabelText('Tiempo de la serie').textContent).toBe('1:00');
    a.stop();
  }, 60000);

  it('la serie nueva de otro ejercicio sin objetivo escrito no inventa goalSeconds', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.click(screen.getByRole('button', { name: '+ Serie' }));
    expect(goals(PL)).toEqual([null, null, null]);
    a.stop();
  }, 60000);

  it('la dificultad se escribe igual (Baja/Media/Alta = 1/2/3) y no depende del hold', async () => {
    const r = await same(async (a, v) => { await v.level(a, 2); });
    expect(r.sets[0].companionValue).toBe('2'); expect(r.sets[0].completed).toBe(false);
  }, 90000);
});

describe('la vista actual no cambia', () => {
  it('ignora goalSeconds: el hold sigue contando hacia el objetivo del Coach (targetSeconds)', async () => {
    const a = await bootV('old'); window.__a = a;
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); useSessionStore.getState().updateSet('e-pl', 0, 'goalSeconds', 90); });
    await a.click(oldCtl(a)); await at(a, 6);
    expect(within(screen.getByRole('dialog', { name: 'Hold en curso' })).getByText(/obj 0:45/)).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('lo propio de la tarjeta nueva', () => {
  const clockState = () => document.querySelector('[data-clock]')?.getAttribute('data-clock');
  const bigText = () => screen.getByLabelText('Tiempo de la serie').textContent;
  const hecha = () => screen.getByRole('button', { name: 'HECHA' });

  it('menos texto: la línea gris no repite el objetivo y un ejercicio de tiempo no lleva dibujo de carga (tarjeta ni fila plegada)', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'X', exercises: [
      { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [st('p1', { targetSeconds: 45 })] },
      { id: 'e-bi', name: BI, equipment: 'machine', restSeconds: 60, sets: [st('b1', { targetSeconds: 600 })] },
      { id: 'e-cu', name: CU, equipment: 'dumbbell', restSeconds: 60, sets: [st('c1', { weight: '10', reps: '10' })] },
    ] }) }); window.__a = a;
    expect(screen.getByRole('button', { name: /^Peso corporal · 1:00$/ })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/objetivo \d/);
    const rowBi = screen.getByRole('button', { name: /Bicicleta/ }); const rowCu = screen.getByRole('button', { name: /Curl/ });
    expect(rowBi.querySelector('svg, [data-testid^="load-"], span[aria-hidden="true"]')).toBeNull();
    expect(rowCu.querySelector('[aria-hidden="true"]')).toBeTruthy(); // el de reps sí lo conserva
    await a.click(rowBi); // la tarjeta de Bicicleta tampoco
    expect(screen.getByRole('heading', { name: BI }).closest('section').querySelector('[data-testid^="load-"], [aria-hidden="true"]:not(svg):not(svg *)')).toBeNull();
    a.stop();
  }, 60000);

  it('reposo: play, objetivo en grande, dificultad siempre visible y HECHA gris', async () => {
    const a = await bootV('new'); window.__a = a;
    expect(clockState()).toBe('idle'); expect(bigText()).toBe('0:45');
    ['Baja', 'Media', 'Alta'].forEach((n) => expect(screen.getByRole('button', { name: n })).toBeTruthy());
    expect(hecha().disabled).toBe(true);
    a.stop();
  }, 60000);

  it('cuenta de 5 s → corriendo: arco + STOP dentro del reloj, sin «✕ Cancelar», HECHA volt; el número baja y pasa a «+0:06» en volt (suena una vez)', async () => {
    const a = await bootV('new'); window.__a = a; LOG.length = 0;
    await a.click(screen.getByLabelText('Iniciar timer'));
    expect(clockState()).toBe('countdown'); expect(document.querySelector('[data-clock] text').textContent).toBe('5'); expect(hecha().disabled).toBe(true);
    await at(a, 6);
    expect(clockState()).toBe('running'); expect(document.querySelector('[data-stop]')).toBeTruthy(); expect(screen.getByLabelText('Detener timer')).toBeTruthy(); expect(screen.queryByText(/Cancelar$/)).toBeNull(); expect(hecha().disabled).toBe(false);
    expect(bigText()).toMatch(/^0:4[0-5]$/);
    await at(a, 38); expect(LOG.filter((l) => l === 'beep')).toHaveLength(0);
    await at(a, 7);
    expect(bigText()).toMatch(/^\+0:0[0-9]$/); expect(screen.getByLabelText('Tiempo de la serie').firstChild.className).toContain('text-volt');
    expect(LOG.filter((l) => l === 'beep')).toHaveLength(1);
    a.stop();
  }, 90000);

  it('STOP corriendo: detiene SIN guardar, queda pendiente (Repetir, tiempo real, clave con stoppedAt); Repetir descarta; HECHA corriendo sigue guardando', async () => {
    const a = await bootV('new'); window.__a = a; LOG.length = 0;
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 16);
    await a.click(screen.getByLabelText('Detener timer'));
    expect(clockState()).toBe('repeat'); expect(bigText()).toBe('0:12'); expect(storeSets(PL)[0].seconds).toBe('');
    expect(JSON.parse(localStorage.getItem(timerKey('e-pl', 1))).stoppedAt).toBeTruthy();
    await a.click(screen.getByLabelText('Repetir tiempo')); // descarta el pendiente sin preguntar
    expect(clockState()).toBe('idle'); expect(holdKeys()).toEqual([]); expect(storeSets(PL)[0].seconds).toBe('');
    expect(LOG.filter((l) => l.startsWith('wake'))).toEqual(['wake+ timedset:' + timerKey('e-pl', 1), 'wake- timedset:' + timerKey('e-pl', 1)]);
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 10);
    await a.click(hecha()); expect(storeSets(PL)[0]).toMatchObject({ seconds: '6', completed: true }); // HECHA corriendo detiene y guarda
    a.stop();
  }, 60000);

  it('con 6 caracteres («180:00») el número se achica para caber a 320 px', async () => {
    for (const [secs, letra] of [['599', 'text-[84px]'], ['4500', 'text-[60px]'], ['10800', 'text-[44px]']]) {
      const a = await bootV('new');
      await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); useSessionStore.getState().updateSet('e-pl', 0, 'seconds', secs); });
      await a.settle();
      expect(screen.getByLabelText('Tiempo de la serie').firstChild.className).toContain(letra);
      cleanup();
    }
  });
  it('en reposo el número es el OBJETIVO de esa serie (teclado de segundos → goalSeconds en las que faltan); con un tiempo hecho, el RESULTADO', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.click(screen.getByLabelText('Tiempo de la serie'));
    expect(screen.getByText('OBJETIVO')).toBeTruthy();
    await a.clearField(); // el teclado parte del valor actual (45): se borra y se escribe 90
    await padKeys(a, '90'); await ok(a);
    expect(goals(PL)).toEqual([90, 90]); expect(bigText()).toBe('1:30'); expect(storeSets(PL)[0].seconds).toBe('');
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); useSessionStore.getState().updateSet('e-pl', 0, 'seconds', '52'); });
    await a.settle();
    expect(clockState()).toBe('repeat'); expect(bigText()).toBe('0:52'); expect(screen.queryByLabelText(/al objetivo/)).toBeNull(); // con un resultado no se ajusta el objetivo
    await a.click(screen.getByLabelText('Tiempo de la serie')); expect(screen.queryByText('OBJETIVO')).toBeNull();
    await padKeys(a, '1'); await ok(a);
    expect(storeSets(PL)[0].seconds).toBe('521'); expect(goals(PL)).toEqual([90, 90]);
    a.stop();
  }, 90000);

  it('tocar una serie de la lista escribe su RESULTADO (registrar un tiempo hecho sin el reloj)', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.click(screen.getAllByLabelText('Editar serie 2')[0]);
    expect(screen.queryByText('OBJETIVO')).toBeNull();
    await padKeys(a, '30'); await ok(a);
    expect(storeSets(PL)[1].seconds).toBe('30'); expect(goals(PL)).toEqual([null, null]);
    a.stop();
  }, 60000);

  it('con el hold pendiente el número muestra el tiempo real y tocarlo lo corrige (se guarda y se limpia la clave)', async () => {
    const a = await bootV('new'); window.__a = a;
    localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: Date.now() - 60000, stoppedAt: Date.now() - 5000 }));
    await a.click(screen.getByRole('button', { name: '+ Serie' })); await a.wait(330);
    expect(clockState()).toBe('repeat'); expect(bigText()).toBe('0:50');
    await a.click(screen.getByLabelText('Tiempo de la serie'));
    for (const d of '1') await a.click(screen.getByRole('button', { name: d })); // el teclado parte del valor actual (50) como en la vista actual
    await ok(a);
    expect(storeSets(PL)[0].seconds).toBe('501'); expect(holdKeys()).toEqual([]);
    a.stop();
  }, 60000);

  it('el −15 en reposo respeta el piso de 0:05 y el +15 siguiente suma de verdad desde el piso', async () => {
    const a = await bootV('new'); window.__a = a;
    for (let i = 0; i < 4; i++) await a.click(screen.getByLabelText('Restar 15 segundos al objetivo')); // 0:45 → 0:30 → 0:15 → 0:05 → 0:05
    expect(bigText()).toBe('0:05');
    await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo')); expect(bigText()).toBe('0:20');
    a.stop();
  }, 60000);

  it('la lista de series muestra el tiempo real (no el objetivo) y los puntos de dificultad pintados según el nivel', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); const g = useSessionStore.getState(); g.updateSet('e-pl', 0, 'seconds', '52'); g.updateSet('e-pl', 0, 'companionValue', '2'); });
    await a.settle();
    const row1 = screen.getAllByLabelText('Editar serie 1')[0];
    expect(row1.textContent).toContain('0:52'); expect(row1.textContent).not.toContain('0:45');
    const dots = [...row1.querySelectorAll('[aria-label="Dificultad 2"] span')];
    expect(dots.map((d) => (d.className.includes('bg-int-yellow') ? 'y' : d.className.includes('bg-ic-faint') ? 'g' : '?'))).toEqual(['y', 'y', 'g']);
    expect(screen.getAllByLabelText('Editar serie 2')[0].textContent).toContain('0:45'); // sin tiempo: el objetivo de esa serie
    a.stop();
  }, 60000);

  it('con un tiempo guardado el reloj dice Repetir y pide confirmación antes de reiniciar', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.act(async () => { window.__st = (await import('../src/stores/sessionStore.js')).useSessionStore.getState(); window.__st.updateSet('e-pl', 0, 'seconds', '52'); });
    await a.settle();
    expect(clockState()).toBe('repeat'); expect(bigText()).toBe('0:52'); expect(hecha().disabled).toBe(false);
    await a.click(screen.getByLabelText('Repetir tiempo'));
    expect(screen.getByText('¿Reiniciar el timer?')).toBeTruthy(); expect(clockState()).toBe('repeat');
    a.stop();
  }, 60000);

  it('máx: sin objetivo ni ±15, el número sube', async () => {
    const a = await bootV('new', { mode: null, rt: () => ({ id: null, name: 'M', exercises: [{ id: 'e-mx', name: MX, equipment: 'bodyweight', restSeconds: 60, sets: [st('m1', { planned: { reps: 'máx s' } })] }] }) }); window.__a = a;
    expect(screen.queryByLabelText(/al objetivo/)).toBeNull(); expect(bigText()).toBe('0:00');
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 16);
    expect(bigText()).toBe('0:11');
    a.stop();
  }, 60000);

  it('FC: campo nativo numérico; escribe al salir y solo entre 30 y 250', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'B', exercises: [{ id: 'e-bi', name: BI, equipment: 'machine', restSeconds: 60, sets: [st('b1', { targetSeconds: 600 })] }] }) }); window.__a = a;
    const input = screen.getByLabelText('FC media');
    expect(input.getAttribute('inputmode')).toBe('numeric'); expect(bigText()).toBe('10:00');
    fireEvent.change(input, { target: { value: '0' } }); fireEvent.blur(input); await a.settle();
    expect(window.__a.store().exercises[0].sets[0].companionValue || '').toBe('');
    for (const fuera of ['2', '29', '251']) {
      fireEvent.change(input, { target: { value: fuera } }); fireEvent.blur(input); await a.settle();
      expect(window.__a.store().exercises[0].sets[0].companionValue || '').toBe('');
      expect(screen.getByRole('alert').textContent).toBe('La FC va de 30 a 250. No se guardó.');
    }
    fireEvent.change(input, { target: { value: '132' } }); fireEvent.blur(input); await a.settle();
    expect(window.__a.store().exercises[0].sets[0].companionValue).toBe('132');
    a.stop();
  }, 60000);

  it('con un hold corriendo no se puede cambiar de ejercicio y la fila plegada muestra el tiempo', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.click(screen.getByLabelText('Iniciar timer'));
    await a.click(screen.getByRole('button', { name: /Curl/ }));
    expect(screen.queryByRole('heading', { name: 'Curl' })).toBeNull(); expect(screen.getByRole('heading', { name: PL })).toBeTruthy();
    expect(a.toasts).toEqual([]); // sin toast (tapa la cabecera): el aviso va en la fila tocada
    expect(screen.getByRole('button', { name: /Curl/ }).textContent).toContain('Tiempo en curso');
    // tras recargar con un hold en OTRO ejercicio, esa tarjeta queda abierta y no se puede plegar
    a.stop();
  }, 60000);

  it('tras recargar con un hold en otro ejercicio, esa tarjeta queda abierta y la fila plegada de un hold corriendo muestra el tiempo', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'X', exercises: [
      { id: 'e-cu', name: CU, equipment: 'dumbbell', restSeconds: 60, sets: [st('c1', { weight: '10', reps: '10' })] },
      { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [st('p1', { targetSeconds: 45 }), st('p2', { targetSeconds: 45 })] },
    ] }) }); window.__a = a;
    expect(screen.getByRole('heading', { name: CU })).toBeTruthy();
    localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: Date.now() - 20000 }));
    await a.click(screen.getByRole('button', { name: /Plancha/ })); // abrir Plancha (permitido: es la del hold)
    expect(screen.getByRole('heading', { name: PL })).toBeTruthy();
    await a.click(screen.getByRole('button', { name: /Curl/ })); // Curl no se abre
    expect(screen.queryByRole('heading', { name: CU })).toBeNull();
    const row = screen.getByRole('button', { name: /Curl/ });
    expect(within(row).queryByTestId('compact-hold-time')).toBeNull(); // el hold es de Plancha, no de Curl
    a.stop();
  }, 60000);

  it('un segundo ejercicio con hold (p. ej. quedó de la vista actual) muestra su tiempo corriendo en la fila plegada', async () => {
    const a = await bootV('new'); window.__a = a;
    localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: Date.now() - 20000 }));
    localStorage.setItem(timerKey('e-bi', 1), JSON.stringify({ startedAt: Date.now() - 80000 }));
    await a.click(screen.getByRole('button', { name: '+ Serie' })); await a.wait(330);
    const row = screen.getByRole('button', { name: /Bicicleta/ });
    expect(within(row).getByTestId('compact-hold-time').textContent).toBe('1:16');
    a.stop();
  }, 60000);

  it('la fila plegada de un hold detenido sin confirmar muestra su tiempo fijo, en gris', async () => {
    const a = await bootV('new'); window.__a = a;
    localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: Date.now() - 20000 }));
    localStorage.setItem(timerKey('e-bi', 1), JSON.stringify({ startedAt: Date.now() - 100000, stoppedAt: Date.now() - 30000 }));
    await a.click(screen.getByRole('button', { name: '+ Serie' })); await a.wait(330);
    const t = within(screen.getByRole('button', { name: /Bicicleta/ })).getByTestId('compact-hold-time');
    expect(t.textContent).toBe('1:05'); expect(t.className).toContain('text-ic-muted'); expect(t.className).not.toContain('text-volt');
    a.stop();
  }, 60000);

  it('un hold en otro ejercicio mantiene abierta SU tarjeta aunque el en curso sea otro', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'X', exercises: [
      { id: 'e-cu', name: CU, equipment: 'dumbbell', restSeconds: 60, sets: [st('c1', { weight: '10', reps: '10' })] },
      { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [st('p1', { targetSeconds: 45 })] },
    ] }) }); window.__a = a;
    expect(screen.getByRole('heading', { name: CU })).toBeTruthy();
    localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: Date.now() - 20000 }));
    await a.click(screen.getByRole('button', { name: '+ Serie' })); // cualquier cambio de la sesión vuelve a dibujar
    expect(screen.getByRole('heading', { name: PL })).toBeTruthy(); expect(screen.queryByRole('heading', { name: CU })).toBeNull();
    a.stop();
  }, 60000);

  it('«Cronómetro / Temporizador» no aparece en un ejercicio por reps', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'X', exercises: [{ id: 'e-cu', name: CU, equipment: 'dumbbell', restSeconds: 60, sets: [st('c1', { weight: '10', reps: '10' })] }] }) }); window.__a = a;
    await a.click(screen.getByLabelText('Más opciones')); await a.clickText('Implemento, descanso y tipo');
    expect(screen.queryByText('Cronómetro / Temporizador')).toBeNull(); expect(screen.getByText('Medición')).toBeTruthy();
    a.stop();
  }, 60000);

  it('siempre temporizador: la hoja no tiene la fila «Cronómetro / Temporizador» y un modo cronómetro guardado en la ficha se ignora', async () => {
    const a = await bootV('new', { mode: 'stopwatch' }); window.__a = a;
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 16);
    expect(bigText()).toMatch(/^0:3[0-4]$/); // cuenta hacia atrás desde 0:45
    await a.click(screen.getByLabelText('Detener timer'));
    await a.click(screen.getByLabelText('Más opciones')); await a.clickText('Implemento, descanso y tipo');
    expect(screen.queryByText('Cronómetro / Temporizador')).toBeNull(); expect(screen.getByText('Compañero')).toBeTruthy();
    a.stop();
  }, 60000);

  it('sin objetivo (ni goalSeconds, ni Coach, ni último registro): 0:00, cuenta hacia arriba y sin pitido; con objetivo escrito pasa a temporizador', async () => {
    const rt = () => ({ id: null, name: 'X', exercises: [{ id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [st('p1'), st('p2')] }] });
    const a = await bootV('new', { rt }); window.__a = a; LOG.length = 0;
    expect(bigText()).toBe('0:00');
    await a.click(screen.getByLabelText('Restar 15 segundos al objetivo')); expect(bigText()).toBe('0:00'); expect(goals(PL)).toEqual([null, null]);
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 36);
    expect(bigText()).toBe('0:31'); expect(screen.queryByLabelText(/al objetivo/)).toBeNull(); // sube y no hay ±15 corriendo
    expect(LOG.filter((l) => l === 'beep')).toHaveLength(0);
    await a.click(screen.getByLabelText('Detener timer')); await a.click(screen.getByLabelText('Repetir tiempo'));
    await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo')); expect(bigText()).toBe('0:15'); expect(goals(PL)).toEqual([15, 15]);
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 8);
    expect(bigText()).toBe('0:12'); // temporizador: baja desde 0:15
    a.stop();
  }, 90000);

  it('correr: el ±15 ajusta solo ese hold (targetAdjust) y no toca goalSeconds', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.click(screen.getByLabelText('Iniciar timer')); await at(a, 6);
    await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo'));
    expect(JSON.parse(localStorage.getItem(timerKey('e-pl', 1))).targetAdjust).toBe(15); expect(goals(PL)).toEqual([null, null]);
    a.stop();
  }, 60000);

  it('compañero por defecto: sin configurar muestra Baja/Media/Alta sin escribir nada; el primer toque guarda companionValue y deja la ficha en «Dificultad»', async () => {
    const a = await bootV('new', { comp: false }); window.__a = a;
    expect(metaMod.getCompanion(PL)).toBeUndefined();
    ['Baja', 'Media', 'Alta'].forEach((n) => expect(screen.getByRole('button', { name: n })).toBeTruthy());
    expect(metaMod.getCompanion(PL)).toBeUndefined(); expect(storeSets(PL)[0].companionValue).toBe('');
    await a.click(screen.getByRole('button', { name: 'Alta' }));
    expect(metaMod.getCompanion(PL)).toBe('difficulty'); expect(storeSets(PL)[0].companionValue).toBe('3');
    a.stop();
  }, 60000);

  it('un ejercicio con FC configurado no cambia su ficha al usar la tarjeta', async () => {
    const a = await bootV('new', { rt: () => ({ id: null, name: 'B', exercises: [{ id: 'e-bi', name: BI, equipment: 'machine', restSeconds: 60, sets: [st('b1', { targetSeconds: 600 })] }] }) }); window.__a = a;
    fireEvent.change(screen.getByLabelText('FC media'), { target: { value: '120' } }); fireEvent.blur(screen.getByLabelText('FC media')); await a.settle();
    expect(metaMod.getCompanion(BI)).toBe('hr');
    a.stop();
  }, 60000);

  it('la lista muestra el objetivo escrito (goalSeconds) por encima del del Coach', async () => {
    const a = await bootV('new'); window.__a = a;
    await a.click(screen.getByLabelText('Sumar 15 segundos al objetivo'));
    expect(screen.getAllByLabelText('Editar serie 2')[0].textContent).toContain('1:00');
    a.stop();
  }, 60000);

});
