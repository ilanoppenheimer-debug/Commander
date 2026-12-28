// @vitest-environment jsdom
// Cierre automático del ejercicio en «Diseño nuevo»: HECHA de la última serie pone finishedAt. Por la UI de la vista nueva, con el reporte real al final.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, within, fireEvent } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { afterToggle, closeIfDone } from '../src/utils/autoClose.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { generateExerciseTimeReport } from '../src/utils/exerciseTimeReport.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '50', reps: '5', rpe: '8', completed: false, ...extra });
const ex = (id, name, n, extra = {}) => ({ id, name, equipment: 'barbell', restSeconds: 0, sets: Array.from({ length: n }, (_, i) => st(`${id}-${i}`)), ...extra });
const done = (e, ...idx) => ({ ...e, sets: e.sets.map((s, i) => (idx.includes(i) ? { ...s, completed: true } : s)) });
const EARLY = '2026-12-14T14:59:00.000Z';

let a; let store; let repo;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); store = await import('../src/stores/sessionStore.js'); repo = await import('../src/db/repository.js'); });
afterAll(() => vi.useRealTimers());
afterEach(() => { a?.stop(); a = null; store.cancelPendingSessionPersist(); store.useSessionStore.setState({ session: null }); });

const start = async (exercises, opts = {}) => { a = await boot({ routine: { id: null, name: 'T', exercises }, view: 'new', ...opts }); };
// Estado de partida a medias (series ya hechas, cierres): startSession limpia los campos de runtime, así que se escribe después.
const put = async (exercises) => { await a.act(async () => { store.useSessionStore.getState().updateSession((s) => ({ ...s, exercises })); }); await a.settle(); };
const fins = () => a.store().exercises.map((e) => e.finishedAt ?? null);
const now = () => new Date().toISOString();
const hecha = () => a.clickRole(/^HECHA/);
const card = () => within(document.querySelector('[data-open-card]'));
const openCard = async (name) => { if (!document.querySelector('[data-open-card] h2')?.textContent.includes(name)) await a.click(screen.getByRole('button', { name: new RegExp(name) })); };
const unmark = (i) => a.click(card().getAllByLabelText('Desmarcar')[i]);
const del = (i) => a.click(card().getAllByLabelText('Borrar serie')[i]);
const A = 'Sentadilla'; const B = 'Prensa'; const C = 'Remo';

describe('suelto', () => {
  it('cierra con la hora de la última HECHA, no antes', async () => {
    await start([ex('a', A, 2), ex('b', B, 1)]);
    await hecha(); expect(fins()).toEqual([null, null]);
    await hecha(); expect(fins()).toEqual([now(), null]);
  });

  it('nunca pisa un finishedAt que ya existe: cortado a mano, completar lo que faltaba conserva la hora', async () => {
    await start([ex('a', A, 1), ex('b', B, 1)]);
    await a.clickRole('Finalizar ejercicio'); const cut = now(); expect(fins()[0]).toBe(cut);
    await a.act(async () => store.useSessionStore.getState().toggleSetCompleted('a', 0, { autoClose: true }));
    expect(fins()[0]).toBe(cut);
  });

  it('serie de tiempo: cierra igual, con los segundos guardados', async () => {
    const plank = { id: 'p', name: 'Plancha', equipment: 'bodyweight', restSeconds: 0, sets: [{ id: 'p0', type: 'normal', seconds: '', companionValue: '', completed: false }] };
    await start([plank, ex('b', B, 1)], { before: () => localStorage.clear() });
    const m = await import('../src/constants/exerciseMetadata.js'); m.setMeasurement('Plancha', 'time');
    await a.act(async () => store.useSessionStore.getState().updateSet('p', 0, 'seconds', '40')); await a.settle();
    await hecha();
    expect(fins()).toEqual([now(), null]); expect(a.store().exercises[0].sets[0]).toMatchObject({ seconds: '40', completed: true });
  });

  it('«Finalizado» no es un botón: cortado se reabre con «+ Serie»; completo, no se puede tocar', async () => {
    await start([ex('a', A, 2)]);
    await a.clickRole('Finalizar ejercicio'); expect(fins()[0]).toBeTruthy();
    await openCard(A);
    await a.clickRole('Retomar la serie 1'); expect(fins()[0]).toBeNull(); expect(a.store().exercises[0].sets).toHaveLength(2);
    await hecha(); await hecha(); const at = fins()[0];
    await openCard(A);
    expect(screen.queryByRole('button', { name: 'Finalizado' })).toBeNull();
    await a.click(screen.getByRole('status')); expect(fins()[0]).toBe(at);
  });
});

describe('superset', () => {
  const g = (na, nb) => [ex('a', A, na, { supersetId: 'g' }), ex('b', B, nb, { supersetId: 'g' }), ex('c', C, 1)];

  it('con distinta cantidad de series: nadie cierra hasta que el grupo termina, y todos con la misma hora', async () => {
    await start(g(1, 3));
    for (let i = 0; i < 3; i++) { await hecha(); expect(fins()).toEqual([null, null, null]); }
    await hecha(); expect(fins()).toEqual([now(), now(), null]);
  });

  it('no pisa al miembro que ya tenía hora (se cerró suelto y después se unió)', async () => {
    await start(g(1, 1)); const l = g(1, 1);
    await put([{ ...done(l[0], 0), finishedAt: EARLY }, l[1], l[2]]);
    await hecha(); expect(fins()).toEqual([EARLY, now(), null]);
  });

  it('«+ Serie» en un miembro reabre a todos; al completarla cierran juntos', async () => {
    await start(g(1, 1)); await hecha(); await hecha(); expect(fins()[0]).toBeTruthy();
    await openCard(A); await a.clickRole(`Series de ${A}`); await a.clickRole('+ Serie');
    expect(fins()).toEqual([null, null, null]);
    await hecha(); expect(fins()).toEqual([now(), now(), null]);
  });

  it('desmarcar reabre a todos; si se iba en un ejercicio posterior, volver a marcar recupera la hora', async () => {
    await start([...g(1, 1).slice(0, 2), ex('c', C, 2)]);
    await hecha(); await hecha(); const at = fins()[0];
    await hecha(); // Remo 1
    await openCard(A); await unmark(0); expect(fins()).toEqual([null, null, null]);
    await hecha(); expect(fins()).toEqual([at, at, null]);
  });
});

describe('superset ya cerrado', () => {
  it('lo hecho por otro miembro no cuenta como «posterior»: volver a marcar da hora nueva; y «Finalizado» no se puede tocar', async () => {
    await start([ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 1, { supersetId: 'g' }), ex('c', C, 1)]);
    await hecha(); await hecha(); const at = fins()[0];
    await openCard(A); expect(screen.getByRole('status').textContent).toBe('Finalizado'); expect(screen.queryByRole('button', { name: 'Finalizado' })).toBeNull();
    await unmark(0); expect(screen.getByRole('button', { name: 'Finalizar superset' }).disabled).toBe(false);
    await hecha(); expect(fins()).toEqual([now(), now(), null]); expect(fins()[0]).not.toBe(at);
  });
});

describe('«+ Serie» y desmarcar', () => {
  it('«+ Serie» con un ejercicio posterior ya empezado: al completarla recupera la hora que tenía', async () => {
    await start([ex('a', A, 1), ex('b', B, 2)]);
    await hecha(); const at = fins()[0]; await hecha(); // Sentadilla, Prensa 1
    await openCard(A); await a.clickRole('+ Serie'); expect(fins()[0]).toBeNull();
    await hecha(); expect(fins()[0]).toBe(at);
  });

  it('«+ Serie» sin nada hecho más abajo: hora nueva', async () => {
    await start([ex('a', A, 1), ex('b', B, 1)]);
    await hecha(); const at = fins()[0];
    await openCard(A); await a.clickRole('+ Serie'); await hecha();
    expect(fins()[0]).toBe(now()); expect(fins()[0]).not.toBe(at);
  });

  it('desmarcar + «+ Serie» (y dos «+ Serie»): sigue valiendo la primera hora', async () => {
    await start([ex('a', A, 1), ex('b', B, 2)]);
    await hecha(); const at = fins()[0]; await hecha();
    await openCard(A); await unmark(0); await a.clickRole('+ Serie'); await a.clickRole('+ Serie');
    await hecha(); await hecha(); expect(fins()[0]).toBeNull();
    await hecha(); expect(fins()[0]).toBe(at);
  });

  it('borrar la serie que se agregó, o desmarcar y borrar una suya, también devuelve la hora; Deshacer la vuelve a abrir y completarla la recupera', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    await hecha(); await hecha(); const at = fins()[0]; await hecha();
    await openCard(A); await a.clickRole('+ Serie'); await del(2); expect(fins()[0]).toBe(at);
    await openCard(A); await unmark(1); await openCard(A); await del(1); expect(fins()[0]).toBe(at);
    await a.undo(); expect(fins()[0]).toBeNull();
    await openCard(A); await hecha(); expect(fins()[0]).toBe(at);
  });

  it('desmarcar y borrar sin nada hecho más abajo: hora del borrado', async () => {
    await start([ex('a', A, 2), ex('b', B, 1)]);
    await hecha(); await hecha(); const at = fins()[0];
    await openCard(A); await unmark(1); await openCard(A); await del(1);
    expect(fins()[0]).toBe(now()); expect(fins()[0]).not.toBe(at);
  });

  it('en un superset vale para todo el grupo', async () => {
    await start([ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 1, { supersetId: 'g' }), ex('c', C, 2)]);
    await hecha(); await hecha(); const at = fins()[0]; await hecha();
    await openCard(A); await a.clickRole(`Series de ${A}`); await a.clickRole('+ Serie'); expect(fins()).toEqual([null, null, null]);
    await hecha(); expect(fins()).toEqual([at, at, null]);
  });

  it('volver a marcar sin nada hecho después: hora nueva', async () => {
    await start([ex('a', A, 1), ex('b', B, 1)]);
    await hecha(); const at = fins()[0];
    await openCard(A); await unmark(0); expect(fins()[0]).toBeNull();
    await hecha(); expect(fins()[0]).toBe(now()); expect(fins()[0]).not.toBe(at);
  });

  it('una serie hecha en un ejercicio ANTERIOR no lo vuelve corrección', async () => {
    await start([ex('a', A, 2), ex('b', B, 1)]);
    await hecha(); await openCard(B); await hecha(); const at = fins()[1];
    await openCard(B); await unmark(0); await openCard(B); await hecha();
    expect(fins()[1]).toBe(now()); expect(fins()[1]).not.toBe(at);
  });

  it('corrección de dos series: la hora vuelve recién con la segunda', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    await hecha(); await hecha(); const at = fins()[0]; await hecha();
    await openCard(A); await unmark(1); await unmark(0); expect(fins()[0]).toBeNull();
    await hecha(); expect(fins()[0]).toBeNull();
    await hecha(); expect(fins()[0]).toBe(at);
  });

  it('corregir un ejercicio cortado antes recupera su hora aunque le queden series pendientes', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    await hecha(); await a.clickRole('Finalizar ejercicio'); const cut = fins()[0]; await hecha();
    await openCard(A); await unmark(0); expect(fins()[0]).toBeNull();
    await hecha(); expect(fins()[0]).toBe(cut);
  });

  it('la memoria no pasa a otra sesión', async () => {
    await start([ex('a', A, 1), ex('b', B, 1)]);
    await hecha(); await openCard(A); await unmark(0);
    expect(store.useSessionStore.getState().closeMemory).not.toEqual({});
    store.useSessionStore.getState().discardSession();
    store.useSessionStore.getState().startSession({ name: 'Otra', exercises: [ex('a', A, 1)] });
    expect(store.useSessionStore.getState().closeMemory).toEqual({});
  });
});

describe('borrar la última serie pendiente', () => {
  it('cierra con la hora del borrado; Deshacer vuelve a dejarlo abierto', async () => {
    await start([ex('a', A, 2), ex('b', B, 1)]);
    await hecha(); await del(1); expect(fins()[0]).toBe(now());
    await a.undo(); expect(fins()[0]).toBeNull(); expect(a.store().exercises[0].sets).toHaveLength(2);
  });

  it('si no queda ninguna serie hecha, no cierra', async () => {
    await start([ex('a', A, 1), ex('b', B, 1)]);
    await del(0); expect(fins()).toEqual([null, null]);
  });

  it('si queda otra pendiente, no cierra; y Deshacer tras completar el resto lo reabre', async () => {
    await start([ex('a', A, 3), ex('b', B, 1)]);
    await hecha(); await del(2); expect(fins()[0]).toBeNull();
    await hecha(); expect(fins()[0]).toBe(now());
    await a.undo(); expect(fins()[0]).toBeNull();
  });

  it('borrar una serie HECHA de un ejercicio sin cerrar no lo cierra; de uno cerrado no cambia su hora', async () => {
    await start([ex('a', A, 2), ex('b', B, 1)]); const l = [ex('a', A, 2), ex('b', B, 1)];
    await put([done(l[0], 0, 1), l[1]]); await openCard(A); await del(1); expect(fins()[0]).toBeNull();
    await put([{ ...done(l[0], 0, 1), finishedAt: EARLY }, l[1]]); await del(1); expect(fins()[0]).toBe(EARLY);
  });

  it('en uno cortado a mano conserva la hora, también al deshacer', async () => {
    await start([ex('a', A, 2), ex('b', B, 1)]);
    await hecha(); await a.clickRole('Finalizar ejercicio'); const cut = fins()[0];
    await openCard(A); await del(1); expect(fins()[0]).toBe(cut);
    await a.undo(); expect(fins()[0]).toBe(cut);
  });

  it('superset: borrar la única pendiente cierra a todos; Deshacer los reabre', async () => {
    const l = [ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 1, { supersetId: 'g' }), ex('c', C, 1)];
    await start(l); await hecha();
    await a.clickRole(`Series de ${B}`); await a.click(screen.getByLabelText('Borrar serie'));
    expect(fins()).toEqual([now(), now(), null]);
    await a.undo(); expect(fins()).toEqual([null, null, null]);
  });
});

describe('consistencia si la app se cierra justo después de HECHA', () => {
  it('valor sugerido, completed y finishedAt van en UN cambio y se guardan sin esperar los 500 ms', async () => {
    const history = [{ historyId: 'h', completedAt: '2026-12-07T15:00:00.000Z', exercises: [{ id: 'x', name: A, equipment: 'barbell', sets: [{ type: 'normal', weight: '90', reps: '4', rpe: '8', completed: true }] }] }];
    await start([{ ...ex('a', A, 1), sets: [st('a0', { weight: '', reps: '', rpe: '' })] }, ex('b', B, 1)], { history });
    await a.wait(600); // la escritura de startSession ya salió
    const states = []; const unsub = store.useSessionStore.subscribe((s) => states.push(s.session.exercises[0]));
    a.tick(); a.fireEvent.click(screen.getByRole('button', { name: /^HECHA/ })); unsub();
    store.cancelPendingSessionPersist(); // la app murió: lo diferido se pierde
    await a.wait(60);
    expect(states).toHaveLength(1);
    const saved = (await repo.getSetting('activeSession')).exercises[0];
    expect(saved).toMatchObject({ finishedAt: now(), sets: [{ weight: '90', reps: '4', rpe: '8', completed: true }] });
    expect(saved).toEqual(states[0]);
  });
});

describe('cambios de grupo: cada unidad que queda se vuelve a mirar', () => {
  const trio = (extra = {}) => [ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 1, { supersetId: 'g' }), ex('c', C, 1)].map((e) => ({ ...e, ...extra[e.id] }));
  const st_ = () => store.useSessionStore.getState();

  it('borrar al único miembro pendiente cierra a los que quedan; Deshacer los deja como estaban', async () => {
    const l = [ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 1, { supersetId: 'g' }), ex('c', C, 1)];
    await start(l); await put([done(l[0], 0), l[1], l[2]]);
    await a.clickRole('Más opciones'); await a.clickText('Borrar ejercicio'); // el miembro abierto es el que toca: Prensa
    expect(a.store().exercises.map((e) => e.id)).toEqual(['a', 'c']); expect(fins()).toEqual([now(), null]);
    await a.undo(); expect(fins()).toEqual([null, null, null]);
  });

  it('separar: el que queda terminado cierra, el pendiente sigue abierto', async () => {
    await start(trio()); await hecha(); expect(fins()).toEqual([null, null, null]);
    await a.clickRole('Separar superset'); expect(fins()).toEqual([now(), null, null]);
  });

  it('el que sale terminado se cierra solo aunque el grupo siga con pendientes; sin series hechas no cierra', async () => {
    const l = [ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 1, { supersetId: 'g' }), ex('c', C, 1, { supersetId: 'g' })];
    await start(l); await put([l[0], l[1], done(l[2], 0)]);
    await a.act(async () => st_().toggleSuperset(1, { autoClose: true })); await a.settle(); // sale Remo, el último
    expect(fins()).toEqual([null, null, now()]);
    await put([{ ...l[0], sets: [] }, l[1], l[2]]);
    await a.act(async () => st_().toggleSuperset(0, { autoClose: true })); await a.settle();
    expect(fins()).toEqual([null, null, null]); // sin ninguna hecha
  });

  it('reordenar no separa el grupo ni cierra a nadie', async () => {
    await start(trio()); await hecha();
    await a.clickRole('Ordenar y editar ejercicios'); await a.click(within(screen.getByTestId('ejercicios')).getByRole('button', { name: new RegExp(`^${C}`) })); await a.clickRole('Subir');
    expect(a.store().exercises.map((e) => [e.id, e.supersetId])).toEqual([['c', undefined], ['a', 'g'], ['b', 'g']]); // el suelto salta el grupo entero
    expect(fins()).toEqual([null, null, null]);
  });

  it('sustituir: con series pendientes el grupo sigue abierto; con todo hecho y sin hora, cierra', async () => {
    const l = trio(); await start(l); await put([done(l[0], 0), l[1], l[2]]);
    await a.act(async () => st_().swapExercise('b', 'Zancada', 'barbell', { autoClose: true })); await a.settle();
    expect(fins()).toEqual([null, null, null]);
    await put([done(l[0], 0), done(l[1], 0), l[2]]);
    await a.act(async () => st_().swapExercise('b', 'Zancada', 'barbell', { autoClose: true })); await a.settle();
    expect(fins()).toEqual([now(), now(), null]);
  });

  it('sustituir desde la vista (con su selector) aplica la regla', async () => {
    const l = trio(); await start(l); await put([done(l[0], 0), done(l[1], 0), l[2]]);
    await openCard(A); await a.clickRole('Más opciones'); await a.clickText('Reemplazar ejercicio');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Buscar ejercicio' }), { target: { value: 'Press Banca con Pausa' } }); await a.settle();
    await a.click((await screen.findAllByText('Press Banca con Pausa')).at(-1));
    expect(fins()).toEqual([now(), now(), null]);
  });

  it('nunca pisa: la hora que ya tenía el que queda o el que sale se conserva', async () => {
    const l = trio(); await start(l); await put([{ ...done(l[0], 0), finishedAt: EARLY }, done(l[1], 0), l[2]]);
    await a.act(async () => st_().toggleSuperset(0, { autoClose: true })); await a.settle();
    expect(fins()).toEqual([EARLY, now(), null]);
  });

  it('sin la opción (vista actual), separar, borrar, reordenar y sustituir no cierran', async () => {
    const l = trio(); await start(l); const base = [done(l[0], 0), l[1], l[2]];
    for (const op of [(s) => s.toggleSuperset(0), (s) => s.removeExercise('b'), (s) => s.moveExercise(2, -1), (s) => s.swapExercise('a', 'Zancada', 'barbell')]) {
      await put(base); await a.act(async () => op(st_())); await a.settle();
      expect(fins().every((f) => f === null)).toBe(true);
    }
    await put([done(l[0], 0), done(l[1], 0), l[2]]); await a.act(async () => st_().swapExercise('b', 'Zancada', 'barbell')); await a.settle();
    expect(fins()).toEqual([null, null, null]); // grupo terminado y sin hora: sustituir tampoco cierra
  });
});

describe('sin la opción (vista actual) el store no cierra ni reabre', () => {
  it('marcar, desmarcar, agregar, borrar y deshacer dejan finishedAt como estaba', async () => {
    await start([ex('a', A, 2)]); const s = () => store.useSessionStore.getState();
    s().toggleSetCompleted('a', 0); s().toggleSetCompleted('a', 1); expect(fins()).toEqual([null]);
    s().finishExercise('a'); const at = fins()[0];
    s().toggleSetCompleted('a', 1); s().addSet('a'); expect(fins()).toEqual([at]);
    s().finishExercise('a'); s().removeSet('a', 2); const rec = s().removeSet('a', 1); expect(fins()).toEqual([null]);
    s().undoLastDelete(rec.token); expect(fins()).toEqual([null]);
  });
});

describe('reglas puras', () => {
  it('no muta lo que recibe, ignora series nulas y un id que no existe', () => {
    const list = [{ id: 'a', sets: [null, { completed: true }] }]; const copy = JSON.stringify(list);
    expect(closeIfDone(list, 'a', 'T')[0].finishedAt).toBe('T'); expect(JSON.stringify(list)).toBe(copy);
    expect(closeIfDone(list, 'zz', 'T')).toBe(list);
    expect(afterToggle(list, list, 'a', { completed: false, memory: {}, now: 'T' })).toEqual({ exercises: list, memory: {} });
  });
});

it('de punta a punta: 3 ejercicios hechos solo con HECHA → el reporte trae el «Tiempo» de los tres', async () => {
  await start([ex('a', A, 2, { tag: 'main_lift' }), ex('b', B, 2, { tag: 'main_lift' }), ex('c', C, 2, { tag: 'main_lift' })]);
  for (const min of [4, 5, 3, 4, 2, 3]) { a.tick(min * 60 - 1); await hecha(); }
  const s = { ...a.store(), historyId: 'h', completedAt: now() };
  const report = generateSessionReport(s, { allSessions: [] });
  expect(report.split('\n').filter((l) => l.startsWith('  Tiempo:'))).toEqual(['  Tiempo: 9 min', '  Tiempo: 7 min', '  Tiempo: 5 min']);
  const times = generateExerciseTimeReport([s]);
  for (const n of [A, B, C]) expect(times).toContain(`${n} [main_lift] · n=1`);
}, 60000);

it('de punta a punta: «+ Serie» en el primero con el segundo ya cerrado → el reporte mantiene el «Tiempo» de los tres', async () => {
  await start([ex('a', A, 1, { tag: 'main_lift' }), ex('b', B, 2, { tag: 'main_lift' }), ex('c', C, 1, { tag: 'main_lift' })]);
  const after = async (min) => { a.tick(min * 60 - 1); await hecha(); };
  await after(4); await after(5); await after(3); // Sentadilla (4 min) y Prensa (8 min), cerradas
  await openCard(A); await a.clickRole('+ Serie'); await after(6); // la serie extra
  await after(2); // Remo
  const report = generateSessionReport({ ...a.store(), historyId: 'h', completedAt: now() }, { allSessions: [] });
  expect(report.split('\n').filter((l) => l.startsWith('  Tiempo:'))).toEqual(['  Tiempo: 4 min', '  Tiempo: 8 min', '  Tiempo: 8 min']);
}, 60000);
