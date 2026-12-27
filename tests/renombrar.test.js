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
import { getExerciseMeta, getMeasurement, isUnilateral, resolveFamily, resolveMuscleGroup } from '../src/constants/exerciseMetadata.js';
import { resolveHistoryEquipment } from '../src/utils/exerciseVariant.js';
import { resumenDeMarcas } from '../src/utils/marcas.js';
import { computeAll1RMs, computeExercise1RM } from '../src/utils/strengthMath.js';
import { ejercicios, curva, filas, numeroDelCoach } from '../src/utils/progresoData.js';
import { generateBlockReport } from '../src/utils/blockReport.js';
import { generateCoachContext } from '../src/utils/routineImport/contextGenerator.js';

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
// La estrella de Progreso, para que el destino entre en las marcas.
const setTracked = (name) => localStorage.setItem(META, JSON.stringify({ ...meta(), [name]: { ...meta()[name], tracked1RM: true } }));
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

  it('lo editado viaja con el cambio: nada se escribe antes, y el respaldo guarda lo de antes', async () => {
    await sembrar();
    const antes = await foto();
    const changes = [{ name: 'Zancada Mía', data: manual('equipment', 'smith') }, { name: 'Curl Mío', data: manual('muscleGroup', 'core') }];
    await previewRenameExercise('Zancada Mía', 'Desplante', { changes });
    expect(await foto()).toEqual(antes);
    await renameExercise('Zancada Mía', 'Desplante', { changes });
    expect(meta().Desplante).toMatchObject({ equipment: 'smith' }); expect(meta()['Curl Mío']).toMatchObject({ muscleGroup: 'core' });
    const [respaldo] = await respaldos();
    expect(respaldo.data.exerciseMetadata).toEqual(antes.meta); expect(respaldo.data.history).toEqual(antes.history);
  });

  it('al unir no se aplica lo editado, ni al destino ni a otros', async () => {
    await sembrar();
    const changes = [{ name: 'Zancada Mía', data: manual('equipment', 'smith') }, { name: 'Otro Ejercicio', data: manual('muscleGroup', 'core') }];
    const previa = await previewRenameExercise('Zancada Mía', 'Curl Mío', { changes });
    expect(previa.mergedMetaPreview).toMatchObject({ equipment: 'cable', favorite: true, tracked1RM: true, notes: 'nota inventada' });
    expect(previa.mergedMetaPreview.muscleGroup).toBeUndefined();
    await renameExercise('Zancada Mía', 'Curl Mío', { changes });
    const { updatedAt, ...m } = meta()['Curl Mío'];
    expect(m).toEqual({ equipment: 'cable', favorite: true, tracked1RM: true, notes: 'nota inventada' });
    expect(Object.keys(meta())).toEqual(['Curl Mío']);
  });
});

describe('unir conserva el destino', () => {
  const DESTINO = { ...manual('equipment', 'barbell'), defaultTag: 'main_lift', tracked1RM: false, favorite: false, notes: 'del destino', updatedAt: 9 };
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
    expect(m).toMatchObject({ equipment: 'barbell', defaultTag: 'main_lift', notes: 'del destino', favorite: true, tracked1RM: true });
    expect(m.muscleGroup).toBeUndefined(); expect(m.measurement).toBeUndefined();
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

describe('familias llamadas como el ejercicio', () => {
  const sembrarFamilia = (extra = {}) => sembrar({ propios: ['Zancada Mía', 'Zancada Atrás', 'Curl Mío'], meta: {
    'Zancada Mía': { family: 'Zancada Mía', equipment: 'dumbbell', updatedAt: 1 },
    'Zancada Atrás': { family: 'zancada mia', equipment: 'barbell', updatedAt: 2 },
    'Zancada Lateral': { family: 'Zancada Mía', updatedAt: 3 },
    'Otro Ejercicio': { family: 'Otra', updatedAt: 4 },
    ...extra,
  } });
  const familias = () => Object.fromEntries(Object.entries(meta()).map(([k, m]) => [k, m.family]));

  it('renombrar: sus variantes siguen al nombre nuevo, en la misma escritura', async () => {
    await sembrarFamilia();
    const antes = await foto();
    await renameExercise('Zancada Mía', 'Desplante');
    expect(familias()).toEqual({ Desplante: 'Desplante', 'Zancada Atrás': 'Desplante', 'Zancada Lateral': 'Desplante', 'Otro Ejercicio': 'Otra' });
    expect(meta()['Zancada Atrás']).toEqual({ ...antes.meta['Zancada Atrás'], family: 'Desplante' });
  });

  it.each([
    ['con familia propia', { 'Curl Mío': { family: 'Brazos Míos' } }, 'Curl Mío', 'Brazos Míos'],
    ['sin familia', {}, 'Curl Mío', 'Curl Mío'],
    ['de la tabla', {}, 'sentadilla', 'Sentadilla'],
    ['que estaba en la del origen', { 'Curl Mío': { family: 'Zancada Mía' } }, 'Curl Mío', 'Curl Mío'],
  ])('unir a uno %s: pasan a la del destino', async (_, extra, escrito, familia) => {
    await sembrarFamilia(extra);
    await renameExercise('Zancada Mía', escrito);
    expect(meta()['Zancada Atrás'].family).toBe(familia); expect(meta()['Zancada Lateral'].family).toBe(familia);
    expect(meta()['Otro Ejercicio'].family).toBe('Otra');
  });

  it('si falla la base, las familias vuelven', async () => {
    await sembrarFamilia();
    const antes = await foto();
    vi.spyOn(db.routines, 'bulkPut').mockRejectedValue(new Error('falla'));
    await renameExercise('Zancada Mía', 'Desplante');
    vi.restoreAllMocks();
    expect(await foto()).toEqual(antes);
  });

  it('un ejercicio propio llamado como una familia de la tabla no se la lleva', async () => {
    await sembrar({ propios: ['Remo'], meta: { 'Remo Inventado': { family: 'Remo', updatedAt: 1 } } });
    await renameExercise('Remo', 'Tirón Mío');
    expect(meta()['Remo Inventado'].family).toBe('Remo');
  });
});

describe('unir desde el formulario', () => {
  // Como el caso real: «Remo Mío» (polea, espalda) unido a otro sin tocar nada más.
  const origen = { ...manual('equipment', 'cable'), ...manual('muscleGroup', 'back'), favorite: true, tracked1RM: true, updatedAt: 1 };
  const automatica = { equipment: 'barbell', muscleGroup: 'legs', updatedAt: 2 };
  const aMano = { ...manual('equipment', 'barbell'), ...manual('muscleGroup', 'legs'), updatedAt: 2 };

  const unir = async (escrito, destino, previa) => {
    await sembrar({
      propios: ['Remo Mío', 'Curl Mío'],
      history: [{ historyId: 'h1', completedAt: '2026-11-01T12:00:00Z', exercises: [{ id: 'o', name: 'Remo Mío', equipment: 'cable', sets: [set] }] }, { historyId: 'h2', completedAt: '2026-11-02T12:00:00Z', exercises: [{ id: 'd', name: previa, equipment: 'barbell', sets: [{ ...set, weight: 100, reps: 3 }] }] }],
      routines: [], trash: [], meta: { 'Remo Mío': origen, ...(destino ? { [previa]: destino } : {}) },
    });
    const propios = (await db.customExercises.toArray()).map((c) => c.name);
    render(h(ConfirmProvider, null, h(FormularioEjercicio, { existingName: 'Remo Mío', allExerciseNames: nombresDelSelector(propios), customExerciseNames: propios, onSave: () => {}, onClose: () => {} })));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre' }), { target: { value: escrito } });
    fireEvent.click(screen.getByRole('button', { name: 'GUARDAR' }));
    await screen.findByText('CAMBIAR NOMBRE');
    expect(screen.getByText(`Quedan los ajustes de «${previa}»: lo que editaste no se aplica.`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'UNIR' }));
    await waitFor(async () => expect(await db.customExercises.where('name').equals('Remo Mío').count()).toBe(0));
  };
  // Lo que ya era del destino, leído por las mismas funciones que usa la app. El rótulo («· barra») no cuenta: aparece al
  // haber dos implementos.
  const lectura = async (nombre) => {
    const todas = await db.history.toArray();
    const suyas = todas.filter((s) => s.historyId === 'h2').map((s) => s.exercises);
    const resumen = resumenDeMarcas(todas);
    const rm = computeAll1RMs(todas, { weeksBack: null }).filter((r) => r.name === nombre && r.equipment === 'barbell');
    return JSON.stringify({
      implemento: resolveHistoryEquipment(suyas[0][0]), suyas,
      meta: { equipo: getExerciseMeta(nombre).equipment, musculo: getExerciseMeta(nombre).muscleGroup, grupo: resolveMuscleGroup(nombre).group, familia: resolveFamily(nombre), medicion: getMeasurement(nombre), lado: isUnilateral(nombre, 'barbell') },
      rm: rm.map((r) => [r.current1RM, r.sampleSize]), total: resumen.total,
      marcas: resumen.marcas.filter((m) => m.name === nombre && m.equipment === 'barbell').map(({ grupo, ...m }) => m),
    }, (k, v) => (k === 'label' || k === 'varios' ? undefined : v));
  };

  it.each([
    ['del catálogo sin metadata', 'sentadilla', null, 'Sentadilla'],
    ['del catálogo con metadata automática', 'Sentadilla', automatica, 'Sentadilla'],
    ['del catálogo puesta a mano', 'Sentadilla', aMano, 'Sentadilla'],
    ['de la tabla', 'sissy squat', null, 'Sissy Squat'],
    ['propio sin metadata', 'curl mio', null, 'Curl Mío'],
    ['propio puesto a mano', 'Curl Mío', aMano, 'Curl Mío'],
  ])('destino %s: queda como estaba, más favorito y estrella', async (_, escrito, destino, nombre) => {
    let antes; let metaAntes;
    const add = db.backups.add.bind(db.backups);
    vi.spyOn(db.backups, 'add').mockImplementation(async (e) => { antes = await lectura(nombre); metaAntes = getExerciseMeta(nombre); return add(e); });
    await unir(escrito, destino, nombre);
    expect(JSON.parse(await lectura(nombre))).toEqual(JSON.parse(antes));
    const { updatedAt, favorite, tracked1RM, ...despues } = getExerciseMeta(nombre);
    const { updatedAt: u, ...previo } = metaAntes;
    expect(despues).toEqual(previo);
    expect([favorite, tracked1RM]).toEqual([true, true]);
  });
});

describe('unir sin cambiar cómo se lee lo del destino', () => {
  const dia = (n) => new Date(Date.now() - n * 86400000).toISOString();
  const serie = (weight, reps = 5) => ({ id: `s${weight}`, type: 'top', weight, reps, rpe: 8, completed: true });
  const entrada = (name, weight, equipment) => ({ id: `${name}${weight}`, name, tag: 'main_lift', ...(equipment ? { equipment } : {}), sets: [serie(weight)] });
  const dia1 = (id, n, ...exercises) => ({ historyId: id, name: 'PULL', completedAt: dia(n), blockIds: ['b'], exercises });
  const BLOQUE = { id: 'b', name: 'Bloque', status: 'active', startedAt: dia(30), appliesTo: ['main_lift'] };
  // Destino: 60 kg anotados (con `anotado`) y 80 kg sin implemento. Origen: polea, con y sin implemento en la serie.
  const sembrarUnion = async (destino, { anotado = 'barbell', metaDestino, metaOrigen = { equipment: 'cable', updatedAt: 1 } } = {}) => {
    await sembrar({
      propios: ['Remo Mío', 'Jalón Inventado', 'Plancha Mía'],
      history: [
        dia1('h1', 6, entrada(destino, 60, anotado)), dia1('h2', 5, entrada(destino, 80)),
        dia1('h3', 9, entrada('Remo Mío', 30, 'cable')), dia1('h4', 8, entrada('remo mio', 35)),
      ],
      routines: [{ routineId: 'r', name: 'R', archived: false, exercises: [entrada(destino, 1), entrada(destino, 2, 'smith'), entrada('Remo Mío', 3)] }],
      trash: [{ kind: 'session', name: 'x', deletedAt: dia(1), data: dia1('h9', 9, entrada(destino, 90), entrada('Remo Mío', 40), entrada(destino, 91, 'machine')) }],
      meta: { 'Remo Mío': metaOrigen, ...(metaDestino ? { [destino]: metaDestino } : {}) },
    });
    await db.blocks.add(BLOQUE);
  };
  const implementos = (filas_) => filas_.map((f) => f.exercises.map((e) => e.equipment ?? null));

  // Todo lo que la app lee del implemento «barra» del destino. Antes hay un solo implemento; después conviven dos, así que se
  // toma la variante de barra y se quita el rótulo. De las marcas salen las sesiones enteras (traen el nombre viejo).
  const lectura = async (nombre) => {
    const history = await db.history.toArray();
    const resumen = resumenDeMarcas(history);
    const todas = ejercicios(history).filter((e) => e.name === nombre);
    const suya = todas.find((e) => e.equipment === 'barbell') ?? todas.find((e) => e.equipment === null);
    const delTexto = (texto) => texto.split('\n').filter((l) => l.includes(nombre) && !l.includes('polea'));
    const igual = JSON.parse(JSON.stringify({
      total: resumen.total,
      marcas: resumen.marcas.filter((m) => m.name === nombre && m.equipment === 'barbell'),
      rm: computeExercise1RM(nombre, history, { equipment: 'barbell', weeksBack: null }).current1RM,
      // Reporte de bloque: el apartado completo de este ejercicio que no es de polea (v1.8.10: el implemento va en su línea).
      reporte: generateBlockReport(BLOQUE, history, [BLOQUE]).split('\n\n').filter((b) => b.startsWith(`## ${nombre}\n`) && !b.includes('Implemento: polea')),
      contexto: delTexto(await generateCoachContext()),
    }, (k, v) => (['label', 'varios', 'equipment', 'grupo', 'sesion', 'ultimaSesion', 'estimado'].includes(k) ? undefined : v)));
    const enPortada = resumen.total.levantamientos.find((l) => l.name === nombre)?.estimado; // sale de la cuenta de Progreso
    return { igual, progreso: { pesos: curva(history, suya).map((p) => p.topWeight), coach: numeroDelCoach(history, suya), enPortada } };
  };

  it.each([
    ['uno propio (60 con barra, 80 sin implemento, llega polea)', 'Jalón Inventado'],
    ['sentadilla', 'Sentadilla'], ['press banca', 'Press Banca'], ['peso muerto', 'Peso Muerto'],
  ])('%s: se anota barra y se lee igual', async (_, destino) => {
    await sembrarUnion(destino);
    setTracked(destino);
    const antes = await lectura(destino);
    expect(antes.igual.marcas.length).toBeGreaterThan(0); expect(antes.igual.reporte.length).toBeGreaterThan(0); expect(antes.igual.contexto.length).toBeGreaterThan(0);
    const foto0 = await foto();
    const previa = await previewRenameExercise('Remo Mío', destino);
    expect(previa.annotation).toEqual({ sessions: 1, name: destino, implement: 'Barra' });
    expect(previa.sessionsAffected).toBe(2);
    expect(await foto()).toEqual(foto0);
    expect(await renameExercise('Remo Mío', destino)).toMatchObject({ ok: true, sessionsChanged: 2, sessionsAnnotated: previa.annotation.sessions });
    const despues = await lectura(destino);
    // v1.8.10: antes, la serie sin anotar se declara «sin definir» en «Última sesión»; al quedar anotada dice «barra».
    const anotada = (l) => l.replace('[sin definir]', '[barra]');
    expect(despues.igual).toEqual({ ...antes.igual, contexto: antes.igual.contexto.map(anotada) });
    // La única diferencia: Progreso no contaba la serie sin implemento en su curva, y al quedar anotada sí.
    const levantamiento = destino !== 'Jalón Inventado';
    expect(antes.progreso).toEqual({ pesos: [60], coach: null, enPortada: levantamiento ? null : undefined });
    if (levantamiento) expect(despues.progreso.enPortada).toBe(despues.progreso.coach);
    expect(despues.progreso.pesos).toEqual([60, 80]); expect(despues.progreso.coach).toBeGreaterThan(0);
    expect(implementos(await db.history.orderBy('historyId').toArray())).toEqual([['barbell'], ['barbell'], ['cable'], ['cable']]);
    expect(implementos(await db.routines.toArray())).toEqual([['barbell', 'smith', 'cable']]);
    expect(implementos((await db.trash.toArray()).map((t) => t.data))).toEqual([['barbell', 'cable', 'machine']]);
    await restoreFromBackup((await respaldos())[0]);
    expect(await foto()).toEqual(foto0);
  });

  it('sentadilla que nunca tuvo implemento anotado: barra', async () => {
    await sembrarUnion('Sentadilla', { anotado: null });
    expect((await previewRenameExercise('Remo Mío', 'Sentadilla')).annotation).toMatchObject({ sessions: 2, implement: 'Barra' });
  });

  it.each([
    ['ninguno anotado', 'Jalón Inventado', { anotado: null }, [null, null]],
    ['sentadilla anotada solo con smith (barra y smith: dos)', 'Sentadilla', { anotado: 'smith' }, ['smith', null]],
    ['implemento en la ficha del destino', 'Jalón Inventado', { metaDestino: { equipment: 'barbell', updatedAt: 2 } }, ['barbell', null]],
    ['el origen trae el mismo', 'Jalón Inventado', { anotado: 'cable' }, ['cable', null]],
    ['destino de tiempo', 'Plancha Mía', { metaDestino: { measurement: 'time', updatedAt: 2 } }, ['barbell', null]],
  ])('%s: al destino no se le escribe nada', async (_, destino, opciones, suyas) => {
    await sembrarUnion(destino, opciones);
    const rutina = implementos(await db.routines.toArray())[0].slice(0, 2);
    expect((await previewRenameExercise('Remo Mío', destino)).annotation).toBeNull();
    expect((await renameExercise('Remo Mío', destino)).sessionsAnnotated).toBe(0);
    expect(implementos(await db.history.orderBy('historyId').toArray()).slice(0, 2).map((e) => e[0])).toEqual(suyas);
    expect(implementos(await db.routines.toArray())[0].slice(0, 2)).toEqual(rutina);
    // las movidas sin implemento: el del origen, salvo en un destino de tiempo
    expect(implementos(await db.history.orderBy('historyId').toArray())[3]).toEqual([destino === 'Plancha Mía' ? null : 'cable']);
  });

  it('el origen sin ficha usa el único que tiene anotado; con dos, ninguno', async () => {
    await sembrarUnion('Jalón Inventado', { metaOrigen: { updatedAt: 1 } });
    await renameExercise('Remo Mío', 'Jalón Inventado');
    expect(implementos(await db.history.orderBy('historyId').toArray())[3]).toEqual(['cable']);
  });

  it('solo cambiar el nombre no anota implementos', async () => {
    await sembrarUnion('Jalón Inventado');
    expect((await previewRenameExercise('Remo Mío', 'Desplante')).annotation).toBeNull();
    await renameExercise('Remo Mío', 'Desplante');
    expect(implementos(await db.history.orderBy('historyId').toArray())).toEqual([['barbell'], [null], ['cable'], [null]]);
    expect(implementos(await db.routines.toArray())).toEqual([[null, 'smith', null]]);
  });

  it('si la base falla, tampoco queda el implemento', async () => {
    await sembrarUnion('Jalón Inventado');
    const antes = await foto();
    vi.spyOn(db.routines, 'bulkPut').mockRejectedValue(new Error('falla'));
    expect((await renameExercise('Remo Mío', 'Jalón Inventado')).ok).toBe(false);
    vi.restoreAllMocks();
    expect(await foto()).toEqual(antes);
  });

  it('la confirmación lo dice', async () => {
    await sembrarUnion('Sentadilla', { metaOrigen: { ...manual('muscleGroup', 'back'), equipment: 'cable', updatedAt: 1 } });
    const propios = (await db.customExercises.toArray()).map((c) => c.name);
    render(h(ConfirmProvider, null, h(FormularioEjercicio, { existingName: 'Remo Mío', allExerciseNames: nombresDelSelector(propios), customExerciseNames: propios, onSave: () => {}, onClose: () => {} })));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre' }), { target: { value: 'sentadilla' } });
    fireEvent.click(screen.getByRole('button', { name: 'GUARDAR' }));
    expect(await screen.findByText('En 1 sesión de «Sentadilla» se anota Barra, como ya se leía.')).toBeTruthy();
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
