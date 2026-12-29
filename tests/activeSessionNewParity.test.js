// @vitest-environment jsdom
// PARIDAD de la vista nueva (zona 1) con la vista actual: las MISMAS acciones del atleta, hechas por la UI de cada una, dejan el mismo store, los mismos
// eventos de descanso, los mismos avisos, las mismas llamadas a finalizar/descartar y la misma vibración. Solo el HTML puede (y debe) diferir.
// La vista actual está congelada por su golden (tests/activeSessionGolden.test.js); aquí se compara contra ella EN VIVO, estado por estado.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const PB = 'Press Banca'; const DO = 'Dominadas'; const KA = 'Extensión Katana'; const BA = 'Curl Bayesiano';
const BLOCK = { id: 'b1', name: 'Bloque', type: 'intensification', status: 'active', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: 12, startedAt: '2026-12-01T00:00:00.000Z', params: { backoffPctOfTop: 0.9, repsRange: [3, 6], rpeRange: [7.5, 8.5] } };
const HISTORY = [{ historyId: 'h-1', name: 'TORSO', completedAt: '2026-12-07T15:00:00.000Z', exercises: [
  { id: 'x1', name: PB, equipment: 'barbell', tag: 'main_lift', sets: [{ type: 'top', weight: '95', reps: '3', rpe: '8', completed: true }] },
] }];
const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'TORSO', exercises: [
  { id: 'e1', name: PB, equipment: 'barbell', restSeconds: 120, sets: [st('s1', { type: 'top', weight: '100', reps: '3' }), st('s2', { type: 'back' }), st('s3', { type: 'back' })] },
  { id: 'e2', name: DO, equipment: 'bodyweight', restSeconds: 90, sets: [st('s4', { weight: '10', reps: '6' }), st('s5', { weight: '10', reps: '6' })] },
  { id: 'e3', name: KA, equipment: 'cable', restSeconds: 60, supersetId: 'g1', sets: [st('s6', { weight: '18.25', reps: '10' }), st('s7', { weight: '18.25', reps: '10' })] },
  { id: 'e4', name: BA, equipment: 'dumbbell', restSeconds: 60, supersetId: 'g1', sets: [st('s8', { weight: '21.75', reps: '10' }), st('s9', { weight: '21.75', reps: '10' })] },
] });
const before = async () => { const m = await import('../src/constants/exerciseMetadata.js'); m.saveExerciseMeta(PB, { defaultTag: 'main_lift' }); };

// Acciones equivalentes por vista. En la vista nueva se completa «la serie actual» con HECHA (en orden); en la actual, con el ✓ de la serie.
const drivers = {
  old: (a) => ({
    done: (name, i) => a.complete(name, i),
    del: (name, i) => a.del(name, i),
    addSet: (name) => a.addSet(name),
    finishEx: (name) => a.finishEx(name),
    delEx: (name) => a.delEx(name),
    joinNext: (last) => a.link(last),
    memberDel: (name, i) => a.del(name, i),
    memberAdd: (name) => a.addSet(name),
    move: (name, dir) => a.move(name, dir),
    openFinish: () => a.clickText('Finalizar sesión', { selector: 'button' }),
    save: () => a.clickText('Guardar en Historial'),
    discard: () => a.clickText('Descartar sesión'),
  }),
  new: (a) => ({
    done: async () => { await a.clickRole(/^HECHA/); },
    del: (name, i) => a.click(screen.getAllByLabelText('Borrar serie')[i]),
    addSet: () => a.clickRole('+ Serie'),
    finishEx: () => a.clickRole('Finalizar ejercicio'),
    memberOpen: async (name) => { if (!screen.queryByRole('button', { name: `Series de ${name}` })) await a.click(screen.getByRole('button', { name: new RegExp(name) })); await a.click(screen.getByRole('button', { name: `Series de ${name}` })); },
    memberDel: async function (name, i) { await this.memberOpen(name); await a.click(screen.getAllByLabelText('Borrar serie')[i]); },
    memberAdd: async function (name) { await this.memberOpen(name); await a.clickRole('+ Serie'); },
    joinNext: async (last, group) => { await a.click(screen.getByRole('button', { name: new RegExp(group) })); await a.clickRole('Más opciones'); await a.clickText('Unir el siguiente'); }, // abre el grupo y lo une con el de abajo
    delEx: async () => { await a.clickRole('Más opciones'); await a.clickText('Borrar ejercicio'); }, // el ejercicio abierto (el primero, en curso)
    move: async (name, dir) => { await a.clickRole('Ordenar y editar ejercicios'); await a.click(within(screen.getByTestId('ejercicios')).getByRole('button', { name: new RegExp(`^${name}`) })); await a.clickRole(dir < 0 ? 'Subir' : 'Bajar'); await a.act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }); await a.clickRole('LISTO'); },
    openFinish: () => a.clickRole('Finalizar'),
    save: () => a.clickRole('GUARDAR'),
    discard: async () => { await a.clickRole('Descartar'); const d2 = a.screen.queryByRole('alertdialog'); if (d2) await a.click(a.within(d2).getByRole('button', { name: 'Descartar' })); },
  }),
};

const run = async (view, script, mk = routine) => {
  const a = await boot({ routine: mk(), history: HISTORY, blocks: [BLOCK], before, view });
  const d = drivers[view](a); const recs = [];
  const rec = async (k) => { const r = await a.snap(k); delete r.html; delete r.portals; recs.push([k, r]); };
  await rec('inicio');
  await script(a, d, rec);
  a.stop();
  return recs;
};
// `closed`: { [estado]: [ejercicios] } que la vista nueva cierra sola en ese paso (cierre automático, tests/autoClose.test.js). Es la ÚNICA diferencia permitida:
// se exige que `fin` esté justo ahí, se quita, y lo demás tiene que ser igual.
const withoutAutoClose = (rec, oldRec, names) => {
  for (const name of names) {
    const e = rec.store.changed.find((x) => x.name === name);
    expect(e?.fin, `${name} cerrado`).toBeTruthy(); delete e.fin;
    if (!oldRec.store.changed.some((x) => x.name === name)) rec.store.changed = rec.store.changed.filter((x) => x !== e); // el otro miembro del grupo solo cambió por el cierre
  }
};
// `newToast`: { [estado]: mensaje } avisos que solo da la vista nueva (cortar con series pendientes, con «Deshacer»). Se exigen y se quitan.
const parity = async (script, mk = routine, closed = {}, newToast = {}) => {
  const old = await run('old', script, mk); const nw = await run('new', script, mk);
  expect(nw.map(([k]) => k)).toEqual(old.map(([k]) => k));
  old.forEach(([k, r], i) => { if (closed[k]) withoutAutoClose(nw[i][1], r, closed[k]); });
  old.forEach(([k], i) => {
    if (!newToast[k]) return;
    expect(nw[i][1].toasts).toEqual([[newToast[k], 'info', { duration: 8000, action: 'Deshacer' }]]); delete nw[i][1].toasts;
  });
  old.forEach(([k, r], i) => expect(nw[i][1], k).toEqual(r));
  return nw;
};

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

describe('vista nueva = vista actual (store, eventos de descanso, avisos, llamadas, vibración)', () => {
  it('recorrer la sesión en orden: top + back-offs con placeholders, suelto, y un superset de dos (descanso solo al cerrar la ronda)', async () => {
    const recs = await parity(async (a, d, rec) => {
      await d.done(PB, 0); await rec('pb_top');
      await d.done(PB, 1); await rec('pb_back_1');
      await d.done(PB, 2); await rec('pb_back_2');
      await d.done(DO, 0); await rec('dominadas_1');
      await d.done(DO, 1); await rec('dominadas_2');
      await d.done(KA, 0); await rec('superset_a_ronda_1_sin_descanso');
      await d.done(BA, 0); await rec('superset_b_ronda_1_con_descanso');
      await d.done(KA, 1); await rec('superset_a_ronda_2');
      await d.done(BA, 1); await rec('superset_b_ronda_2');
    }, routine, { pb_back_2: [PB], dominadas_2: [DO], superset_b_ronda_2: [KA, BA] });
    // sanidad: el descanso solo salió tras PB, DO y el cierre de cada ronda del superset
    expect(recs.filter(([, r]) => r.events?.length).map(([k]) => k)).toEqual(['pb_top', 'pb_back_1', 'pb_back_2', 'dominadas_1', 'dominadas_2', 'superset_b_ronda_1_con_descanso', 'superset_b_ronda_2']);
  }, 120000);

  it('borrar una serie y deshacer; agregar una; finalizar el ejercicio', async () => {
    await parity(async (a, d, rec) => {
      await d.done(PB, 0); await rec('pb_top');
      await d.del(PB, 1); await rec('borrar_serie');
      await a.undo(); await rec('deshacer');
      await d.addSet(PB); await rec('mas_serie');
      await d.finishEx(PB); await rec('finalizar_ejercicio');
    }, routine, {}, { finalizar_ejercicio: 'Ejercicio finalizado' });
  }, 120000);

  it('borrar el ejercicio y deshacer; mover un ejercicio de lugar', async () => {
    await parity(async (a, d, rec) => {
      await d.delEx(PB); await rec('borrar_ejercicio');
      await a.undo(); await rec('deshacer_ejercicio');
    });
    await parity(async (a, d, rec) => {
      await d.move(PB, 1); await rec('bajar_press_banca');
    });
  }, 120000);

  it('borrar una serie de un miembro del superset (con Deshacer) y agregarle una, desde su hoja = lo mismo que en la vista actual', async () => {
    await parity(async (a, d, rec) => {
      await d.memberDel(KA, 0); await rec('borrar_serie_de_katana');
      await a.undo(); await rec('deshacer');
      await d.memberAdd(BA); await rec('mas_serie_en_bayesiano');
    });
  }, 120000);

  it('armar un trío: «Unir el siguiente» (⋯ del grupo) = encadenar el último miembro con el de abajo; y la ronda siguiente corre igual', async () => {
    const PLA = 'Curl Martillo';
    const mk = () => { const r = routine(); r.exercises.push({ id: 'e5', name: PLA, equipment: 'dumbbell', restSeconds: 60, sets: [st('s10', { weight: '12', reps: '10' }), st('s11', { weight: '12', reps: '10' })] }); return r; };
    const recs = await parity(async (a, d, rec) => {
      await d.joinNext(BA, KA); await rec('unir_curl_al_dueto');
      await d.done(KA, 0); await rec('trio_a');
      await d.done(BA, 0); await rec('trio_b');
      await d.done(PLA, 0); await rec('trio_c_con_descanso');
    }, mk);
    const e = recs.find(([k]) => k === 'trio_c_con_descanso')[1];
    expect(e.events.length).toBe(1);
  }, 120000);

  it('finalizar la sesión (guardar) y descartarla: mismas llamadas', async () => {
    await parity(async (a, d, rec) => {
      await d.done(PB, 0); await rec('pb_top');
      await d.openFinish(); await d.save(); await rec('guardar');
    });
    await parity(async (a, d, rec) => {
      await d.done(PB, 0); await rec('pb_top');
      await d.openFinish(); await d.discard(); await rec('descartar');
    });
  }, 120000);
});
