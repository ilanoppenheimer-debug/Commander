// @vitest-environment jsdom
// Zona 8, corte A2: botón central, hoja INICIAR y la sesión como lugar propio (docs/design/zona8-ahora/PLAN.md, secciones 3 y 4).
// Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import { routineMd, exBlock } from './fixtures/builders.js';

vi.mock('../src/services/googleDriveService', async (io) => ({ ...(await io()), isSignedIn: async () => false, performDriveBackup: async () => {} }));
vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

let App; let db; let setSetting; let getSetting; let sessions; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx'));
  ({ db } = await import('../src/db/database.js'));
  ({ setSetting, getSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});

const MD = routineMd({ header: 'nombre: LEGS\nfecha: 2026-11-30', exercises: [exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'descanso: 90s'], rows: [['top', '100', '5', '8', '180s']] })] });
const RUTINA = { name: 'PIERNA', exercises: [{ id: 1, name: 'Sentadilla', equipment: 'barbell', restSeconds: 120, sets: [{ id: 's1', type: 'normal', weight: '100', reps: '5', rpe: '', completed: false }] }] };
const PLANTILLA = { routineId: 'r1', id: 'r1', name: 'TORSO', exercises: [{ id: 'e', name: 'Press Banca', sets: [] }], archived: false, createdAt: '2026-10-01T00:00:00Z' };
const SESION = () => ({ historyId: 'h1', name: 'TORSO', completedAt: '2026-12-22T18:40:00-03:00', durationSec: 3600,
  exercises: [{ id: 'a', name: 'Press Banca', equipment: 'barbell', sets: [{ id: 'a1', type: 'normal', weight: '55', reps: '6', rpe: '7', completed: true }] }] });

let cw; let leer;
beforeEach(async () => {
  URL.createObjectURL ??= () => 'blob:x';
  cw = instalarCloseWatcher();
  localStorage.clear();
  sessions.cancelPendingSessionPersist();
  sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null, closeMemory: {} });
  await Promise.all(db.tables.map((t) => t.clear()));
});
afterEach(() => { cleanup(); cw.quitar(); design.setState({ newDesign: false }); vi.restoreAllMocks(); });

const store = () => sessions.useSessionStore.getState();
const click = (el) => fireEvent.click(el);
const boton = (name) => screen.getByRole('button', { name });
const tab = (name) => within(nav()).getByRole('button', { name });
const hoja = () => screen.queryByRole('dialog', { name: 'Iniciar' });
const enHoja = () => within(hoja());
const enSesion = () => !!screen.queryByRole('button', { name: 'Finalizar' }); // la cabecera de la sesión nueva
const nav = () => screen.getByRole('navigation', { name: 'Secciones' });
const central = () => within(nav()).getByRole('button', { name: /Iniciar entrenamiento|Volver a la sesión|Ir a la serie en curso|descanso/i });
const marcadas = () => nav().querySelectorAll('[aria-current]').length;

const arrancar = async () => {
  render(h(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
};
const montar = async ({ nuevo = true, historia = true, plantillas = true, activeTab, texto = MD } = {}) => {
  await setSetting('newDesign', nuevo);
  if (activeTab) await setSetting('activeTab', activeTab);
  if (historia) await db.history.add(SESION());
  if (plantillas) await db.routines.add(structuredClone(PLANTILLA));
  leer = vi.fn(async () => texto);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: (...a) => leer(...a), writeText: async () => {} } });
  await arrancar();
  if (nuevo && plantillas) await screen.findByRole('button', { name: /^Plantillas \(1\)/ });
};
const abrirHoja = () => { click(boton('Iniciar entrenamiento')); return hoja(); };
const iniciarEnCurso = async () => { act(() => { store().startSession(structuredClone(RUTINA)); }); await waitFor(() => expect(enSesion()).toBe(true)); };
const guardada = async () => JSON.stringify(await getSetting('activeSession'));

describe('botón central sin sesión: la hoja INICIAR', () => {
  it('abre desde cualquier pestaña; «atrás» y ✕ la cierran sin cambiar de pestaña', async () => {
    await montar();
    for (const t of ['Historial', 'Bloques', 'Fuerza', 'Rutinas']) {
      click(tab(t));
      expect(abrirHoja()).toBeTruthy();
      for (const texto of [/^COPIAR CONTEXTO/, /^PEGAR RUTINA/, /^ENTRENAMIENTO LIBRE/, /^Plantillas \(1\)/]) expect(enHoja().getByRole('button', { name: texto })).toBeTruthy();
      expect(enHoja().queryByText('ÚLTIMA SESIÓN')).toBeNull();
      await cw.atras();
      expect(hoja()).toBeNull(); expect(tab(t).getAttribute('aria-current')).toBe('page');
    }
    abrirHoja(); click(enHoja().getByRole('button', { name: 'Cerrar' })); expect(hoja()).toBeNull();
    expect(store().session).toBeNull();
  });

  it('entrenamiento libre: se cierra, se entra a la sesión y ninguna pestaña va marcada', async () => {
    await montar(); click(tab('Historial'));
    abrirHoja(); const libre = enHoja().getByRole('button', { name: 'ENTRENAMIENTO LIBRE' });
    click(libre); click(libre); // doble toque
    await waitFor(() => expect(enSesion()).toBe(true));
    expect(hoja()).toBeNull(); expect(marcadas()).toBe(0); expect(store().session.name).toBe('Entrenamiento Libre');
    act(() => { store().discardSession(); });
    expect(hoja()).toBeNull(); // la hoja quedó cerrada: no reaparece al terminar la sesión
  });

  it('plantilla (▶), con doble toque: una sola sesión', async () => {
    await montar(); abrirHoja();
    click(enHoja().getByRole('button', { name: /^Plantillas/ }));
    const play = enHoja().getByRole('button', { name: 'Iniciar TORSO' });
    const inicia = vi.spyOn(Date, 'now');
    click(play); const primera = store().session; click(play);
    await waitFor(() => expect(enSesion()).toBe(true));
    expect(store().session).toBe(primera); expect(hoja()).toBeNull(); inicia.mockRestore();
  });

  it('pegar rutina: la revisión sale encima y al iniciar se entra', async () => {
    await montar(); abrirHoja();
    click(enHoja().getByRole('button', { name: /^PEGAR RUTINA/ }));
    const revision = await screen.findByRole('dialog', { name: 'Revisar rutina' });
    click(within(revision).getByRole('button', { name: 'INICIAR' }));
    await waitFor(() => expect(enSesion()).toBe(true), { timeout: 8000 });
    expect(hoja()).toBeNull(); expect(store().session.name).toBe('LEGS');
  });

  it('rutina lista: el botón lleva un punto; desde la hoja inicia, con doble toque una sola vez', async () => {
    await montar(); abrirHoja();
    click(enHoja().getByRole('button', { name: /^PEGAR RUTINA/ }));
    await screen.findByRole('dialog', { name: 'Revisar rutina' });
    click(boton('Dejar lista para después'));
    await waitFor(() => expect(screen.queryByTestId('coach-import')).toBeNull());
    expect(screen.getByTestId('punto-lista')).toBeTruthy();
    click(enHoja().getByRole('button', { name: 'Cerrar' }));
    click(boton('Iniciar entrenamiento, hay una rutina lista'));
    const lista = enHoja().getByTestId('lista-para-despues');
    click(lista); click(lista);
    await waitFor(() => expect(enSesion()).toBe(true), { timeout: 8000 });
    expect(store().session.name).toBe('LEGS'); expect(await db.routines.count()).toBe(2);
  });
});

describe('las tarjetas en la hoja', () => {
  const fondos = (el) => ({ caja: el.className, circulo: el.querySelector('span.rounded-full').className });
  it('en INICIAR van en ic-bg con el círculo en ic-surface; en la pestaña Rutinas no cambian', async () => {
    await montar();
    expect(fondos(boton(/^PEGAR RUTINA/)).caja).toContain('bg-ic-surface');
    abrirHoja();
    const enLaHoja = fondos(enHoja().getByRole('button', { name: /^PEGAR RUTINA/ }));
    expect(enLaHoja.caja).toContain('bg-ic-bg'); expect(enLaHoja.caja).not.toContain('bg-ic-surface'); expect(enLaHoja.circulo).toContain('bg-ic-surface');
    click(enHoja().getByRole('button', { name: /^PEGAR RUTINA/ }));
    await screen.findByRole('dialog', { name: 'Revisar rutina' });
    click(boton('Dejar lista para después'));
    await waitFor(() => expect(screen.queryByTestId('coach-import')).toBeNull());
    for (const name of [/^COPIAR CONTEXTO/, /^PEGAR OTRA RUTINA/, /^ENTRENAMIENTO LIBRE/]) {
      const r = fondos(enHoja().getByRole('button', { name }));
      expect(r.caja).toContain('bg-ic-bg'); expect(r.circulo).toContain('bg-ic-surface');
    }
    click(enHoja().getByRole('button', { name: 'Cerrar' }));
    for (const name of [/^COPIAR CONTEXTO/, /^PEGAR OTRA RUTINA/, /^ENTRENAMIENTO LIBRE/]) {
      const r = fondos(boton(name));
      expect(r.caja).not.toContain('bg-ic-'); expect(r.circulo).not.toContain('bg-ic-');
    }
  });
});

describe('con una sesión en curso nada la reemplaza', () => {
  it('el almacén rechaza un segundo inicio y no toca los temporizadores', async () => {
    await montar(); await iniciarEnCurso();
    const antes = store().session;
    localStorage.setItem('ironcmdr_active_timer', '{"x":1}');
    expect(store().startSession(null)).toBe(false);
    expect(store().session).toBe(antes); expect(localStorage.getItem('ironcmdr_active_timer')).toBe('{"x":1}');
  });

  it('un intento rechazado desde otra pestaña lleva a la abierta', async () => {
    await montar(); await iniciarEnCurso(); click(tab('Bloques')); expect(enSesion()).toBe(false);
    act(() => { store().startSession(null); });
    expect(enSesion()).toBe(true); expect(store().session.name).toBe('PIERNA');
  });

  it('Rutinas muestra «Sesión en curso» sin pegar, libre ni ▶; se puede copiar y usar ⋯; la tarjeta vuelve', async () => {
    await montar(); await iniciarEnCurso();
    click(tab('Rutinas'));
    const tarjeta = screen.getByTestId('sesion-en-curso');
    expect(tarjeta.textContent).toContain('SESIÓN EN CURSO'); expect(tarjeta.textContent).toContain('PIERNA');
    for (const texto of [/^PEGAR/, /^ENTRENAMIENTO LIBRE/]) expect(screen.queryByRole('button', { name: texto })).toBeNull();
    expect(boton(/^COPIAR CONTEXTO/)).toBeTruthy();
    click(boton(/^Plantillas/));
    expect(screen.queryByRole('button', { name: 'Iniciar TORSO' })).toBeNull(); expect(boton('Opciones de TORSO')).toBeTruthy();
    click(tarjeta); expect(enSesion()).toBe(true);
  });

  for (const nuevo of [true, false]) {
    it(`«Iniciar» del Historial vacío entra a la abierta (diseño ${nuevo ? 'nuevo' : 'viejo'})`, async () => {
      await montar({ nuevo, historia: false, plantillas: false });
      act(() => { store().startSession(structuredClone(RUTINA)); });
      const antes = store().session;
      click(nuevo ? tab('Historial') : screen.getByRole('button', { name: /Historial/ }));
      click(await screen.findByRole('button', { name: 'Iniciar' }));
      expect(store().session).toBe(antes);
      if (nuevo) expect(enSesion()).toBe(true); else expect(screen.getByText('Sentadilla')).toBeTruthy();
    });
  }

  it('sin sesión, el «Iniciar» del Historial vacío abre la hoja', async () => {
    await montar({ historia: false, plantillas: false });
    click(tab('Historial'));
    click(await screen.findByRole('button', { name: 'Iniciar' }));
    expect(hoja()).toBeTruthy(); expect(store().session).toBeNull();
  });

  it('pegar a medio leer: si mientras tanto parte otra sesión, no la pisa ni escribe', async () => {
    await montar(); let soltar;
    leer = vi.fn(() => new Promise((ok) => { soltar = ok; }));
    abrirHoja(); click(enHoja().getByRole('button', { name: /^PEGAR RUTINA/ }));
    await iniciarEnCurso(); const antes = store().session;
    await act(async () => { soltar(MD); await new Promise((r) => setTimeout(r, 200)); });
    expect(store().session).toBe(antes); expect(screen.queryByTestId('coach-import')).toBeNull(); expect(enSesion()).toBe(true);
    expect(await db.routines.count()).toBe(1);
  });
});

describe('salir, volver y recargar', () => {
  const preparar = async () => {
    await montar(); await iniciarEnCurso();
    act(() => { store().updateSet(1, 0, 'weight', '105'); });
    act(() => { window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', { detail: { seconds: 120, exerciseName: 'Sentadilla' } })); });
    await waitFor(async () => expect(await guardada()).toContain('105'));
    return { sesion: store().session, fila: await guardada(), reloj: localStorage.getItem('ironcmdr_active_timer') };
  };
  const igual = async (antes) => {
    expect(store().session).toEqual(antes.sesion); expect(await guardada()).toBe(antes.fila);
    expect(localStorage.getItem('ironcmdr_active_timer')).toBe(antes.reloj);
  };

  it('por cada pestaña y de vuelta: la serie, el descanso y lo escrito siguen; no se escribe nada de la sesión', async () => {
    const antes = await preparar(); expect(antes.reloj).toBeTruthy();
    const put = vi.spyOn(db.settings, 'put');
    for (const t of ['Rutinas', 'Historial', 'Bloques', 'Fuerza']) {
      click(tab(t)); expect(enSesion()).toBe(false);
      const volver = screen.getByTestId('volver-sesion');
      expect(within(volver).getByTestId('nav-rest-time').textContent).toMatch(/^[12]:\d\d$/);
      click(volver); expect(enSesion()).toBe(true); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull();
      expect(screen.getByTestId('rest-center')).toBeTruthy();
    }
    await igual(antes);
    expect(put.mock.calls.filter(([fila]) => fila?.key === 'activeSession')).toEqual([]);
  });

  it('recargar en otra pestaña entra directo a la sesión, con todo igual', async () => {
    const antes = await preparar();
    click(tab('Historial'));
    await waitFor(async () => expect(await getSetting('activeTab')).toBe('history'));
    cleanup(); sessions.useSessionStore.setState({ session: null, hydrated: false });
    await arrancar();
    await waitFor(() => expect(enSesion()).toBe(true));
    await igual(antes);
  });

  it('la alarma de descanso se ve y se apaga desde otra pestaña', async () => {
    await montar(); await iniciarEnCurso();
    act(() => { window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', { detail: { seconds: 1, exerciseName: 'Sentadilla' } })); });
    click(tab('Bloques'));
    const alarma = await screen.findByRole('alertdialog', { name: 'Descanso terminado' }, { timeout: 5000 });
    click(within(alarma).getByRole('button', { name: 'APAGAR' }));
    expect(screen.queryByRole('alertdialog')).toBeNull(); expect(enSesion()).toBe(false); expect(tab('Bloques').getAttribute('aria-current')).toBe('page');
  }, 20000);
});

describe('cuando la sesión termina o desaparece', () => {
  it('descartada: a la primera pestaña, con la espalda en el botón', async () => {
    await montar(); await iniciarEnCurso();
    act(() => { store().discardSession(); });
    expect(enSesion()).toBe(false); expect(boton(/^PEGAR RUTINA/)).toBeTruthy(); expect(boton('Iniciar entrenamiento')).toBeTruthy();
  });

  it('quitada por otra vía (respaldo, reinicio): nunca una pantalla vacía; la siguiente entra normal', async () => {
    await montar(); await iniciarEnCurso();
    act(() => { sessions.useSessionStore.setState({ session: null }); });
    expect(boton(/^PEGAR RUTINA/)).toBeTruthy();
    act(() => { sessions.useSessionStore.setState({ session: { id: 's2', name: 'OTRA', startTime: Date.now(), exercises: [], phaseEnabledExIds: [] } }); });
    expect(screen.getByTestId('sesion-en-curso')).toBeTruthy(); // apareció sin iniciarse: no quedó «dentro» de antes
  });

  it('apagar «Diseño nuevo» muestra la sesión en Rutinas; encenderlo la deja donde estaba', async () => {
    await montar(); await iniciarEnCurso();
    act(() => { design.setState({ newDesign: false }); });
    expect(screen.getByText('Sentadilla')).toBeTruthy(); expect(screen.queryByRole('navigation', { name: 'Secciones' })).toBeNull();
    act(() => { design.setState({ newDesign: true }); });
    expect(enSesion()).toBe(true); expect(central()).toBeTruthy();
    click(tab('Rutinas')); expect(enSesion()).toBe(false);
    act(() => { design.setState({ newDesign: false }); }); // en el viejo se ve la sesión
    act(() => { design.setState({ newDesign: true }); });
    expect(enSesion()).toBe(true); // y al encender sigue a la vista
  });
});
