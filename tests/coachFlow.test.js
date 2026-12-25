// @vitest-environment jsdom
// Zona 5, F1: `readRoutine` + `applyRoutine` contra el asistente viejo (handleImport + «Iniciar sesión ahora», y handleStartNow),
// con las mismas decisiones: mismas filas, mismos metadatos y misma sesión. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { db } from '../src/db/database.js';
import RoutineImportWizard from '../src/components/import/RoutineImportWizard.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { readRoutine, applyRoutine, measurementNotices } from '../src/utils/routineImport/flow.js';
import { useSessionStore, cancelPendingSessionPersist } from '../src/stores/sessionStore.js';
import { saveExerciseMeta, getMeasurement } from '../src/constants/exerciseMetadata.js';
import * as converter from '../src/utils/routineImport/converter.js';
import * as blocks from '../src/db/blocks.js';
import { routineMd, exBlock } from './fixtures/builders.js';

vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

const TABLAS = ['routines', 'customExercises', 'blocks', 'history'];
const fila = (nombre) => ['normal', '100', '5', '8', '90s'];
const press = exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'tag: main_lift'], rows: [['top', '100', '5', '8', '180s']] });
const nuevo = exBlock({ name: 'Zancada Inventada', bullets: ['equipo: dumbbell', 'superset: A'], rows: [['normal', '20', '10', '8', '90s']] });
const plancha = exBlock({ name: 'Plancha Inventada', bullets: ['superset: A'], rows: [['normal', 'PC', '30s', '-', '60s']] });
const sinEquipo = exBlock({ name: 'Remo Inventado', rows: [fila()] });
const BLOQUE = 'bloque:\n  id: 4A\n  nombre: Bloque 4A — Fuerza\n  tipo: custom\n  aplica_a: [main_lift]\n  cierra: 3A';
const texto = ({ header = `nombre: LEGS\nfecha: 2026-11-30\nsesion_num: 2\n${BLOQUE}`, exercises = [press, nuevo, plancha, sinEquipo] } = {}) => routineMd({ header, exercises });

const viejaPlantilla = { routineId: 'vieja', id: 'vieja', name: 'legs', exercises: [{ id: 'e', name: 'Press Banca', sets: [] }], archived: false, lastPerformed: '2026-11-01T00:00:00Z', createdAt: '2026-10-01T00:00:00Z' };
const DATOS = {
  routines: [viejaPlantilla, { routineId: 'pull', id: 'pull', name: 'PULL', blockId: 'b3', exercises: [], createdAt: '2026-10-01T00:00:00Z' }],
  blocks: [{ id: 'b3', coachId: '3A', name: 'Bloque 3A', status: 'active', startedAt: '2026-10-05', appliesTo: ['main_lift'], color: '#a855f7' }],
};

const preparar = async (datos = DATOS) => {
  cleanup();
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  vi.spyOn(Math, 'random').mockReturnValue(0.42);
  localStorage.clear(); cancelPendingSessionPersist();
  useSessionStore.setState({ session: null, hydrated: true, lastDeleted: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const [t, filas] of Object.entries(datos)) await db[t].bulkAdd(structuredClone(filas));
};
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

// La clave autoincremental no vuelve a cero al vaciar la tabla: es lo único que se ignora.
const sinClave = ({ _id, ...r }) => r;
const foto = async () => {
  const out = {};
  for (const t of TABLAS) out[t] = (await db[t].toArray()).map(sinClave);
  out.respaldos = (await db.backups.toArray()).map((b) => b.trigger);
  out.meta = Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).sort().map((k) => [k, localStorage.getItem(k)]));
  const s = useSessionStore.getState().session;
  out.sesion = s;
  return out;
};
const inicia = (r) => useSessionStore.getState().startSession(r);

// El asistente viejo, a mano: pega, procesa, elige y termina.
const viejo = async (md, { modo, elegir = [], usarEquipo = false, medicion = null } = {}) => {
  const avisos = [];
  render(h(ConfirmProvider, null, h(RoutineImportWizard, { onClose: () => {}, onSaved: () => {}, onStartSession: inicia, onNotify: (m) => avisos.push(m) })));
  fireEvent.change(await screen.findByPlaceholderText(/nombre: TORSO A/), { target: { value: md } });
  fireEvent.click(screen.getByRole('button', { name: /Procesar/i }));
  await screen.findByText(/Ejercicios \(/);
  for (const [nombre, opcion] of elegir) {
    fireEvent.click(screen.getAllByTestId('ex-name').find((e) => e.textContent === nombre).closest('button'));
    fireEvent.click(screen.getByRole('button', { name: opcion }));
  }
  if (usarEquipo) fireEvent.click(screen.getByRole('button', { name: 'Usar' }));
  if (medicion) {
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar' }));
    fireEvent.click(screen.getByText(medicion === 'reps' ? 'Se cuentan repeticiones' : 'Se cronometra la duración de la serie'));
  }
  if (modo === 'temporary') {
    fireEvent.click(screen.getByRole('button', { name: /Iniciar sin guardar/ }));
  } else {
    if (modo === 'new' && screen.queryByRole('button', { name: 'Nueva plantilla' })) fireEvent.click(screen.getByRole('button', { name: 'Nueva plantilla' }));
    fireEvent.click(screen.getByRole('button', { name: /Reemplazar plantilla|Guardar como plantilla/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Iniciar sesión ahora/ }, { timeout: 8000 }));
  }
  await waitFor(() => expect(useSessionStore.getState().session).toBeTruthy(), { timeout: 8000 });
  return avisos;
};

const nuevoCamino = async (md, decisiones) => {
  const avisos = [];
  const lectura = await readRoutine(md);
  expect(lectura.ok).toBe(true);
  const r = await applyRoutine(lectura, decisiones, { start: inicia, onBlockMessage: (m) => avisos.push(m) });
  expect(r.ok).toBe(true);
  return avisos;
};

// Con «Solo iniciar» el bloque no se espera: se aguarda a que termine antes de fotografiar.
const bloqueListo = () => waitFor(async () => {
  expect((await db.blocks.get('b3')).status).toBe('completed');
  expect((await db.routines.toArray()).find((r) => r.routineId === 'pull').archived).toBe(true);
}, { timeout: 8000 });

const paridad = async (md, decisiones, opciones, datos) => {
  await preparar(datos); await viejo(md, { modo: decisiones.saveMode, ...opciones });
  if (decisiones.saveMode === 'temporary') await bloqueListo();
  const a = await foto();
  await preparar(datos); await nuevoCamino(md, decisiones);
  if (decisiones.saveMode === 'temporary') await bloqueListo();
  const b = await foto();
  expect(b).toEqual(a);
  return b;
};

describe('paridad con el asistente viejo', () => {
  it.each(['replace', 'new', 'temporary'])('%s: mismas filas, metadatos, respaldos y sesión', async (saveMode) => {
    const f = await paridad(texto(), { saveMode });
    expect(f.sesion.exercises.map((e) => e.name)).toEqual(['Press Banca', 'Zancada Inventada', 'Plancha Inventada', 'Remo Inventado']);
    expect(f.customExercises.map((e) => e.name)).toContain('Zancada Inventada');
    expect(Object.values(f.meta).join()).toMatch(/Zancada Inventada.*coach-import/s);
    expect(getMeasurement('Plancha Inventada')).toBe('time');
    expect(f.blocks.map((x) => x.status).sort()).toEqual(['active', 'completed']);
    expect(f.routines.filter((r) => r.name.toLowerCase() === 'legs')).toHaveLength(saveMode === 'new' ? 2 : 1);
  });

  it('elegir un ejercicio existente, crear el propio, usar el equipo y cambiar la medición', async () => {
    const remo = exBlock({ name: 'Remo', bullets: ['equipo: cable', 'tag: accessory'], rows: [fila()] });
    const md = texto({ header: 'nombre: TORSO\nfecha: 2026-11-30', exercises: [remo, plancha] });
    await preparar({}); const lectura = await readRoutine(md);
    expect(lectura.mappings.Remo.type).not.toBe('exact');
    const opcion = (lectura.mappings.Remo.candidates || lectura.mappings.Remo.alternatives)[0];
    await paridad(md, { saveMode: 'new', overrides: { Remo: opcion }, measurement: { 'Plancha Inventada': 'reps' } }, { elegir: [['Remo', opcion]], medicion: 'reps' }, {});
    expect(getMeasurement('Plancha Inventada')).toBe('reps');
  });

  it('«Usar» el equipo sugerido', async () => {
    const md = texto({ header: 'nombre: TORSO\nfecha: 2026-11-30', exercises: [exBlock({ name: 'Press Inclinado Mancuernas', rows: [fila()] })] });
    await preparar({}); const lectura = await readRoutine(md);
    const m = lectura.mappings['Press Inclinado Mancuernas'];
    expect(m.suggestedEquipment).toBe('dumbbell');
    const f = await paridad(md, { saveMode: 'new', equipment: { 'Press Inclinado Mancuernas': 'dumbbell' } }, { usarEquipo: true }, {});
    expect(f.sesion.exercises[0].equipment).toBe('dumbbell');
  });

  it('bloque cerrado: mismo resultado y el aviso de siempre', async () => {
    const datos = { blocks: [{ ...DATOS.blocks[0], status: 'completed' }] };
    const md = texto({ header: 'nombre: LEGS\nfecha: 2026-11-30\nbloque:\n  id: 3A', exercises: [press] });
    await paridad(md, { saveMode: 'new' }, {}, datos);
    await preparar(datos);
    expect((await readRoutine(md)).blockClosed).toBe(true);
    expect(await nuevoCamino(md, { saveMode: 'new' })).toEqual(['El bloque «Bloque 3A» está cerrado: la rutina no se atribuye a ningún bloque.']);
  });
});

describe('leer no escribe', () => {
  it('ni Dexie ni metadatos; trae lo que la revisión necesita', async () => {
    await preparar({ ...DATOS, blocks: [...DATOS.blocks, { id: 'b4', coachId: '4A', name: 'Bloque 4A', status: 'active', appliesTo: ['main_lift'] }], history: [{ historyId: 'h1', name: 'LEGS', sessionNum: 2, blockIds: ['b4'], completedAt: '2026-11-20T12:00:00Z', exercises: [] }] });
    const antes = await foto();
    const l = await readRoutine(texto());
    expect(await foto()).toEqual(antes);
    expect(l).toMatchObject({ ok: true, blockClosed: false, sessionCount: 1, existing: { routineId: 'vieja' }, duplicate: { historyId: 'h1' }, close: { target: { id: 'b3' } } });
    expect(l.close.templates.map((t) => t.name)).toContain('PULL');
  });
  it('texto que no sirve: los errores del parser', async () => {
    await preparar({});
    expect(await readRoutine('hola')).toEqual({ ok: false, errors: ['Falta bloque YAML inicial entre --- separadores'], warnings: [] });
  });
});

describe('seguridad al iniciar', () => {
  const md = texto();
  it('con una sesión en curso no escribe ni la pisa', async () => {
    await preparar();
    const l = await readRoutine(md);
    useSessionStore.getState().startSession(null);
    const antes = await foto();
    expect(await applyRoutine(l, {}, { start: inicia })).toEqual({ ok: false, reason: 'active-session' });
    expect(await foto()).toEqual(antes);
  });

  it('una sesión que aparece mientras se guarda tampoco se pisa', async () => {
    await preparar();
    const l = await readRoutine(md);
    const real = converter.convertImportedToRoutine;
    vi.spyOn(converter, 'convertImportedToRoutine').mockImplementation(async (...a) => { useSessionStore.getState().startSession(null); return real(...a); });
    const start = vi.fn();
    expect(await applyRoutine(l, {}, { start })).toEqual({ ok: false, reason: 'active-session' });
    expect(start).not.toHaveBeenCalled();
  });

  it('dos toques: una sola vez', async () => {
    await preparar();
    const l = await readRoutine(md);
    const start = vi.fn(inicia);
    const [a, b] = await Promise.all([applyRoutine(l, {}, { start }), applyRoutine(l, {}, { start })]);
    expect([a.ok, b]).toEqual([true, { ok: false, reason: 'busy' }]);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('si falla la plantilla no inicia; reintentar no duplica ejercicios, plantillas ni bloques', async () => {
    await preparar();
    const l = await readRoutine(md);
    const put = vi.spyOn(db.routines, 'put').mockRejectedValue(new Error('disco lleno'));
    const start = vi.fn(inicia);
    const r = await applyRoutine(l, { saveMode: 'new' }, { start });
    expect(r).toMatchObject({ ok: false, reason: 'error' }); expect(start).not.toHaveBeenCalled();
    put.mockRestore();
    expect((await applyRoutine(l, { saveMode: 'new' }, { start })).ok).toBe(true);
    const f = await foto();
    expect(f.routines.filter((x) => x.name === 'LEGS')).toHaveLength(1);
    expect(f.blocks).toHaveLength(2);
    const nombres = f.customExercises.map((e) => e.name); expect(nombres).toHaveLength(new Set(nombres).size);
  });

  it.each(['new', 'temporary'])('si falla el bloque se avisa y la sesión parte igual (%s)', async (saveMode) => {
    await preparar();
    const l = await readRoutine(md);
    vi.spyOn(blocks, 'upsertBlockFromCoach').mockRejectedValue(new Error('sin espacio'));
    const avisos = [];
    const r = await applyRoutine(l, { saveMode }, { start: inicia, onBlockMessage: (m) => avisos.push(m) });
    expect(r.ok).toBe(true); expect(r.routine.blockId).toBeUndefined();
    await act(async () => {});
    expect(avisos).toEqual(['Bloque no procesado: sin espacio']);
  });

  it('«Solo iniciar» no espera al bloque', async () => {
    await preparar();
    const l = await readRoutine(md);
    let soltar;
    vi.spyOn(blocks, 'upsertBlockFromCoach').mockReturnValue(new Promise((r) => { soltar = r; }));
    expect((await applyRoutine(l, { saveMode: 'temporary' }, { start: inicia })).ok).toBe(true);
    soltar({ action: 'created', block: null, archived: [], warnings: [] });
  });

  it('«Solo iniciar» con el bloque demorado: si no parte, el reintento espera ese guardado y queda un solo bloque', async () => {
    await preparar({});
    const l = await readRoutine(md);
    const real = blocks.upsertBlockFromCoach;
    let soltar; const freno = new Promise((r) => { soltar = r; });
    const upsert = vi.spyOn(blocks, 'upsertBlockFromCoach').mockImplementation(async (m) => { await freno; return real(m); });
    const falla = () => { throw new Error('no partió'); };
    expect(await applyRoutine(l, { saveMode: 'temporary' }, { start: falla })).toMatchObject({ ok: false, reason: 'error' });
    const start = vi.fn(inicia);
    const reintento = applyRoutine(l, { saveMode: 'temporary' }, { start });
    await new Promise((r) => setTimeout(r, 100));
    expect(start).not.toHaveBeenCalled(); expect(upsert).toHaveBeenCalledTimes(1);
    soltar();
    expect((await reintento).ok).toBe(true);
    await waitFor(async () => expect(upsert.mock.results).toHaveLength(2));
    await Promise.all(upsert.mock.results.map((r) => r.value));
    expect(await db.blocks.count()).toBe(1);
  });
});

describe('medición con el nombre resuelto', () => {
  const md = texto({ header: 'nombre: CORE\nfecha: 2026-11-30', exercises: [exBlock({ name: 'Iso Inventado', rows: [['normal', 'PC', '30s', '-', '60s']] })] });
  it('no pisa en silencio la medición del ejercicio elegido (el asistente viejo mira el nombre del Coach)', async () => {
    await preparar({});
    saveExerciseMeta('Press Banca', { measurement: 'reps' });
    const l = await readRoutine(md);
    expect(measurementNotices(l.parsed.exercises, l.mappings, { 'Iso Inventado': 'Press Banca' })).toMatchObject([{ exerciseName: 'Press Banca', type: 'conflict', currentMeasurement: 'reps' }]);
    await applyRoutine(l, { overrides: { 'Iso Inventado': 'Press Banca' } }, { start: inicia });
    expect(getMeasurement('Press Banca')).toBe('reps');
  });
});
