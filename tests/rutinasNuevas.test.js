// @vitest-environment jsdom
// Zona 4, R1: la pestaña Rutinas con «Diseño nuevo». El viejo lo fija routinesGolden.test.js.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import { shortBlockName, hace } from '../src/components/routines/rutinasText.js';

vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

let App; let db; let setSetting; let getSetting; let sessions; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js'));
  ({ setSetting, getSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});
afterEach(() => { cleanup(); vi.useRealTimers(); design.setState({ newDesign: false }); });

const AHORA = '2026-11-29T15:00:00Z';
const set = (weight, reps, extra = {}) => ({ id: `s${weight}-${reps}-${Math.random()}`, type: 'normal', weight, reps, rpe: '', completed: true, ...extra });
const ex = (id, name, sets) => ({ id, name, equipment: 'barbell', tag: 'main_lift', sets });
const rt = (id, name, extra = {}) => ({ routineId: id, id, name, exercises: [ex('x1', 'Sentadilla', [set(100, 5, { completed: false })])], archived: false, lastPerformed: null, ...extra });
const bloque = (id, name, extra = {}) => ({ id, name, status: 'active', color: '#2563c9', appliesTo: ['main_lift'], startedAt: '2026-11-01T00:00:00Z', ...extra });
const ses = (id, name, day, blockIds, extra = {}) => ({ historyId: id, name, completedAt: `2026-11-${day}T15:00:00Z`, blockIds, exercises: [ex('x1', 'Sentadilla', [set(100, 5), set(100, 5)])], ...extra });
const COMPLETO = {
  routines: [rt('r1', 'LEGS', { lastPerformed: '2026-11-27T15:00:00Z' }), rt('r2', 'TORSO'), rt('r3', 'DL VIEJA', { archived: true })],
  blocks: [bloque('b1', 'Bloque 6A — Resiliencia')],
  history: [ses('h1', 'TORSO', 28, ['b1'], { durationSec: 4440 }), ses('h2', 'LEGS', 25, ['b1']), ses('h3', 'LEGS', 20, ['b1'])],
};

const montar = async ({ datos = COMPLETO, nuevo = true, ajustes = {} } = {}) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(AHORA));
  localStorage.clear(); sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const [t, filas] of Object.entries(datos)) await db[t].bulkAdd(structuredClone(filas));
  await setSetting('newDesign', nuevo);
  for (const [k, v] of Object.entries(ajustes)) await setSetting(k, v);
  render(createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (nuevo) await screen.findByRole('button', { name: /COPIAR CONTEXTO/ });
  if (nuevo && datos.history?.length) await waitFor(() => expect(screen.getByTestId('ultima')).toBeTruthy());
};
const main = () => document.querySelector('main');
const click = (el) => fireEvent.click(el);
const boton = (name) => screen.getByRole('button', { name });
const filas = () => screen.queryAllByTestId('plantilla').map((li) => li.querySelector('span').textContent);
const abrirPlantillas = async (n) => { await waitFor(() => expect(screen.getByRole('button', { name: `Plantillas (${n})` })).toBeTruthy()); click(boton(`Plantillas (${n})`)); };
const opciones = (nombre) => click(boton(`Opciones de ${nombre}`));
const menu = () => screen.queryAllByRole('menuitem').map((m) => m.textContent);
const session = () => sessions.useSessionStore.getState().session;

describe('textos', () => {
  it('nombre del bloque: solo «Bloque X — Y» se acorta', () => {
    expect(shortBlockName('Bloque 6A — Resiliencia')).toBe('6A · Resiliencia');
    expect(shortBlockName('Bloque 3A — Intensificación — semana 2')).toBe('3A · Intensificación — semana 2');
    for (const n of ['Bloque 2A', 'Bloque 2A (repetido)', 'Bloque 6A - Resiliencia', 'Fuerza — 1', 'Mi Bloque 6A — X']) expect(shortBlockName(n)).toBe(n);
  });
  it('cuándo', () => {
    const t = Date.parse(AHORA); const d = (n) => hace(new Date(t - n * 86400000).toISOString(), t);
    expect([0, 1, 2, 6, 7, 29, 30, 65].map(d)).toEqual(['Hoy', 'Ayer', 'Hace 2 días', 'Hace 6 días', 'Hace 1 sem.', 'Hace 4 sem.', 'Hace 1 mes', 'Hace 2 meses']);
    expect(hace(null, t)).toBe('');
  });
});

describe('Rutinas, diseño nuevo', () => {
  it('encabezado propio, bloque con conteo por tipo, tarjetas, libre y última sesión; sin respaldo ni encabezado viejo', async () => {
    await montar();
    expect(screen.getByRole('heading', { name: 'IRON CMDR' })).toBeTruthy(); expect(screen.queryByText('Iron Cmdr')).toBeNull();
    expect(screen.getByTestId('bloque').textContent).toBe('6A · Resiliencia· sesión 3LEGS 2 · TORSO 1');
    expect(boton(/COPIAR CONTEXTO/).className).toContain('bg-volt'); expect(boton(/PEGAR RUTINA/).className).not.toContain('bg-volt');
    expect(screen.getByTestId('ultima').textContent).toBe('TORSOAyer · 74 min · 2 series');
    expect(screen.queryByText(/Respaldo completo/)).toBeNull();
    expect((await db.blocks.toArray())[0].name).toBe('Bloque 6A — Resiliencia'); // el dato no cambia
  });

  it('con objetivo de sesiones «5/12»; dos bloques, uno por línea; sin bloque, nada', async () => {
    await montar({ datos: { ...COMPLETO, blocks: [bloque('b1', 'Bloque 6A — Resiliencia', { sessionsTarget: 12 }), bloque('b2', 'Accesorios libres', { appliesTo: ['accessory'] })] } });
    await waitFor(() => expect(screen.getAllByTestId('bloque').map((b) => b.textContent)).toEqual(['6A · Resiliencia· 3/12LEGS 2 · TORSO 1', 'Accesorios libres· sesión 0']));
    cleanup();
    await montar({ datos: { ...COMPLETO, blocks: [] } });
    expect(screen.queryByTestId('bloque')).toBeNull();
  });

  it('sin historial no hay «Última sesión»', async () => {
    await montar({ datos: { routines: COMPLETO.routines } });
    expect(screen.queryByText('ÚLTIMA SESIÓN')).toBeNull();
  });

  it('el bloque abre su reporte, la última sesión su detalle, PEGAR el importador, y el engranaje Ajustes', async () => {
    await montar();
    click(screen.getByTestId('ultima')); await screen.findByRole('button', { name: /Editar/ });
    fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(screen.queryByRole('button', { name: /Editar/ })).toBeNull());
    click(boton(/PEGAR RUTINA/)); await waitFor(() => expect(document.querySelector('body > div.fixed textarea')).toBeTruthy());
    cleanup();
    await montar(); click(screen.getByTestId('bloque')); await screen.findByRole('heading', { name: 'Reporte de bloque' }); expect(screen.getByText('Bloque 6A — Resiliencia')).toBeTruthy();
    cleanup();
    await montar(); click(boton('Configuración')); await screen.findByText('Descanso fuera de la app');
    expect(screen.queryByText('Editor antes de iniciar')).toBeNull(); expect(screen.getByText('Descanso fuera de la app')).toBeTruthy();
  });

  it('Entrenamiento libre inicia directo', async () => {
    await montar();
    click(boton('ENTRENAMIENTO LIBRE'));
    expect(session().name).toBe('Entrenamiento Libre');
  });

  it('plantillas plegadas; al abrir, nombre y última vez; ⋯ sin Editar ni Clonar; no hay «Nueva»', async () => {
    await montar();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Plantillas (2)' })).toBeTruthy());
    expect(filas()).toEqual([]);
    await abrirPlantillas(2);
    expect(filas()).toEqual(['LEGS', 'TORSO']);
    expect(screen.getAllByTestId('plantilla')[0].textContent).toContain('Hace 2 días');
    opciones('LEGS');
    expect(menu()).toEqual(['Cambiar nombre', 'Archivar', 'Borrar']);
    expect(screen.queryByText(/Nueva/)).toBeNull(); expect(screen.queryByText(/Editar|Clonar/)).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' }); expect(menu()).toEqual([]);
    opciones('LEGS'); click(screen.getByTestId('menu-fondo')); expect(menu()).toEqual([]);
  });

  it('cambiar nombre (Enter o ✓), sin repetir el de otra activa; Escape deja el de antes', async () => {
    await montar(); await abrirPlantillas(2);
    const renombrar = (de, a) => { opciones(de); click(screen.getByRole('menuitem', { name: 'Cambiar nombre' })); const i = screen.getByRole('textbox', { name: 'Nombre de la plantilla' }); fireEvent.change(i, { target: { value: a } }); return i; };
    fireEvent.keyDown(renombrar('LEGS', 'torso'), { key: 'Enter' });
    await screen.findByText(/Ya hay una plantilla activa llamada/);
    fireEvent.keyDown(document, { key: 'Escape' }); expect(filas()).toEqual(['LEGS', 'TORSO']);
    renombrar('LEGS', 'PIERNA'); click(boton('Guardar nombre'));
    await waitFor(() => expect(filas()).toEqual(['PIERNA', 'TORSO']));
    fireEvent.keyDown(renombrar('PIERNA', 'PIERNA B'), { key: 'Enter' });
    await waitFor(() => expect(filas()).toEqual(['PIERNA B', 'TORSO']));
  });

  it('archivar, ver archivadas, desarchivar', async () => {
    await montar(); await abrirPlantillas(2);
    opciones('TORSO'); click(screen.getByRole('menuitem', { name: 'Archivar' }));
    await waitFor(() => expect(filas()).toEqual(['LEGS']));
    expect(menu()).toEqual([]);
    click(boton('Archivadas (2)'));
    expect(filas()).toEqual(['LEGS', 'TORSO', 'DL VIEJA']);
    expect(menu()).toEqual([]); // la que se archivó reaparece con su menú cerrado
    opciones('DL VIEJA'); expect(menu()).toEqual(['Cambiar nombre', 'Desarchivar', 'Borrar']);
    click(screen.getByRole('menuitem', { name: 'Desarchivar' }));
    await waitFor(() => expect(boton('Plantillas (2)')).toBeTruthy());
    expect((await db.routines.toArray()).find((r) => r.name === 'DL VIEJA').archived).toBe(false);
  });

  it('borrar pide la confirmación de hoy y va a la Papelera', async () => {
    await montar(); await abrirPlantillas(2);
    opciones('TORSO'); click(screen.getByRole('menuitem', { name: 'Borrar' }));
    expect(screen.getByText('¿Borrar plantilla?')).toBeTruthy(); expect(await db.routines.count()).toBe(3);
    click(boton('Confirmar'));
    await waitFor(() => expect(filas()).toEqual(['LEGS']));
    expect((await db.trash.toArray()).map((t) => [t.kind, t.name])).toEqual([['routine', 'TORSO']]);
  });

  it('▶ inicia directo aunque el ajuste de vista previa esté activado, y el valor guardado no se toca', async () => {
    await montar({ ajustes: { showPreSessionPreview: true } }); await abrirPlantillas(2);
    click(boton('Iniciar LEGS'));
    expect(session()?.routineId).toBe('r1');
    expect(screen.queryByText('Agregar ejercicio')).toBeNull();
    expect(await getSetting('showPreSessionPreview')).toBe(true);
  });

  it.each([['Iniciar sin guardar', []], ['Iniciar sesión ahora', ['Guardar como plantilla']]])('al importar, «%s» también es directo', async (final, antes) => {
    await montar({ ajustes: { showPreSessionPreview: true } });
    click(boton(/PEGAR RUTINA/));
    const caja = await waitFor(() => { const t = document.querySelector('body > div.fixed textarea'); expect(t).toBeTruthy(); return t; });
    fireEvent.change(caja, { target: { value: '---\nnombre: PUSH\nfecha: 2026-11-29\n---\n\n# EJERCICIO: Press Banca\n- equipo: barbell\n- tag: main_lift\n\n| Set | Tipo | Peso | Reps | RPE | Descanso |\n|-----|------|------|------|-----|----------|\n| 1 | top | 100 | 5 | 8 | 180s |\n' } });
    click(boton('Procesar'));
    for (const paso of [...antes, final]) { const b = await screen.findByRole('button', { name: paso }); await act(async () => { click(b); }); }
    await waitFor(() => expect(session()?.name).toBe('PUSH'), { timeout: 5000 });
    expect(screen.queryByText('Agregar ejercicio')).toBeNull();
  });

  it('sin plantillas activas ni archivadas no se muestra nada', async () => {
    await montar({ datos: {} });
    expect(screen.queryByRole('button', { name: /Plantillas/ })).toBeNull();
    expect(screen.queryByText(/Se crean al importar/)).toBeNull();
    expect(boton(/ENTRENAMIENTO LIBRE/).closest('div').parentElement.querySelectorAll('section')).toHaveLength(0);
  });

  it('solo con archivadas sigue «Plantillas (0)» y al abrirla van directo, sin texto', async () => {
    await montar({ datos: { routines: [rt('r3', 'DL VIEJA', { archived: true })] } });
    await abrirPlantillas(0);
    expect(filas()).toEqual(['DL VIEJA']);
    expect(screen.queryByRole('button', { name: /Archivadas/ })).toBeNull();
    expect(screen.queryByText(/Se crean al importar/)).toBeNull();
  });

  it('las tarjetas miden 80 px, muestran solo el título y los lectores de pantalla oyen la descripción', async () => {
    await montar();
    for (const [titulo, detalle] of [['COPIAR CONTEXTO', 'Para pedir la próxima rutina'], ['PEGAR RUTINA', 'La que te mandó el Coach']]) {
      const b = boton(new RegExp(`^${titulo}\\s*${detalle}$`));
      expect(b.className).toContain('h-20');
      expect(screen.getByText(detalle).className).toBe('sr-only');
    }
  });
});

describe('barra inferior, diseño nuevo', () => {
  const nav = () => screen.getByRole('navigation', { name: 'Secciones' });
  const botones = () => within(nav()).getAllByRole('button');

  it('sin sesión: cuatro íconos en todas las pestañas, del mismo alto que en sesión; el encabezado nuevo solo en Rutinas', async () => {
    await montar();
    for (const t of ['Historial', 'Bloques', 'Fuerza', 'Rutinas']) {
      click(within(nav()).getByRole('button', { name: t }));
      expect(botones().map((b) => b.getAttribute('aria-label'))).toEqual(['Rutinas', 'Historial', 'Bloques', 'Fuerza']);
      for (const b of botones()) { expect(b.className).toContain('h-[52px]'); expect(b.textContent).toBe(''); }
      expect(!!screen.queryByText('Iron Cmdr')).toBe(t !== 'Rutinas');
    }
    click(boton('ENTRENAMIENTO LIBRE'));
    expect(nav().dataset.testid).toBe('bottom-nav-compact');
    for (const b of botones().filter((x) => x.getAttribute('aria-label') !== 'Ir a la serie en curso')) expect(b.className).toContain('h-[52px]');
    expect(screen.queryByRole('heading', { name: 'IRON CMDR' })).toBeNull();
  });
});

describe('diseño viejo', () => {
  it('sigue con su pantalla, su barra, la vista previa y su ajuste', async () => {
    await montar({ nuevo: false, ajustes: { showPreSessionPreview: true } });
    expect(screen.queryByRole('navigation', { name: 'Secciones' })).toBeNull(); expect(screen.queryByText('COPIAR CONTEXTO')).toBeNull();
    await waitFor(() => expect(screen.getByText(/Mis plantillas \(2\)/)).toBeTruthy());
    click(screen.getByText(/Mis plantillas \(2\)/));
    click(main().querySelector('button[title="Iniciar"]'));
    expect(session()).toBeNull(); expect(screen.getByText('Agregar ejercicio')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    click(screen.getByTitle('Configuración')); await screen.findByText('Editor antes de iniciar');
  });
});
