// @vitest-environment jsdom
// Zona 6, H4: el borrador, la comparación antes/después, el guardado con respaldo y el «Deshacer». Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { db } from '../src/db/database.js';
import * as E from '../src/utils/sessionEdit.js';
import { guardarEdicion, deshacerEdicion, subirRespaldoADrive, MOTIVO_RESPALDO } from '../src/services/sessionEditSave.js';
import { createAutoBackup, autoBackupGroup } from '../src/services/backupService.js';
import * as drive from '../src/services/googleDriveService.js';
import { logger } from '../src/services/logger.js';
import { bestSet } from '../src/utils/bestSet.js';
import { computeExercise1RM, getTopHistoricalSet } from '../src/utils/strengthMath.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { lineaDeSerie } from '../src/utils/sessionView.js';
import { generateCoachContext } from '../src/utils/routineImport/contextGenerator.js';
import { generateBlockReport } from '../src/utils/blockReport.js';

vi.mock('../src/services/googleDriveService.js', async (orig) => ({ ...(await orig()), isSignedIn: vi.fn(async () => false), performDriveBackup: vi.fn(async () => {}) }));

const serie = (id, weight, reps, extra = {}) => ({ id, type: 'normal', weight, reps, rpe: '8', completed: true, ...extra });
const FILA = () => ({
  historyId: 'h-1', name: 'TORSO PRUEBA', completedAt: '2026-12-22T21:40:00.000Z', durationSec: 4380, updatedAt: '2026-12-22T21:41:00.000Z',
  finishedAt: 123456, blockIds: ['b-x'], sessionNumber: 7, campoFuturo: { a: [1, 2] },
  exercises: [
    { id: 'ex-1', name: 'Press banca', equipment: 'barbell', tag: 'T1', notes: 'plan', coachPlan: [{ w: '100' }], algoNuevo: true,
      sets: [serie('s-1', '80', '5', { planned: { reps: '5' }, rara: 'x' }), serie('s-2', '80', '5'), serie('s-3', '82.5', '4')] },
    { id: 'ex-2', name: 'Bicicleta', sets: [{ id: 's-4', seconds: '1200', companionValue: '142', completed: true }] },
  ],
});
// Importada de Strong: sin id de serie ni `completed`, con números.
const IMPORTADA = () => ({
  historyId: 'h-2', name: 'Strong', completedAt: '2024-01-02T12:00:00.000Z', source: 'strong',
  exercises: [{ name: 'Sentadilla', sets: [{ weight: 100, reps: 5 }, { weight: 100, reps: 5 }, { weight: 105, reps: 3, rpe: 9 }] }],
});

const poner = async (fila) => { const _id = await db.history.add(fila); return db.history.get(_id); };
const k = (b, i, j) => [b.ejercicios[i].k, b.ejercicios[i].series[j]?.k];
const rutas = (base, b) => E.comparar(base, E.construirFila(base, b), b).map((c) => c.ruta).sort();

beforeEach(async () => {
  await Promise.all([db.history.clear(), db.backups.clear()]);
  vi.clearAllMocks();
});

describe('cada edición cambia exactamente lo pedido', () => {
  const casos = [
    ['nombre', (b) => E.cambiarNombre(b, 'OTRO'), ['name']],
    ['peso', (b) => E.cambiarSerie(b, ...k(b, 0, 1), 'weight', '85'), ['ejercicios[0].series[1].weight']],
    ['reps', (b) => E.cambiarSerie(b, ...k(b, 0, 0), 'reps', '6'), ['ejercicios[0].series[0].reps']],
    ['vaciar rpe', (b) => E.cambiarSerie(b, ...k(b, 0, 0), 'rpe', ''), ['ejercicios[0].series[0].rpe']],
    ['nota de serie', (b) => E.cambiarSerie(b, ...k(b, 0, 2), 'notes', 'ok'), ['ejercicios[0].series[2].notes']],
    ['tipo', (b) => E.cambiarTipo(b, ...k(b, 0, 0)), ['ejercicios[0].series[0].type']],
    ['tiempo', (b) => E.cambiarSerie(b, ...k(b, 1, 0), 'seconds', '900'), ['ejercicios[1].series[0].seconds']],
    ['quitar la primera serie', (b) => E.quitarSerie(b, ...k(b, 0, 0)), ['ejercicios[0].series[0] (quitada)']],
    ['agregar serie', (b) => E.agregarSerie(b, b.ejercicios[0].k).borrador, ['ejercicios[0].series[+3]']],
    ['implemento', (b) => E.cambiarEjercicio(b, b.ejercicios[0].k, 'equipment', 'smith'), ['ejercicios[0].equipment']],
    ['nota de ejercicio', (b) => E.cambiarEjercicio(b, b.ejercicios[1].k, 'exerciseNotes', 'n'), ['ejercicios[1].exerciseNotes']],
    ['quitar el primer ejercicio', (b) => E.quitarEjercicio(b, b.ejercicios[0].k), ['ejercicios[0] (quitado)']],
    ['agregar ejercicio', (b) => E.agregarEjercicio(b, 'Curl', 'dumbbell'), ['ejercicios[+2]']],
  ];
  it.each(casos)('%s', async (_, op, esperado) => {
    const base = await poner(FILA());
    const b = op(E.crearBorrador(base));
    expect(rutas(base, b)).toEqual(esperado);
    expect(E.inesperados(base, E.construirFila(base, b), b)).toEqual([]);
  });

  it('el borrador sin tocar no cambia nada', async () => {
    for (const f of [FILA(), IMPORTADA()]) {
      const base = await poner(f);
      expect(E.construirFila(base, E.crearBorrador(base))).toEqual(base);
      expect(E.hayCambios(base, E.crearBorrador(base))).toBe(false);
    }
  });

  it('volver a escribir lo mismo no es un cambio y no convierte el número en texto', async () => {
    const base = await poner(IMPORTADA());
    let b = E.crearBorrador(base);
    b = E.cambiarSerie(b, ...k(b, 0, 0), 'weight', '100');
    b = E.cambiarSerie(b, ...k(b, 0, 0), 'rpe', '');
    expect(E.hayCambios(base, b)).toBe(false);
    b = E.cambiarSerie(b, ...k(b, 0, 0), 'weight', '102.5');
    expect(E.construirFila(base, b).exercises[0].sets[0]).toEqual({ weight: 102.5, reps: 5 });
  });

  it('series sin id: quitar o agregar no corre las siguientes', async () => {
    const base = await poner(IMPORTADA());
    let b = E.crearBorrador(base);
    b = E.quitarSerie(b, ...k(b, 0, 0));
    b = E.agregarSerie(b, b.ejercicios[0].k).borrador;
    expect(rutas(base, b)).toEqual(['ejercicios[0].series[+2]', 'ejercicios[0].series[0] (quitada)']);
    const fila = E.construirFila(base, b);
    expect(fila.exercises[0].sets[2]).toEqual({ type: 'normal', weight: 105, reps: 3, rpe: 9, completed: true });
    expect(E.inesperados(base, fila, b)).toEqual([]);
  });

  it('ids repetidos (imp-set-…): se emparejan por posición', async () => {
    const f = FILA(); f.exercises[0].sets.forEach((s) => { s.id = 'imp-set-1'; }); f.exercises[1].id = 'ex-1';
    const base = await poner(f);
    let b = E.crearBorrador(base);
    b = E.quitarSerie(b, ...k(b, 0, 1));
    b = E.cambiarSerie(b, ...k(b, 0, 1), 'weight', '90');
    expect(rutas(base, b)).toEqual(['ejercicios[0].series[1] (quitada)', 'ejercicios[0].series[2].weight']);
    b = E.quitarEjercicio(b, b.ejercicios[0].k);
    expect(rutas(base, b)).toEqual(['ejercicios[0] (quitado)']);
  });

  it('cambiar ejercicio descarta el plan del Coach y nada más', async () => {
    const base = await poner(FILA());
    let b = E.crearBorrador(base);
    b = E.reemplazarEjercicio(b, b.ejercicios[0].k, 'Press inclinado');
    const fila = E.construirFila(base, b);
    expect(E.inesperados(base, fila, b)).toEqual([]);
    expect(fila.exercises[0]).toMatchObject({ name: 'Press inclinado', algoNuevo: true, replacedFrom: { name: 'Press banca' } });
    expect(fila.exercises[0].coachPlan).toBeUndefined();
    expect(fila.exercises[0].replacedFrom.plan).toBeUndefined();
    expect(fila.exercises[0].sets[0]).toMatchObject({ weight: '80', reps: '5', rara: 'x' });
    expect(fila.exercises[1]).toEqual(base.exercises[1]);
  });

  it('un cambio que nadie pidió se detecta, con rutas y sin valores', async () => {
    const base = await poner(FILA());
    const b = E.cambiarNombre(E.crearBorrador(base), 'X');
    const fila = E.construirFila(base, b);
    fila.blockIds = []; fila.exercises = structuredClone(fila.exercises); fila.exercises[0].sets[0].weight = '1';
    expect(E.inesperados(base, fila, b)).toEqual(['blockIds', 'ejercicios[0].series[0].weight']);
  });
});

describe('guardar', () => {
  const editar = async (f = FILA()) => {
    const base = await poner(f);
    const b = E.crearBorrador(base);
    return { base, b: E.cambiarSerie(b, ...k(b, 0, 1), 'weight', '85') };
  };

  it('cambia solo eso y updatedAt, y antes deja un respaldo de la fila anterior', async () => {
    const { base, b } = await editar();
    const r = await guardarEdicion(base, b, { now: new Date('2026-12-24T10:00:00Z') });
    expect(r.ok).toBe(true);
    const esperada = structuredClone(base); esperada.exercises[0].sets[1].weight = '85'; esperada.updatedAt = '2026-12-24T10:00:00.000Z';
    expect(await db.history.toArray()).toEqual([esperada]);
    const copias = await db.backups.toArray();
    expect(copias.map((c) => c.trigger)).toEqual([MOTIVO_RESPALDO]);
    expect(copias[0].data.history[0]).toEqual(base);
  });

  it('respaldo que falla: no escribe', async () => {
    const { base, b } = await editar();
    const add = vi.spyOn(db.backups, 'add').mockRejectedValueOnce(new Error('lleno'));
    expect(await guardarEdicion(base, b)).toEqual({ ok: false, reason: 'backup' });
    expect(await db.history.toArray()).toEqual([base]);
    add.mockRestore();
  });

  it('fila borrada: no la recrea ni gasta una copia', async () => {
    const { base, b } = await editar();
    await db.history.delete(base._id);
    expect(await guardarEdicion(base, b)).toEqual({ ok: false, reason: 'gone' });
    expect(await db.history.count()).toBe(0);
    expect(await db.backups.count()).toBe(0);
  });

  it('fila cambiada en otra ventana: no escribe', async () => {
    const { base, b } = await editar();
    await db.history.update(base._id, { name: 'DESDE OTRA VENTANA' });
    expect(await guardarEdicion(base, b)).toEqual({ ok: false, reason: 'changed' });
    expect((await db.history.get(base._id)).exercises).toEqual(base.exercises);
    expect(await db.backups.count()).toBe(0);
  });

  it.each([['changed', (id) => db.history.update(id, { name: 'z' })], ['gone', (id) => db.history.delete(id)]])('si pasa mientras se hace el respaldo (%s), tampoco', async (reason, hacer) => {
    const { base, b } = await editar();
    const real = db.backups.add.bind(db.backups);
    const add = vi.spyOn(db.backups, 'add').mockImplementationOnce(async (x) => { await hacer(base._id); return real(x); });
    expect(await guardarEdicion(base, b)).toEqual({ ok: false, reason });
    expect((await db.history.get(base._id))?.exercises?.[0].sets[1].weight ?? '80').toBe('80');
    add.mockRestore();
  });

  it('cambio inesperado: no escribe y el logger recibe solo rutas', async () => {
    const { base, b } = await editar();
    const warn = vi.spyOn(logger, 'warn');
    const r = await guardarEdicion(base, { ...b, tocados: [] });
    expect(r).toMatchObject({ ok: false, reason: 'unexpected' });
    expect(await db.history.toArray()).toEqual([base]);
    expect(warn).toHaveBeenCalledWith(expect.any(String), { rutas: ['ejercicios[0].series[1].weight'] });
    warn.mockRestore();
  });

  it('sin cambios no hace nada', async () => {
    const base = await poner(FILA());
    expect(await guardarEdicion(base, E.crearBorrador(base))).toEqual({ ok: false, reason: 'sin-cambios' });
    expect(await db.backups.count()).toBe(0);
  });

  it('vaciar deja «», nunca 0, y 1RM, «mejor serie», último top, reportes y contexto lo leen igual que una serie sin dato', async () => {
    const base = await poner(FILA());
    let b = E.crearBorrador(base);
    for (const campo of ['weight', 'rpe']) b = E.cambiarSerie(b, ...k(b, 0, 2), campo, '');
    await guardarEdicion(base, b);
    const nueva = await db.history.get(base._id);
    const ex = nueva.exercises[0];
    expect(ex.sets[2]).toMatchObject({ weight: '', rpe: '', reps: '4' });
    const sin = { ...nueva, exercises: [{ ...ex, sets: ex.sets.slice(0, 2) }, nueva.exercises[1]] };
    expect(bestSet(ex)).toEqual(bestSet(sin.exercises[0]));
    expect(computeExercise1RM('Press banca', [nueva])).toEqual(computeExercise1RM('Press banca', [sin]));
    expect(getTopHistoricalSet('Press banca', [nueva])).toEqual(getTopHistoricalSet('Press banca', [sin]));
    const reporte = generateSessionReport(nueva, { allSessions: [nueva] });
    expect(reporte).not.toMatch(/NaN|undefined|82[.,]5/);
    const bloque = { id: 'b-x', name: 'Bloque de prueba', type: 'fuerza', status: 'active', startedAt: '2026-12-01T00:00:00.000Z', appliesTo: ['T1'] };
    const informe = generateBlockReport(bloque, [nueva], [bloque]);
    expect(informe).toMatch(/press banca/i);
    expect(informe).not.toMatch(/NaN|undefined|82[.,]5/);
    await db.blocks.put(bloque);
    const contexto = await generateCoachContext();
    expect(contexto).toContain('80×5@8, 80×5@8, PC×4'); // KG vacío se lee como PC, igual que el 0 de antes
    expect(contexto).not.toMatch(/NaN|undefined|82[.,]5/);
    await db.blocks.clear();
    expect(lineaDeSerie(ex.sets[2], { equipment: 'barbell' })).toMatchObject({ texto: 'PC × 4', rpe: null });
  });
});

describe('Deshacer', () => {
  const guardado = async () => {
    const base = await poner(FILA());
    return { base, r: await guardarEdicion(base, E.cambiarNombre(E.crearBorrador(base), 'NUEVO')) };
  };
  it('repone la fila anterior completa', async () => {
    const { base, r } = await guardado();
    expect((await deshacerEdicion(r)).ok).toBe(true);
    expect(await db.history.toArray()).toEqual([base]);
  });
  it('si cambió después, no toca nada', async () => {
    const { base, r } = await guardado();
    await db.history.update(base._id, { durationSec: 1 });
    expect(await deshacerEdicion(r)).toEqual({ ok: false, reason: 'changed' });
    expect(await db.history.get(base._id)).toMatchObject({ name: 'NUEVO', durationSec: 1 });
  });
  it('no recrea una sesión borrada', async () => {
    const { base, r } = await guardado();
    await db.history.delete(base._id);
    expect(await deshacerEdicion(r)).toEqual({ ok: false, reason: 'gone' });
    expect(await db.history.count()).toBe(0);
  });
});

describe('respaldos de edición', () => {
  it('son 3 como máximo y no podan a los otros grupos, ni al revés', async () => {
    expect(autoBackupGroup(MOTIVO_RESPALDO)).toBe('edit');
    for (let i = 0; i < 7; i++) { await createAutoBackup('session-completed'); await createAutoBackup('manual'); }
    for (let i = 0; i < 5; i++) await createAutoBackup(MOTIVO_RESPALDO);
    const cuenta = async () => (await db.backups.toArray()).reduce((a, b) => ({ ...a, [autoBackupGroup(b.trigger)]: (a[autoBackupGroup(b.trigger)] || 0) + 1 }), {});
    expect(await cuenta()).toEqual({ session: 7, pre: 7, edit: 3 });
    for (let i = 0; i < 9; i++) { await createAutoBackup('session-completed'); await createAutoBackup('manual'); }
    expect(await cuenta()).toEqual({ session: 7, pre: 7, edit: 3 });
  });

  it('Drive: sin conexión no sube; conectado sube el respaldo previo, y el error vuelve como valor', async () => {
    const base = await poner(FILA());
    const primero = await guardarEdicion(base, E.cambiarNombre(E.crearBorrador(base), 'N'));
    await guardarEdicion(primero.guardada, E.cambiarNombre(E.crearBorrador(primero.guardada), 'M')); // otro guardado antes de subir
    const subir = () => subirRespaldoADrive(primero.respaldoId);
    expect(await subir()).toBeNull();
    expect(drive.performDriveBackup).not.toHaveBeenCalled();
    drive.isSignedIn.mockResolvedValue(true);
    expect(await subir()).toBeNull();
    expect(drive.performDriveBackup.mock.calls[0][0].data.history[0].name).toBe('TORSO PRUEBA');
    drive.performDriveBackup.mockRejectedValueOnce(new Error('red'));
    expect((await subir()).message).toBe('red');
    drive.isSignedIn.mockResolvedValue(false);
  });
});
