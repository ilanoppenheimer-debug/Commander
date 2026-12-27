// @vitest-environment jsdom
// Cambiar el nombre de un ejercicio (de los dos diseños): nada se escribe antes de confirmar, unir conserva el destino y, si
// algo falla, no queda a medias. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act, renderHook } from '@testing-library/react';
import { db } from '../src/db/database.js';
import { previewRenameExercise, renameExercise } from '../src/utils/exerciseRename.js';
import { restoreFromBackup } from '../src/services/backupService.js';
import { useSessionStore, cancelPendingSessionPersist } from '../src/stores/sessionStore.js';
import { READY_KEY, readReady, writeReady, shownState } from '../src/utils/routineImport/readyRoutine.js';
import { readRoutine } from '../src/utils/routineImport/flow.js';
import { useCoachImport } from '../src/hooks/useCoachImport.js';
import { renameErrorText } from '../src/hooks/useFormularioEjercicio.js';
import FormularioEjercicio from '../src/components/selector/FormularioEjercicio.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { nombresDelSelector } from '../src/utils/selectorEjercicios.js';
import { routineMd, exBlock } from './fixtures/builders.js';

vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

const META = 'ironCmdrExMeta';
const manual = (campo, valor, cuando = '2026-01-01T00:00:00.000Z') => ({ [campo]: valor, [`${campo}Override`]: true, [`${campo}AssignedAt`]: cuando, [`${campo}AssignedBy`]: 'user-manual' });
const set = { id: 's', type: 'normal', weight: 40, reps: 8, completed: true };
const ex = (name) => ({ id: name, name, sets: [set] });
const sesion = (id, ...nombres) => ({ historyId: id, name: id, completedAt: `2026-11-${id.slice(1).padStart(2, '0')}T12:00:00Z`, exercises: nombres.map(ex) });
const plantilla = (id, ...nombres) => ({ routineId: id, name: id, exercises: nombres.map(ex), archived: false });

const sembrar = async ({ propios = ['Zancada Mía', 'Curl Mío'], history, routines, trash, meta } = {}) => {
  await db.customExercises.bulkAdd(propios.map((name) => ({ name })));
  await db.history.bulkAdd(history ?? [sesion('h1', 'Zancada Mía', 'Curl Mío'), sesion('h2', 'zancada  mia'), sesion('h3', 'Otro Ejercicio')]);
  await db.routines.bulkAdd(routines ?? [plantilla('r1', 'ZANCADA MIA', 'Curl Mío'), { ...plantilla('r2', 'Zancada Mía'), archived: true }]);
  await db.trash.bulkAdd(trash ?? [{ kind: 'session', name: 'borrada', deletedAt: '2026-11-01', data: sesion('h9', 'zancada mía') }]);
  localStorage.setItem(META, JSON.stringify(meta ?? {
    'Zancada Mía': { ...manual('muscleGroup', 'legs'), equipment: 'dumbbell', favorite: true, tracked1RM: true, notes: 'nota inventada', updatedAt: 1 },
    'Curl Mío': { equipment: 'cable', updatedAt: 2 },
  }));
};
const TABLAS = ['history', 'routines', 'customExercises', 'trash', 'blocks', 'settings'];
const foto = async () => ({
  ...Object.fromEntries(await Promise.all(TABLAS.map(async (t) => [t, await db[t].toArray()]))),
  meta: JSON.parse(localStorage.getItem(META)), ready: localStorage.getItem(READY_KEY),
});
const meta = () => JSON.parse(localStorage.getItem(META));
const nombres = (filas, campo = (f) => f) => filas.map((f) => campo(f).exercises.map((e) => e.name));
const respaldos = () => db.backups.toArray();

beforeEach(async () => {
  localStorage.clear(); cancelPendingSessionPersist();
  useSessionStore.setState({ session: null });
  await Promise.all(db.tables.map((t) => t.clear()));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('cambiar el nombre', () => {
  it('todas las escrituras del ejercicio cambian; lo demás queda idéntico y los números de la vista previa calzan', async () => {
    await sembrar();
    const antes = await foto();
    const previa = await previewRenameExercise('Zancada Mía', 'Desplante');
    expect(previa).toMatchObject({ willMerge: false, caseOnly: false, newName: 'Desplante', sessionsAffected: 2, routinesAffected: 2 });
    expect(await foto()).toEqual(antes); expect(await respaldos()).toEqual([]);
    const r = await renameExercise('Zancada Mía', 'Desplante');
    expect(r).toMatchObject({ ok: true, sessionsChanged: 2, routinesChanged: 2 });
    const despues = await foto();
    const cambiar = (filas) => JSON.parse(JSON.stringify(filas).replace(/"name":"(zancada\s+m[ií]a)"/gi, '"name":"Desplante"'));
    for (const t of ['history', 'routines', 'trash']) expect(despues[t]).toEqual(cambiar(antes[t]));
    expect(despues.customExercises.map((c) => c.name).sort()).toEqual(['Curl Mío', 'Desplante']);
    const { updatedAt, ...movido } = despues.meta.Desplante;
    const { updatedAt: antesAt, ...original } = antes.meta['Zancada Mía'];
    expect(movido).toEqual(original);
    expect(despues.meta['Curl Mío']).toEqual(antes.meta['Curl Mío']); expect(despues.meta['Zancada Mía']).toBeUndefined();
  });

  it('solo tildes o mayúsculas: no es una unión', async () => {
    await sembrar();
    expect(await previewRenameExercise('Zancada Mía', 'ZANCADA mia')).toMatchObject({ willMerge: false, caseOnly: true, newName: 'ZANCADA mia', sessionsAffected: 2, routinesAffected: 2, mergedMetaPreview: null });
    expect((await renameExercise('Zancada Mía', 'ZANCADA mia')).ok).toBe(true);
    expect(nombres(await db.history.toArray())).toEqual([['ZANCADA mia', 'Curl Mío'], ['ZANCADA mia'], ['Otro Ejercicio']]);
    expect((await db.customExercises.toArray()).map((c) => c.name).sort()).toEqual(['Curl Mío', 'ZANCADA mia']);
    expect(meta()['ZANCADA mia']).toMatchObject({ favorite: true, tracked1RM: true, notes: 'nota inventada' });
  });

  it('lo editado viaja con el cambio: la vista previa lo muestra sin escribirlo, y el respaldo guarda lo de antes', async () => {
    await sembrar();
    const antes = await foto();
    const changes = [{ name: 'Zancada Mía', data: manual('equipment', 'smith') }, { name: 'Curl Mío', data: manual('muscleGroup', 'core') }];
    const previa = await previewRenameExercise('Zancada Mía', 'Curl Mío', { changes });
    expect(previa.mergedMetaPreview).toMatchObject({ equipment: 'smith', favorite: true });
    expect(await foto()).toEqual(antes);
    await renameExercise('Zancada Mía', 'Curl Mío', { changes });
    expect(meta()['Curl Mío']).toMatchObject({ equipment: 'smith', muscleGroup: 'core' });
    const [respaldo] = await respaldos();
    expect(respaldo.data.exerciseMetadata).toEqual(antes.meta); expect(respaldo.data.history).toEqual(antes.history);
  });
});

describe('unir conserva el destino', () => {
  const DESTINO = { ...manual('equipment', 'barbell'), defaultTag: 'main_lift', tracked1RM: false, notes: 'del destino', updatedAt: 9 };
  it.each([
    ['uno propio', 'Curl Mío', 'Curl Mío', ['Curl Mío']],
    ['uno propio escrito distinto', 'curl  mio', 'Curl Mío', ['Curl Mío']],
    ['uno del catálogo', 'sentadilla', 'Sentadilla', ['Curl Mío']],
    ['uno de la tabla de familias', 'sissy squat', 'Sissy Squat', ['Curl Mío']],
    ['uno que solo está en el historial', 'otro ejercicio', 'Otro Ejercicio', ['Curl Mío', 'Otro Ejercicio']],
  ])('%s: su escritura, sus ajustes, favorito y estrella', async (_, escrito, destino, propios) => {
    await sembrar({ meta: {
      'Zancada Mía': { ...manual('muscleGroup', 'legs'), equipment: 'dumbbell', favorite: true, tracked1RM: true, notes: 'del origen', measurement: 'reps', updatedAt: 1 },
      [destino]: DESTINO,
    } });
    const previa = await previewRenameExercise('Zancada Mía', escrito);
    expect(previa).toMatchObject({ willMerge: true, newName: destino, sessionsAffected: 2, routinesAffected: 2 });
    expect((await renameExercise('Zancada Mía', escrito)).to).toBe(destino);
    const m = meta()[destino];
    expect(m).toMatchObject({ equipment: 'barbell', defaultTag: 'main_lift', notes: 'del destino', muscleGroup: 'legs', measurement: 'reps', favorite: true, tracked1RM: true });
    expect(Object.keys(meta())).toEqual([destino]);
    expect((await db.customExercises.toArray()).map((c) => c.name).sort()).toEqual(propios);
    expect(nombres(await db.history.toArray()).slice(0, 2).map((n) => n[0])).toEqual([destino, destino]);
  });

  it('las series que ya eran del destino no se tocan, ni su escritura', async () => {
    await sembrar({ history: [sesion('h1', 'Zancada Mía'), sesion('h2', 'curl mio'), sesion('h3', 'Curl Mío')], routines: [plantilla('r1', 'curl mio')], trash: [] });
    const antes = await foto();
    expect(await renameExercise('Zancada Mía', 'Curl Mío')).toMatchObject({ sessionsChanged: 1, routinesChanged: 0 });
    const despues = await foto();
    expect(despues.history.slice(1)).toEqual(antes.history.slice(1)); expect(despues.routines).toEqual(antes.routines);
  });
});

describe('nada queda a medias', () => {
  const intentar = () => renameExercise('Zancada Mía', 'Desplante', { changes: [{ name: 'Curl Mío', data: { equipment: 'band' } }] });
  const preparar = async () => { await sembrar(); await lista(); return foto(); };

  it('respaldo que falla: no se escribe nada', async () => {
    const antes = await preparar();
    vi.spyOn(db.backups, 'add').mockRejectedValue(new Error('lleno'));
    expect(await intentar()).toMatchObject({ ok: false, reason: 'backup-failed' });
    expect(await foto()).toEqual(antes);
  });

  it.each([['desde antes', 0], ['que empieza mientras se respalda', 1]])('sesión activa con el ejercicio %s: no se escribe nada', async (_, tarde) => {
    const antes = await preparar();
    const activar = () => useSessionStore.setState({ session: { exercises: [{ name: 'zancada mia' }] } });
    if (!tarde) activar();
    else { const add = db.backups.add.bind(db.backups); vi.spyOn(db.backups, 'add').mockImplementation((e) => { activar(); return add(e); }); }
    expect(await intentar()).toMatchObject({ ok: false, reason: 'active-session-conflict' });
    expect(await foto()).toEqual(antes);
    expect(await respaldos()).toHaveLength(tarde);
  });

  let soltar = () => {};
  afterEach(() => soltar());
  const romperEscritura = (clave, como) => {
    const real = localStorage.setItem;
    let veces = 0;
    localStorage.setItem = (k, v) => { if (k === clave) como(real.bind(localStorage), k, v, ++veces); else real.call(localStorage, k, v); };
    soltar = () => { localStorage.setItem = real; };
  };

  it.each([
    ['los ajustes no quedan', META, () => {}],
    ['los ajustes quedan cortados', META, (real, k, v, n) => real(k, n === 1 ? v.slice(0, 20) : v)],
    ['la rutina lista no queda', READY_KEY, () => {}],
  ])('%s: vuelve lo anterior y la base no se toca', async (_, clave, como) => {
    const antes = await preparar();
    const tx = vi.spyOn(db, 'transaction');
    romperEscritura(clave, como);
    expect(await intentar()).toMatchObject({ ok: false, reason: 'write-failed' });
    soltar();
    expect(await foto()).toEqual(antes); expect(tx).not.toHaveBeenCalled();
  });

  it('la base falla a la mitad: todo vuelve a como estaba', async () => {
    const antes = await preparar();
    vi.spyOn(db.routines, 'bulkPut').mockRejectedValue(new Error('falla'));
    expect(await intentar()).toMatchObject({ ok: false, reason: 'write-failed' });
    vi.restoreAllMocks();
    expect(await foto()).toEqual(antes);
  });

  it('si tampoco se pueden devolver los ajustes, el mensaje apunta al respaldo', async () => {
    await preparar();
    vi.spyOn(db.routines, 'bulkPut').mockRejectedValue(new Error('falla'));
    romperEscritura(META, (real, k, v, n) => { if (n === 1) real(k, v); else throw new Error('lleno'); });
    expect(await intentar()).toMatchObject({ ok: false, reason: 'revert-failed' });
    expect(renameErrorText('revert-failed')).toContain('«Antes de renombrar un ejercicio»');
  });

  it('una sesión guardada mientras tanto también cambia de nombre y no se pierde', async () => {
    await sembrar();
    const add = db.backups.add.bind(db.backups);
    vi.spyOn(db.backups, 'add').mockImplementation(async (e) => { await db.history.add(sesion('h4', 'Zancada Mía')); return add(e); });
    expect(await renameExercise('Zancada Mía', 'Desplante')).toMatchObject({ ok: true, sessionsChanged: 3 });
    expect(nombres(await db.history.toArray()).at(-1)).toEqual(['Desplante']);
    expect(await db.history.count()).toBe(4);
  });

  it('ajustes ilegibles: no se escribe encima', async () => {
    await sembrar(); localStorage.setItem(META, '{roto');
    expect(await renameExercise('Zancada Mía', 'Desplante')).toMatchObject({ ok: false, reason: 'write-failed' });
    expect(localStorage.getItem(META)).toBe('{roto'); expect((await db.history.toArray())[0].exercises[0].name).toBe('Zancada Mía');
  });
});

it('restaurar el respaldo del cambio de nombre deja todo como antes, también los ajustes', async () => {
  await sembrar();
  await db.blocks.add({ id: 'b1', name: 'Bloque', status: 'active' }); await db.settings.put({ key: 'barWeight', value: 20 });
  const antes = await foto();
  await renameExercise('Zancada Mía', 'Curl Mío', { changes: [{ name: 'Zancada Mía', data: { equipment: 'smith' } }] });
  expect(await foto()).not.toEqual(antes);
  await restoreFromBackup((await respaldos())[0]);
  expect(await foto()).toEqual(antes);
});

// ── La rutina lista ─────────────────────────────────────────────────────────
const fila = ['top', '100', '5', '8', '180s'];
const bloque = (name) => exBlock({ name, bullets: ['equipo: dumbbell', 'descanso: 90s'], rows: [fila] });
const TEXTO = (...ejercicios) => routineMd({ header: 'nombre: LEGS\nfecha: 2026-11-30', exercises: ejercicios.map(bloque) });
// Igual que «Dejar lista para después».
const lista = async (ejercicios = ['Zancada Mía'], overrides = {}, texto = TEXTO(...ejercicios)) => {
  const r = await readRoutine(texto);
  writeReady({ id: 'lista', text: texto, name: r.parsed.name, count: r.parsed.exercises.length, routineId: r.parsed.id,
    decisions: { saveMode: 'new', overrides, measurement: {}, equipment: {} }, seen: shownState(r, { overrides, routineId: r.parsed.id }) });
};

describe('rutina lista', () => {
  const tocar = async () => {
    const hook = renderHook(() => useCoachImport({ notify: () => {} }));
    await act(async () => { await hook.result.current.startReady(); });
    return hook;
  };
  const enSesion = () => useSessionStore.getState().session?.exercises.map((e) => e.name);

  it.each([
    ['con el nombre tal cual', 'Zancada Mía', {}, 'Desplante', 'Desplante'],
    ['escrito distinto por el Coach', 'zancada mia', {}, 'Desplante', 'Desplante'],
    ['un nombre del Coach que el atleta asignó a ese', 'Estocada Coach', { 'Estocada Coach': 'Zancada Mía' }, 'Desplante', 'Desplante'],
    ['que el atleta dejó como nuevo', 'Zancada Mía', { 'Zancada Mía': 'Zancada Mía' }, 'Desplante', 'Desplante'],
    ['unido a uno del catálogo', 'Zancada Mía', {}, 'sentadilla', 'Sentadilla'],
    ['solo mayúsculas', 'Zancada Mía', {}, 'ZANCADA MÍA', 'ZANCADA MÍA'],
  ])('%s: inicia con el nombre nuevo, sin preguntar y sin reescribir el texto', async (_, delCoach, overrides, escrito, final) => {
    await sembrar();
    await lista([delCoach], overrides);
    const texto = readReady().text;
    expect((await renameExercise('Zancada Mía', escrito)).ok).toBe(true);
    expect(readReady().text).toBe(texto);
    const hook = await tocar();
    await waitFor(() => expect(enSesion()).toEqual([final]));
    expect(hook.result.current.step).toBeNull();
    const propios = (await db.customExercises.toArray()).map((c) => c.name);
    expect(propios).not.toContain('Zancada Mía'); expect(propios).not.toContain('Estocada Coach');
    const [nueva] = (await db.routines.toArray()).filter((r) => r.name === 'LEGS');
    expect(nueva.exercises.map((e) => e.name)).toEqual([final]);
  });

  it('una rutina lista que no usa ese ejercicio queda igual', async () => {
    await sembrar(); await lista(['Curl Mío']);
    const antes = localStorage.getItem(READY_KEY);
    await renameExercise('Zancada Mía', 'Desplante');
    expect(localStorage.getItem(READY_KEY)).toBe(antes);
  });
});

describe('botón de la confirmación (diseño nuevo)', () => {
  const abrir = async (escrito) => {
    await sembrar();
    const propios = (await db.customExercises.toArray()).map((c) => c.name);
    render(h(ConfirmProvider, null, h(FormularioEjercicio, { existingName: 'Zancada Mía', allExerciseNames: nombresDelSelector(propios), customExerciseNames: propios, onSave: () => {}, onClose: () => {} })));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre' }), { target: { value: escrito } });
    fireEvent.click(screen.getByRole('button', { name: 'GUARDAR' }));
    await screen.findByText('CAMBIAR NOMBRE');
  };
  it('solo tildes: CAMBIAR', async () => { await abrir('Zancada Mia'); expect(screen.getByRole('button', { name: 'CAMBIAR' })).toBeTruthy(); expect(screen.queryByText(/Se une/)).toBeNull(); });
  it('uno del catálogo: UNIR, con su escritura', async () => { await abrir('sentadilla'); expect(screen.getByRole('button', { name: 'UNIR' })).toBeTruthy(); expect(screen.getByText('Sentadilla')).toBeTruthy(); });
});
