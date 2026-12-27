// @vitest-environment jsdom
// Zona 5, F3: la rutina lista para después, con la app entera. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act, within } from '@testing-library/react';
import { READY_KEY, readReady, writeReady, clearReady, needsReview, validDecisions, withReadyLock } from '../src/utils/routineImport/readyRoutine.js';
import { routineMd, exBlock } from './fixtures/builders.js';

vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

let App; let db; let setSetting; let sessions; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js'));
  ({ setSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); design.setState({ newDesign: false }); });

const fila = ['top', '100', '5', '8', '180s'];
const D = 'descanso: 90s';
const press = exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'tag: main_lift', D, 'nota_ejercicio: |\n    Pausa en el pecho'], rows: [['warmup', '60', '5', '-', '90s'], fila] });
const remo = exBlock({ name: 'Remo', bullets: [D], rows: [fila] });
const raro = exBlock({ name: 'Molinete Zzyzx', bullets: ['equipo: dumbbell', 'superset: A', D], rows: [fila] });
const par = exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'superset: A', D], rows: [fila] });
const BLOQUE = 'bloque:\n  id: 4A\n  nombre: Bloque 4A — Fuerza\n  tipo: custom\n  aplica_a: [main_lift]\n  semana: 2\n  cierra: 3A';
const md = ({ header = 'nombre: LEGS\nfecha: 2026-11-30\nfoco: Fuerza de base\nduracion_min: 75', exercises = [press] } = {}) => routineMd({ header, exercises });
const conBloque = (exercises, extra = '') => md({ header: `nombre: LEGS\nfecha: 2026-11-30\nsesion_num: 2\n${BLOQUE}${extra}`, exercises });

const b3 = { id: 'b3', coachId: '3A', name: 'Bloque 3A', status: 'active', appliesTo: ['main_lift'], color: '#a855f7' };
const plantilla = (routineId, name, extra = {}) => ({ routineId, id: routineId, name, exercises: [{ id: 'e', name: 'Press Banca', sets: [] }], archived: false, createdAt: '2026-10-01T00:00:00Z', ...extra });

let leer;
const montar = async ({ datos = {}, nuevo = true, texto = md() } = {}) => {
  localStorage.clear(); sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const [t, filas] of Object.entries(datos)) await db[t].bulkAdd(structuredClone(filas));
  await setSetting('newDesign', nuevo);
  leer = vi.fn(async () => texto);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: leer, writeText: async () => {} } });
  render(createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (nuevo) { click(await screen.findByRole('button', { name: /^Iniciar entrenamiento/ })); }
  if (nuevo) await screen.findByRole('button', { name: /PEGAR RUTINA/ });
  if (datos.routines?.length && nuevo) await screen.findByRole('button', { name: /^Plantillas/ });
};
const foto = async () => JSON.stringify([
  await Promise.all(['routines', 'customExercises', 'blocks', 'history', 'backups'].map((t) => db[t].toArray())),
  Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).sort().map((k) => [k, localStorage.getItem(k)]),
]);
const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const hoja = () => screen.queryByTestId('coach-import');
const pegar = async (nombreHoja) => { click(boton(/PEGAR RUTINA/)); await screen.findByRole('dialog', { name: nombreHoja }); };
const revisar = () => pegar('Revisar rutina');
const cuadro = () => screen.getByRole('textbox', { name: 'Rutina' });
const session = () => sessions.useSessionStore.getState().session;
const ejercicios = () => screen.getAllByTestId('nombre').map((e) => e.textContent);
const abrir = (nombre) => click(screen.getAllByTestId('nombre').find((e) => e.textContent === nombre).closest('button'));
const avisos = () => [...screen.getByTestId('avisos').querySelectorAll('li p')].map((p) => p.textContent);
const iniciar = async () => { click(boton('INICIAR')); await waitFor(() => expect(session()).toBeTruthy(), { timeout: 8000 }); };


const tarjeta = () => screen.queryByTestId('lista-para-despues');
const dejar = async () => { click(boton('Dejar lista para después')); await waitFor(() => expect(hoja()).toBeNull()); };
const lista = async (opts) => { await montar(opts); await revisar(); await dejar(); };
const tocar = async () => { click(tarjeta()); };
const partio = () => waitFor(() => expect(session()).toBeTruthy(), { timeout: 8000 });
const enRevision = async () => { await tocar(); await screen.findByRole('dialog', { name: 'Revisar rutina' }); expect(session()).toBeNull(); };
// lo que escribe en la base o en los metadatos (la rutina lista va aparte)
const datos = async () => JSON.stringify([
  await Promise.all(['routines', 'customExercises', 'blocks', 'history', 'backups', 'logs'].map((t) => db[t].toArray())),
  Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => k !== READY_KEY).sort().map((k) => [k, localStorage.getItem(k)]),
]);

describe('dejar lista, reemplazar y descartar', () => {
  it('no escriben nada en la base ni en metadatos; la tarjeta queda arriba y las otras pasan a filas', async () => {
    await montar();
    const antes = await datos();
    await revisar(); await dejar();
    expect(tarjeta().textContent).toBe('LEGSLista · 1 ejercicio');
    expect(boton('PEGAR OTRA RUTINA')).toBeTruthy(); expect(boton('COPIAR CONTEXTO')).toBeTruthy(); expect(boton('ENTRENAMIENTO LIBRE')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^PEGAR RUTINA/ })).toBeNull();
    expect(await datos()).toBe(antes);
    expect(readReady()).toMatchObject({ v: 1, name: 'LEGS', count: 1, text: md() });

    // otra: pregunta antes
    leer.mockImplementation(async () => md({ header: 'nombre: PULL' }));
    click(boton('PEGAR OTRA RUTINA')); await screen.findByRole('dialog', { name: 'Revisar rutina' });
    click(boton('Dejar lista para después'));
    const aviso = screen.getByRole('group', { name: 'LEGS ya está lista' });
    expect([...aviso.querySelectorAll('p span')].map((e) => [e.textContent, e.className.includes('truncate')])).toEqual([['LEGS', true], [' ya está lista', false]]);
    expect([...aviso.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Cancelar', 'Reemplazar']); expect(readReady().name).toBe('LEGS');
    click(boton('Cancelar')); expect(readReady().name).toBe('LEGS');
    click(boton('Dejar lista para después')); click(boton('Reemplazar'));
    expect(hoja()).toBeNull(); expect(tarjeta().textContent).toContain('PULL');
    expect(await datos()).toBe(antes);

    // descartar pide confirmación
    click(boton('Descartar'));
    click(within(await screen.findByTestId('confirm-dialog')).getByRole('button', { name: 'Cancelar' }));
    expect(tarjeta()).toBeTruthy();
    click(boton('Descartar'));
    click(within(await screen.findByTestId('confirm-dialog')).getByRole('button', { name: 'Descartar' }));
    await waitFor(() => expect(tarjeta()).toBeNull());
    expect(localStorage.getItem(READY_KEY)).toBeNull(); expect(await datos()).toBe(antes);
  });

  it('no viaja en el respaldo', async () => {
    await lista({ texto: md({ header: 'nombre: SECRETA_ZX' }) });
    const { createBackup } = await import('../src/services/backupService.js');
    expect(JSON.stringify(await createBackup())).not.toContain('SECRETA_ZX');
  });

  it('si no se pudo guardar, se dice y la revisión sigue; nunca aparece «Lista»', async () => {
    await montar(); await revisar();
    const set = localStorage.setItem;
    localStorage.setItem = (k, v) => { if (k === READY_KEY) throw new Error('lleno'); return set.call(localStorage, k, v); };
    try {
      click(boton('Dejar lista para después'));
      expect(screen.getByRole('alert').textContent).toBe('No se pudo guardar la rutina para después');
    } finally { localStorage.setItem = set; }
    expect(hoja()).toBeTruthy(); expect(tarjeta()).toBeNull();
  });

  it.each([['ilegible', '{no'], ['de otra versión', JSON.stringify({ v: 2, id: 'a', text: 't', name: 'X', routineId: 'r', count: 1, decisions: {}, seen: { names: [], conflicts: [], archive: [] } })], ['incompleto', JSON.stringify({ v: 1, id: 'a' })]])('guardado %s: se ignora', async (_, raw) => {
    await montar(); localStorage.setItem(READY_KEY, raw);
    cleanup(); await act(async () => {}); render(createElement(App));
    click(await screen.findByRole('button', { name: /^Iniciar entrenamiento/ }));
    await screen.findByRole('button', { name: /^PEGAR RUTINA/ }); expect(tarjeta()).toBeNull();
  });

  it('«Borrar todos los datos» también la borra', async () => {
    const src = (await import('fs')).readFileSync('src/components/DataBackupTab.jsx', 'utf8');
    expect(src).toMatch(/await clearAllData\(\);\s*clearReady\(\);/);
  });
});

describe('tocarla', () => {
  it('sin cambios: inicia con las decisiones guardadas y se borra', async () => {
    await montar({ texto: md({ exercises: [raro] }) });
    await pegar('Nombre del ejercicio'); click(boton('CREAR'));
    await dejar();
    expect(await db.customExercises.count()).toBe(0);
    await tocar(); await partio();
    expect(session().exercises.map((e) => e.name)).toEqual(['Molinete Zzyzx']);
    expect((await db.customExercises.toArray()).map((e) => e.name)).toEqual(['Molinete Zzyzx']);
    await waitFor(() => expect(localStorage.getItem(READY_KEY)).toBeNull());
    expect(await db.routines.count()).toBe(1);
  });

  it('dos toques: una sola sesión', async () => {
    await lista();
    await act(async () => { tarjeta().click(); tarjeta().click(); });
    await partio(); expect(await db.routines.count()).toBe(1);
  });

  const cerrado = { id: 'b4', coachId: '4A', name: 'Bloque 4A', status: 'completed', appliesTo: ['main_lift'] };
  const activo4 = { ...cerrado, status: 'active' };
  const hecha = { historyId: 'h', name: 'LEGS', sessionNum: 2, blockIds: ['b4'], completedAt: '2026-11-20T12:00:00Z', exercises: [] };

  it.each([
    ['el bloque se cerró', { blocks: [activo4] }, conBloque([press]), () => db.blocks.put(cerrado)],
    ['sesión repetida', { blocks: [activo4] }, conBloque([press]), () => db.history.add(hecha)],
    ['otra lista a archivar', { blocks: [b3], routines: [plantilla('pull', 'PULL', { blockId: 'b3' })] }, conBloque([press]), () => db.routines.add(plantilla('dl', 'DL', { blockId: 'b3' }))],
    ['otra plantilla a reemplazar', {}, md(), () => db.routines.add(plantilla('x', 'LEGS'))],
  ])('%s: abre la revisión en vez de iniciar, y sigue lista', async (_, filas, texto, cambiar) => {
    await lista({ datos: filas, texto });
    await cambiar();
    await enRevision();
    expect(readReady()).not.toBeNull();
    // sin más cambios, desde esa revisión se inicia y se borra
    await iniciar();
    await waitFor(() => expect(localStorage.getItem(READY_KEY)).toBeNull());
  });

  it('el bloque a cerrar se reabrió, aunque no tenga plantillas: abre la revisión', async () => {
    await lista({ datos: { blocks: [{ ...b3, status: 'completed' }] }, texto: conBloque([press]) });
    expect(readReady().seen).toMatchObject({ closes: false, archive: [] });
    await db.blocks.put(b3);
    await enRevision();
    expect((await db.blocks.get('b3')).status).toBe('active');
  });

  it('mientras se relee la lista, «PEGAR OTRA RUTINA» no empieza otra lectura', async () => {
    await lista();
    leer.mockClear();
    click(tarjeta());
    const otra = boton('PEGAR OTRA RUTINA');
    expect(otra.disabled).toBe(true);
    await act(async () => { otra.click(); });
    await partio();
    expect(leer).not.toHaveBeenCalled();
  });

  it('medición en conflicto nueva: abre la revisión', async () => {
    const iso = exBlock({ name: 'Molinete Zzyzx', bullets: ['equipo: dumbbell', D], rows: [['normal', 'PC', '30s', '-', '60s']] });
    await lista({ texto: md({ exercises: [iso] }), datos: { customExercises: [{ name: 'Molinete Zzyzx' }] } });
    expect(readReady().seen.conflicts).toEqual([]);
    (await import('../src/constants/exerciseMetadata.js')).saveExerciseMeta('Molinete Zzyzx', { measurement: 'reps' });
    await enRevision();
    expect(screen.getByText('La tenías en reps · viene en tiempo')).toBeTruthy();
  });

  it('el ejercicio elegido se borró: no se aplica, se vuelve a preguntar', async () => {
    await montar({ texto: md({ exercises: [raro] }), datos: { customExercises: [{ name: 'Remo Inventado' }] } });
    await pegar('Nombre del ejercicio');
    click(boton('Buscar otro'));
    fireEvent.change(await screen.findByRole('textbox', { name: 'Buscar ejercicio' }), { target: { value: 'Remo Inventado' } });
    click(screen.getByText('Remo Inventado'));
    await dejar();
    await db.customExercises.clear();
    await tocar(); await screen.findByRole('dialog', { name: 'Nombre del ejercicio' });
    expect(session()).toBeNull(); expect(await db.customExercises.count()).toBe(0);
    click(boton('CREAR')); await iniciar();
    expect(session().exercises[0].name).toBe('Molinete Zzyzx');
  });

  it('«Reemplazar» una plantilla que ya no existe: abre la revisión con «Se guarda como plantilla»', async () => {
    await lista({ datos: { routines: [plantilla('vieja', 'LEGS')] } });
    await db.routines.clear();
    await enRevision();
    expect(screen.getByTestId('plantilla').textContent).toBe('Se guarda como plantilla');
  });

  it('las decisiones van puestas en la revisión', async () => {
    await montar({ datos: { routines: [plantilla('vieja', 'LEGS')] } });
    await revisar(); click(boton('Cambiar')); click(screen.getByRole('radio', { name: 'Solo iniciar' }));
    await dejar();
    await db.routines.add(plantilla('otra', 'LEGS', { createdAt: '2026-11-01T00:00:00Z' }));
    await enRevision();
    expect(screen.getByTestId('plantilla').textContent).toBe('Solo iniciar, sin guardar');
  });

  it('si falla, sigue lista y se avisa; reintentar no duplica la plantilla', async () => {
    await lista();
    const put = vi.spyOn(db.routines, 'put').mockRejectedValueOnce(new Error('disco lleno'));
    await tocar();
    await screen.findByText('No se pudo iniciar: disco lleno', {}, { timeout: 4000 });
    expect(session()).toBeNull(); expect(readReady()).not.toBeNull(); expect(tarjeta()).toBeTruthy();
    put.mockRestore();
    await tocar(); await partio();
    expect(await db.routines.count()).toBe(1);
  }, 20000);

  it('con la plantilla ya guardada por un intento anterior, inicia sin duplicarla', async () => {
    await lista();
    await db.routines.add({ routineId: readReady().routineId, id: readReady().routineId, name: 'LEGS', exercises: [], archived: false, createdAt: '2026-10-01T00:00:00Z' });
    await tocar(); await partio();
    expect(await db.routines.count()).toBe(1);
  });

  it('otra copia ya la inició: no se inicia de nuevo', async () => {
    await lista();
    localStorage.removeItem(READY_KEY); // sin aviso: la tarjeta aún está
    await tocar();
    await waitFor(() => expect(tarjeta()).toBeNull());
    expect(session()).toBeNull(); expect(await db.routines.count()).toBe(0);
  });

  it.each([
    ['borrada', () => localStorage.removeItem(READY_KEY), /^PEGAR RUTINA/],
    ['reemplazada', () => localStorage.setItem(READY_KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(READY_KEY)), id: 'otra' })), 'PEGAR OTRA RUTINA'],
  ])('%s sin que la pantalla se entere: avisa y PEGAR sigue funcionando', async (_, cambiar, pegarDespues) => {
    await lista();
    cambiar();
    await tocar();
    await screen.findByText('Esta rutina ya no está lista: se inició o se descartó en otra ventana.');
    expect(session()).toBeNull();
    leer.mockClear();
    click(await screen.findByRole('button', { name: pegarDespues }));
    expect(leer).toHaveBeenCalledTimes(1);
    await screen.findByRole('dialog', { name: 'Revisar rutina' });
  });

  it('otra copia la inició con la revisión abierta: INICIAR lo dice y no escribe', async () => {
    await lista();
    await db.routines.add(plantilla('x', 'LEGS'));
    await enRevision();
    localStorage.removeItem(READY_KEY);
    click(boton('INICIAR'));
    expect((await screen.findByRole('alert')).textContent).toBe('Esta rutina ya no está lista: se inició o se descartó en otra ventana.');
    expect(session()).toBeNull(); expect(await db.routines.count()).toBe(1);
  });

  it('si parte una sesión mientras se relee, no la pisa y sigue lista', async () => {
    await lista();
    click(tarjeta());
    act(() => { sessions.useSessionStore.getState().startSession(null); });
    await new Promise((r) => setTimeout(r, 200));
    expect(session().name).toBe('Entrenamiento Libre');
    expect(await db.routines.count()).toBe(0); expect(readReady()).not.toBeNull();
  });

  it('pegar otra e INICIAR directo no toca la que estaba lista', async () => {
    await lista();
    const guardada = localStorage.getItem(READY_KEY);
    leer.mockImplementation(async () => md({ header: 'nombre: PULL' }));
    click(boton('PEGAR OTRA RUTINA')); await screen.findByRole('dialog', { name: 'Revisar rutina' });
    await iniciar();
    expect(localStorage.getItem(READY_KEY)).toBe(guardada);
  });
});

describe('puro', () => {
  const visto = { names: ['a'], conflicts: ['a:reps>time'], blockClosed: false, duplicate: false, archive: [1], missingClose: false, existing: null };
  it.each([
    [{}, false], [{ conflicts: [] }, false], [{ duplicate: false }, false],
    [{ names: ['b'] }, true], [{ conflicts: ['b:reps>time'] }, true], [{ blockClosed: true }, true], [{ duplicate: true }, true],
    [{ archive: [1, 2] }, true], [{ missingClose: true }, true], [{ closes: true }, true], [{ existing: 3 }, true],
  ])('%j → %s', (cambio, esperado) => { expect(needsReview(visto, { ...visto, ...cambio })).toBe(esperado); });

  it('borrar con el id de otra no borra', () => {
    writeReady({ id: 'a', text: 't', name: 'X', routineId: 'r', count: 1, decisions: {}, seen: visto });
    clearReady('b'); expect(readReady()?.id).toBe('a');
    clearReady('a'); expect(readReady()).toBeNull();
  });

  it('una decisión que ya no vale se quita y se dice', async () => {
    await db.customExercises.clear();
    expect(await validDecisions({ existing: null }, { saveMode: 'replace', overrides: { Remo: 'Borrado Zz', Press: 'Press', Curl: 'Press Banca' } }))
      .toEqual({ lost: true, decisions: { saveMode: 'new', overrides: { Press: 'Press', Curl: 'Press Banca' } } });
    expect((await validDecisions({ existing: null }, { saveMode: 'new', overrides: { Remo: 'Borrado Zz' } })).lost).toBe(true);
    expect((await validDecisions({ existing: null }, { saveMode: 'replace', overrides: {} })).lost).toBe(true);
    expect((await validDecisions({ existing: {} }, { saveMode: 'replace', overrides: {} })).lost).toBe(false);
  });

  it('sin Web Locks corre igual; con el candado tomado no', async () => {
    expect(await withReadyLock(async () => 1)).toBe(1);
    Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: async (_, __, fn) => fn(null) } });
    try { expect(await withReadyLock(async () => 1)).toEqual({ ok: false, reason: 'busy' }); }
    finally { delete navigator.locks; }
  });
});
