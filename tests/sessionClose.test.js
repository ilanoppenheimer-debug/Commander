// @vitest-environment jsdom
// E8: lo que el cierre de sesión escribe en Dexie. Por cada camino (guardar, plantilla nueva, actualizar plantilla, poda de series,
// superset, descartar, duración inusual, bloques, plantilla de origen archivada o en la Papelera, Drive y fallos inyectados) se
// compara contra el golden capturado de App.jsx ANTES de mover el cierre a un hook (tests/golden/sessionClose.golden.js):
//   · el estado final de history, routines, settings, trash y blocks (JSON literal, claves ordenadas),
//   · los backups automáticos (trigger, orden y cuántas filas de cada tabla tenía cada snapshot),
//   · la secuencia de escrituras (hooks de Dexie) y las llamadas a Drive,
//   · si la sesión sigue abierta y qué rechazo no manejado salió, y el HTML del aviso y del banner.
// Fecha fija (solo Date): ids derivados de Date.now() y updatedAt son deterministas.
import { createHash } from 'node:crypto';
import 'fake-indexeddb/auto';
import { it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import React from 'react';
import fs from 'fs';
import { createHash } from 'crypto';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import golden from './golden/sessionClose.golden.js';

const L = vi.hoisted(() => ({ drive: [], signedIn: false, failBlocks: false }));
vi.mock('../src/services/googleDriveService', async (io) => ({
  ...(await io()),
  isSignedIn: async () => { L.drive.push('isSignedIn'); return L.signedIn; },
  performDriveBackup: async () => { L.drive.push('performDriveBackup'); },
}));
// El logger escribe en la tabla logs de forma asíncrona (también desde listeners de errores no manejados) y esas escrituras se filtran al
// snapshot del escenario siguiente: se reemplaza por un doble sin efectos para que el checksum de los backups no dependa de ellas.
vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));
vi.mock('../src/db/blocks', async (io) => {
  const m = await io();
  return { ...m, getActiveBlocks: (...a) => (L.failBlocks ? Promise.reject(new Error('getActiveBlocks falló')) : m.getActiveBlocks(...a)) };
});

let App; let db;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js')); });
afterEach(cleanup);
afterAll(() => { if (process.env.CLOSE_OUT) fs.writeFileSync(process.env.CLOSE_OUT, JSON.stringify(out, null, 1)); }); // para capturar el golden

const NOW = '2026-11-29T12:00:00Z';
const START = '2026-11-29T11:15:00.000Z'; // 45 min antes
const st = (id, type, weight, reps, completed, extra = {}) => ({ id, type, weight, reps, rpe: '', completed, ...extra });
const ex = (id, name, sets, extra = {}) => ({ id, name, equipment: 'barbell', tag: 'main_lift', restSeconds: 120, sets, ...extra });
const session = (over = {}) => ({ id: 'session-1795953600000', name: 'LEGS', routineId: null, sessionNum: null, contextNotes: '', closingNotes: '', startTime: START,
  phaseEnabledExIds: [], exercises: [ex('e1', 'Sentadilla', [st('a', 'top', '100', '5', true), st('b', 'normal', '90', '5', true)])], ...over });
const routine = (id, name, over = {}) => ({ routineId: id, id, name, archived: false, lastPerformed: null,
  exercises: [ex('x1', 'Sentadilla', [st('s1', 'top', 80, 5, false), st('s2', 'normal', 70, 5, false)], { notes: 'Nota del Coach' })], ...over });
const block = (id, appliesTo, over = {}) => ({ id, name: `Bloque ${id}`, status: 'active', appliesTo, startedAt: '2026-11-01T00:00:00Z', ...over });

const stable = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((q) => [q, x[q]])) : x)));
const wlog = [];
const hooks = [];
const watch = (table, label) => {
  const c = (pk, obj) => { wlog.push(`${label}:create${label === 'backups' ? `(${obj.trigger})` : ''}`); };
  const u = (mods, pk) => { wlog.push(`${label}:update`); };
  const d = (pk) => { wlog.push(`${label}:delete`); };
  table.hook('creating', c); table.hook('updating', u); table.hook('deleting', d);
  hooks.push(() => { table.hook('creating').unsubscribe(c); table.hook('updating').unsubscribe(u); table.hook('deleting').unsubscribe(d); });
};
const fails = []; // [{ table, op, nth }]
const failer = (table, op, nth) => {
  let n = 0;
  const f = () => { n += 1; if (n === nth) throw new Error(`fallo inyectado en ${table.name}.${op} #${nth}`); };
  table.hook(op === 'create' ? 'creating' : 'updating', f);
  hooks.push(() => table.hook(op === 'create' ? 'creating' : 'updating').unsubscribe(f));
};
const reset = async () => {
  cleanup(); hooks.splice(0).forEach((f) => f()); wlog.length = 0; L.drive.length = 0; L.signedIn = false; L.failBlocks = false;
  localStorage.clear(); const sm = await import('../src/stores/sessionStore.js'); sm.cancelPendingSessionPersist(); sm.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
  await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, encendido a propósito
};
const clean = (rows) => stable(rows.map(({ _id, ...r }) => ({ ...r, ...(r._id !== undefined ? { _id } : {}) })));
// filas por tabla (history, routines, customExercises, blocks, trash) + sha256 del contenido: fija el estado que vio cada snapshot
const snapshotCounts = (b) => ({ filas: [b.counts.history, b.counts.routines, b.counts.customExercises, b.counts.blocks, b.counts.trash], sha: huella(b) });
// El interruptor va guardado en apagado (explícito): la huella se calcula sin esa fila, como se capturó el golden.
const huella = (b) => createHash('sha256').update(JSON.stringify({ ...b.data, settings: b.data.settings.filter((r) => r.key !== 'newDesign') })).digest('hex');
const dump = async ({ baseBackups = new Set(), ...extra } = {}) => ({
  history: clean(await db.history.toArray()), routines: clean(await db.routines.toArray()),
  settings: stable((await db.settings.toArray()).filter((s) => s.key === 'activeSession' || s.key === 'routinesDedupeV1')),
  trash: clean(await db.trash.toArray()), blocks: clean(await db.blocks.toArray()),
  backups: (await db.backups.orderBy('createdAt').toArray()).filter((b) => !baseBackups.has(b.id)).map((b) => ({ trigger: b.trigger, ...snapshotCounts(b) })),
  writes: [...wlog], drive: [...L.drive], ...extra,
});
const grab = (el) => (el ? el.outerHTML.replace(/ value="[^"]*"/g, '') : '(no está)');

const out = {};
const run = async (name, { seed = async () => {}, active = session(), signedIn = false, failBlocks = false, setup = () => {}, drive, expectToast = null, settle = 900, rejections = false }) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW));
  await reset();
  const { setSetting } = await import('../src/db/repository.js');
  await seed();
  if (active) await setSetting('activeSession', active);
  for (const [t, label] of [[db.history, 'history'], [db.routines, 'routines'], [db.settings, 'settings'], [db.trash, 'trash'], [db.blocks, 'blocks'], [db.backups, 'backups']]) watch(t, label);
  L.signedIn = signedIn; L.failBlocks = failBlocks; setup();
  const rejected = []; let baseBackups = new Set();
  const onRej = (e) => rejected.push(String(e?.message ?? e));
  let saved;
  if (rejections) { saved = process.listeners('unhandledRejection'); process.removeAllListeners('unhandledRejection'); process.on('unhandledRejection', onRej); }
  try {
    render(React.createElement(App));
    await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 400)); // que termine lo del arranque (migraciones con sus backups, auto-backup a Drive)
    wlog.length = 0; L.drive.length = 0; // lo que importa es lo que escribe el cierre, no el arranque
    baseBackups = new Set((await db.backups.toArray()).map((b) => b.id));
    await screen.findByRole('button', { name: /Finalizar sesión/i });
    fireEvent.click(screen.getByRole('button', { name: /Finalizar sesión/i }));
    await screen.findByText('Sesión completada');
    await drive(screen);
    await new Promise((r) => setTimeout(r, settle)); // deja correr lo que no se espera (backups, Drive) y el borrado diferido de activeSession
    const toast = document.querySelector('div.fixed.top-4');
    out[name] = await dump({ baseBackups,
      sesionAbierta: !!screen.queryByRole('button', { name: /Finalizar sesión/i }),
      modalAbierto: !!screen.queryByText('Sesión completada'),
      aviso: toast ? toast.textContent : null,
      banner: grab(screen.queryByText('¿Enviar el reporte al Coach?')?.closest('div.fixed')),
      header: grab(document.querySelector('header')),
      rechazos: [...rejected],
    });
  } finally {
    if (rejections) { process.removeAllListeners('unhandledRejection'); saved.forEach((f) => process.on('unhandledRejection', f)); }
    vi.useRealTimers();
  }
};
const click = (s, name) => fireEvent.click(s.getByRole('button', { name }));
const guardar = (s) => click(s, /Guardar en Historial/);

it('1 libre: guardar', async () => { await run('libre_guardar', { drive: async (s) => guardar(s) }); });
it('2 libre: guardar como plantilla nueva', async () => {
  await run('libre_plantilla_nueva', { drive: async (s) => { fireEvent.click(s.getByText('Guardar como plantilla nueva')); guardar(s); } });
});
it('3 libre: plantilla con nombre en conflicto → actualizar la existente', async () => {
  await run('libre_plantilla_conflicto_actualizar', {
    seed: async () => { await db.routines.add(routine('r-legs', 'LEGS')); },
    drive: async (s) => { fireEvent.click(s.getByText('Guardar como plantilla nueva')); fireEvent.click(await s.findByText('Actualizar la existente')); guardar(s); },
  });
});
it('4 sesión de plantilla: guardar sin tocar el botón (solo lastPerformed)', async () => {
  await run('plantilla_sin_actualizar', {
    seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); },
    active: session({ name: 'TORSO', routineId: 'r-torso', exercises: [ex('x1', 'Sentadilla', [st('s1', 'top', '85', '5', true), st('s2', 'normal', '75', '6', true)])] }),
    drive: async (s) => guardar(s),
  });
});
it('5 sesión de plantilla: "Actualizar plantilla"', async () => {
  await run('plantilla_actualizar', {
    seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); },
    active: session({ name: 'TORSO', routineId: 'r-torso', exercises: [ex('x1', 'Sentadilla', [st('s1', 'top', '85', '5', true), st('s2', 'normal', '75', '6', true)])] }),
    drive: async (s) => { fireEvent.click(s.getByText(/Actualizar plantilla TORSO/)); guardar(s); },
  });
});
it('6 poda de series: sin marcar, vacías y ejercicio sin series quedan fuera', async () => {
  await run('poda_series', {
    active: session({ exercises: [
      ex('e1', 'Sentadilla', [st('a', 'top', '100', '5', true), st('b', 'normal', '90', '5', false), st('c', 'drop', '', '', true), st('d', 'amrap', '180', '', false)]),
      ex('e2', 'Press Banca', [st('f', 'normal', '60', '8', false)]),
    ] }),
    drive: async (s) => { await s.findByTestId('unsaved-sets-warning'); guardar(s); },
  });
});
it('7 superset: queda de 1 → suelto; el de 3 que pierde uno sigue siendo de 2', async () => {
  await run('superset_poda', {
    active: session({ exercises: [
      ex('e1', 'Sentadilla', [st('a', 'normal', '100', '5', true)], { supersetId: 'A' }), ex('e2', 'Remo', [st('b', 'normal', '60', '8', false)], { supersetId: 'A' }),
      ex('e3', 'Press Banca', [st('c', 'normal', '80', '5', true)], { supersetId: 'B' }), ex('e4', 'Dominadas', [st('d', 'normal', '0', '8', true)], { supersetId: 'B' }),
      ex('e5', 'Curl', [st('e', 'normal', '20', '10', false)], { supersetId: 'B' }),
    ] }),
    drive: async (s) => guardar(s),
  });
});
it('8 descartar con series', async () => { await run('descartar_con_series', { drive: async (s) => click(s, /Descartar sesión/) }); });
it('9 sesión vacía: solo se puede descartar', async () => {
  await run('sesion_vacia', {
    active: session({ exercises: [ex('e1', 'Sentadilla', [st('a', 'top', '100', '5', false)])] }),
    drive: async (s) => { expect(s.queryByRole('button', { name: /Guardar en Historial/ })).toBeNull(); click(s, /Descartar sesión/); },
  });
});
const largo = () => session({ startTime: '2026-11-28T20:00:00.000Z' }); // 16 h
it('10a duración inusual: guardar así', async () => { await run('duracion_mantener', { active: largo(), drive: async (s) => { guardar(s); fireEvent.click(await s.findByText('Sí, guardar así')); } }); });
it('10b duración inusual: no registrar duración', async () => { await run('duracion_descartar', { active: largo(), drive: async (s) => { guardar(s); fireEvent.click(await s.findByText('No registrar duración')); } }); });
it('10c duración inusual: corregir', async () => {
  await run('duracion_corregir', { active: largo(), drive: async (s) => {
    guardar(s); fireEvent.click(await s.findByText('Corregir'));
    fireEvent.change(await s.findByPlaceholderText('Minutos reales'), { target: { value: '55' } }); fireEvent.click(s.getByText('Guardar con esta duración'));
  } });
});
it('11 bloques activos: blockIds y aviso de ejercicios sin tag', async () => {
  await run('bloques', {
    seed: async () => { await db.blocks.bulkAdd([block('b1', ['main_lift']), block('b2', ['isolation']), block('b3', ['secondary'])]); },
    active: session({ exercises: [ex('e1', 'Sentadilla', [st('a', 'top', '100', '5', true)]), ex('e2', 'Ejercicio raro', [st('b', 'normal', '10', '10', true)], { tag: undefined })] }),
    drive: async (s) => guardar(s),
  });
});
it('11a bloques: dos bloques coinciden con los tags de la sesión', async () => {
  await run('bloques_varios', {
    seed: async () => { await db.blocks.bulkAdd([block('b1', ['main_lift']), block('b2', ['isolation']), block('b3', ['secondary'])]); },
    active: session({ exercises: [ex('e1', 'Sentadilla', [st('a', 'top', '100', '5', true)]), ex('e2', 'Remo', [st('b', 'normal', '60', '8', true)], { tag: 'secondary' })] }),
    drive: async (s) => guardar(s),
  });
});
it('11b bloques: sin ejercicios sin tag (aviso normal)', async () => {
  await run('bloques_sin_untagged', { seed: async () => { await db.blocks.add(block('b1', ['main_lift'])); }, drive: async (s) => guardar(s) });
});
it('12a getActiveBlocks falla: se pregunta y "Guardar sin bloque" guarda con blockIds vacío', async () => {
  await run('bloques_falla_guardar_sin_bloque', {
    seed: async () => { await db.blocks.add(block('b1', ['main_lift'])); }, failBlocks: true,
    drive: async (s) => { guardar(s); const d = await s.findByRole('alertdialog'); out.dialogo_bloques = d.textContent; fireEvent.click(within(d).getByRole('button', { name: 'Guardar sin bloque' })); },
  });
});
it('12b getActiveBlocks falla: "Volver" no escribe datos y la sesión sigue abierta', async () => {
  await run('bloques_falla_volver', {
    seed: async () => { await db.blocks.add(block('b1', ['main_lift'])); }, failBlocks: true,
    drive: async (s) => { guardar(s); const d = await s.findByRole('alertdialog'); fireEvent.click(within(d).getByRole('button', { name: 'Volver' })); },
  });
});
it('13 plantilla de origen archivada: se guarda como libre y se actualiza su lastPerformed sin desarchivar', async () => {
  await run('origen_archivada', {
    seed: async () => { await db.routines.add(routine('r-arch', 'VIEJA', { archived: true })); },
    active: session({ name: 'VIEJA', routineId: 'r-arch' }),
    drive: async (s) => { await s.findByTestId('finish-origin-gone'); guardar(s); },
  });
});
it('14 plantilla de origen en la Papelera: no hay fila que actualizar', async () => {
  await run('origen_en_papelera', {
    seed: async () => { await db.trash.add({ kind: 'routine', deletedAt: NOW, data: routine('r-trash', 'BORRADA') }); },
    active: session({ name: 'BORRADA', routineId: 'r-trash' }),
    drive: async (s) => { await s.findByTestId('finish-origin-gone'); guardar(s); },
  });
});
it('15 Drive con sesión iniciada (doble)', async () => { await run('drive_firmado', { signedIn: true, drive: async (s) => guardar(s) }); });
it('16a falla saveSession: sin historial, la sesión sigue abierta', async () => {
  await run('falla_history', { rejections: true, setup: () => failer(db.history, 'create', 1), drive: async (s) => guardar(s) });
});
it('16b falla markRoutinePerformed: historial guardado, sesión abierta', async () => {
  await run('falla_lastPerformed', {
    rejections: true, seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); }, active: session({ name: 'TORSO', routineId: 'r-torso' }),
    setup: () => failer(db.routines, 'update', 1), drive: async (s) => guardar(s),
  });
});
it('16c falla la actualización de la plantilla (2º update de routines)', async () => {
  await run('falla_actualizar_plantilla', {
    rejections: true, seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); }, active: session({ name: 'TORSO', routineId: 'r-torso' }),
    setup: () => failer(db.routines, 'update', 2), drive: async (s) => { fireEvent.click(s.getByText(/Actualizar plantilla TORSO/)); guardar(s); },
  });
});
it('16d falla el guardado de la plantilla nueva', async () => {
  await run('falla_plantilla_nueva', {
    rejections: true, setup: () => failer(db.routines, 'create', 1), drive: async (s) => { fireEvent.click(s.getByText('Guardar como plantilla nueva')); guardar(s); },
  });
});
it('16e reintento tras la falla de lastPerformed: converge en una sola fila de historial', async () => {
  await run('reintento_converge', {
    rejections: true, seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); }, active: session({ name: 'TORSO', routineId: 'r-torso' }),
    setup: () => failer(db.routines, 'update', 1),
    drive: async (s) => { guardar(s); await new Promise((r) => setTimeout(r, 300)); vi.setSystemTime(new Date('2026-11-29T12:00:05Z')); guardar(s); },
  });
});
it('16f doble confirmación: dos toques seguidos en Guardar (una sola fila y un solo par de backups)', async () => {
  await run('doble_confirmacion', { drive: async (s) => { guardar(s); out.doble_boton_deshabilitado = String(s.getByRole('button', { name: /Guardar en Historial/ }).disabled); guardar(s); } });
});
it('16g reintento tras fallar la plantilla nueva', async () => {
  await run('reintento_plantilla_nueva', {
    rejections: true, setup: () => failer(db.routines, 'create', 1),
    drive: async (s) => { fireEvent.click(s.getByText('Guardar como plantilla nueva')); guardar(s); await new Promise((r) => setTimeout(r, 300)); guardar(s); },
  });
});
it('16h reintento tras fallar la actualización de la plantilla', async () => {
  await run('reintento_actualizar_plantilla', {
    rejections: true, seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); }, active: session({ name: 'TORSO', routineId: 'r-torso' }),
    setup: () => failer(db.routines, 'update', 2),
    drive: async (s) => { fireEvent.click(s.getByText(/Actualizar plantilla TORSO/)); guardar(s); await new Promise((r) => setTimeout(r, 300)); guardar(s); },
  });
});
it('16i reintento después de recargar la app (la sesión se retoma desde la base)', async () => {
  await run('reintento_tras_recarga', {
    rejections: true, seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); }, active: session({ name: 'TORSO', routineId: 'r-torso' }),
    setup: () => failer(db.routines, 'update', 1),
    drive: async (s) => {
      guardar(s); await new Promise((r) => setTimeout(r, 400));
      cleanup(); const sm = await import('../src/stores/sessionStore.js'); sm.cancelPendingSessionPersist();
      sm.useSessionStore.setState({ session: null, hydrated: false, volumeHintNonce: 0, lastDeleted: null });
      render(React.createElement(App));
      await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
      fireEvent.click(await screen.findByRole('button', { name: /Finalizar sesión/i })); await screen.findByText('Sesión completada');
      guardar(screen);
    },
  });
});
it('17 el aviso de volumen sale al iniciar una sesión y no al recargar', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW));
  await reset();
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  const textos = [];
  fireEvent.click(screen.getByText('Entrenamiento Libre'));
  await screen.findByText(/Sube el volumen multimedia/); textos.push(grab(screen.getByText(/Sube el volumen multimedia/).closest('div.fixed')));
  await new Promise((r) => setTimeout(r, 300));
  cleanup(); // "recargar": el store de la sesión se vuelve a hidratar desde la base
  const sm = await import('../src/stores/sessionStore.js'); sm.cancelPendingSessionPersist();
  await new Promise((r) => setTimeout(r, 600));
  sm.useSessionStore.setState({ session: null, hydrated: false, volumeHintNonce: 0, lastDeleted: null }); // recargar de verdad: el store arranca de cero
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 300));
  out.aviso_volumen = { alIniciar: textos, alRecargar: screen.queryByText(/Sube el volumen multimedia/) ? 'aparece' : 'no aparece' };
  vi.useRealTimers();
});

it('lo que escribe el cierre es idéntico al capturado antes de moverlo', () => {
  expect(Object.keys(out).sort()).toEqual(Object.keys(golden).sort());
  const fp = (v) => (v == null || v.length <= 40 ? v : `sha256:${createHash('sha256').update(v).digest('hex')}:${v.length}`); // el HTML del banner/encabezado va como huella
  const compact = (k, v) => (typeof v === 'string' ? v : k === 'aviso_volumen' ? { alIniciar: v.alIniciar.map(fp), alRecargar: v.alRecargar } : { ...v, header: fp(v.header), banner: fp(v.banner) });
  for (const k of Object.keys(golden)) expect(compact(k, out[k]), k).toEqual(golden[k]);
});
