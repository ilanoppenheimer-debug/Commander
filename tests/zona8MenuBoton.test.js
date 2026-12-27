// @vitest-environment jsdom
// Zona 8, corte M: el menú sale del botón (docs/design/zona8-ahora/PLAN.md, sección 3). Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import { routineMd, exBlock } from './fixtures/builders.js';

vi.mock('../src/services/googleDriveService', async (io) => ({ ...(await io()), isSignedIn: async () => false, performDriveBackup: async () => {} }));
vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

let App; let db; let setSetting; let sessions; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx'));
  ({ db } = await import('../src/db/database.js'));
  ({ setSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});

const MD = routineMd({ header: 'nombre: LEGS\nfecha: 2026-11-30', exercises: [exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'descanso: 90s'], rows: [['top', '100', '5', '8', '180s']] })] });
const PLANTILLA = (n) => ({ routineId: `r${n}`, id: `r${n}`, name: `TORSO ${n}`, exercises: [{ id: 'e', name: 'Press Banca', sets: [] }], archived: false, createdAt: `2026-10-${String(n).padStart(2, '0')}T00:00:00Z` });

let cw;
beforeEach(async () => {
  URL.createObjectURL ??= () => 'blob:x';
  cw = instalarCloseWatcher();
  localStorage.clear();
  sessions.cancelPendingSessionPersist();
  sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null, closeMemory: {} });
  await Promise.all(db.tables.map((t) => t.clear()));
});
afterEach(() => { cleanup(); cw.quitar(); design.setState({ newDesign: false }); vi.useRealTimers(); delete window.matchMedia; delete window.visualViewport; });

const click = (el) => fireEvent.click(el);
const menu = () => screen.queryByRole('dialog', { name: 'Iniciar' });
const enMenu = () => within(menu());
const nav = () => screen.getByRole('navigation', { name: 'Secciones' });
const central = () => screen.getByTestId('go-iniciar');
const tab = (name) => within(nav()).getByRole('button', { name });
const tarjeta = () => document.querySelector('[data-testid="menu-iniciar"]');

const montar = async ({ plantillas = 1 } = {}) => {
  await setSetting('newDesign', true);
  for (let n = 1; n <= plantillas; n++) await db.routines.add(PLANTILLA(n));
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => MD, writeText: async () => {} } });
  render(h(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  await screen.findByTestId('go-iniciar');
  if (plantillas) { // las plantillas ya leídas
    click(screen.getByTestId('go-iniciar')); await screen.findByRole('button', { name: new RegExp(`^Plantillas \\(${plantillas}\\)`) }); click(screen.getByTestId('go-iniciar'));
  }
};
const abrir = () => { click(central()); return menu(); };
const desplegar = () => click(enMenu().getByRole('button', { name: /^Plantillas/ }));

describe('el botón abre y cierra el menú', () => {
  it('dice si está abierto, pasa a «Cerrar» y el foco entra y vuelve; sin título ni ✕ arriba', async () => {
    await montar();
    expect(central().getAttribute('aria-expanded')).toBe('false');
    abrir();
    expect(central().getAttribute('aria-expanded')).toBe('true');
    expect(central().getAttribute('aria-label')).toBe('Cerrar');
    expect(document.activeElement).toBe(menu());
    expect(enMenu().queryByRole('button', { name: 'Cerrar' })).toBeNull();
    expect(enMenu().queryByRole('heading')).toBeNull();
    click(central());
    expect(menu()).toBeNull(); expect(tarjeta()).toBeNull();
    expect(central().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(central());
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('cierran tocar fuera, «atrás» y una pestaña (que además cambia)', async () => {
    await montar();
    abrir(); click(screen.getByTestId('menu-velo')); expect(menu()).toBeNull(); expect(document.activeElement).toBe(central());
    abrir(); await cw.atras(); expect(menu()).toBeNull();
    abrir(); tab('Historial').focus(); click(tab('Historial'));
    expect(menu()).toBeNull(); expect(screen.queryByTestId('menu-velo')).toBeNull();
    expect(tab('Historial').getAttribute('aria-current')).toBe('page'); expect(document.activeElement).toBe(tab('Historial'));
    abrir(); click(tab('Historial')); expect(menu()).toBeNull(); // la misma pestaña también cierra
  });

  it('doble toque en la espalda: cerrado, sin sesión y sin nada a medias', async () => {
    await montar();
    const b = central(); click(b); click(b);
    expect(menu()).toBeNull(); expect(screen.queryByTestId('menu-velo')).toBeNull();
    expect(sessions.useSessionStore.getState().session).toBeNull();
    await cw.asentar(); expect(cw.vivos).toHaveLength(0); // nada quedó esperando «atrás»
    abrir(); expect(enMenu().getByRole('button', { name: /^PEGAR RUTINA/ })).toBeTruthy();
  });

  it('con movimiento: al cerrar se ve irse 320 ms, ya sin ser ventana ni recibir toques; reabrir a medio camino funciona', async () => {
    await montar();
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    abrir(); expect(tarjeta().className).toContain('ic-menu-abre');
    vi.useFakeTimers();
    click(central());
    expect(menu()).toBeNull(); expect(tarjeta().className).toContain('ic-menu-cierra'); expect(tarjeta().className).toContain('pointer-events-none');
    expect(screen.getByTestId('menu-velo').className).toContain('pointer-events-none');
    act(() => { vi.advanceTimersByTime(100); });
    click(central()); expect(menu()).toBeTruthy(); expect(tarjeta().className).toContain('ic-menu-abre');
    act(() => { vi.advanceTimersByTime(400); }); expect(menu()).toBeTruthy(); // el cierre anterior no lo desmonta
    click(central()); act(() => { vi.advanceTimersByTime(320); });
    expect(tarjeta()).toBeNull();
  });

  it('con movimiento reducido se va al tiro', async () => {
    await montar();
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    abrir(); click(central()); expect(tarjeta()).toBeNull();
  });
});

describe('contenido y lo que se abre encima', () => {
  it('sin plantillas: las tres acciones y nada más que desplazar', async () => {
    await montar({ plantillas: 0 });
    abrir();
    for (const t of [/^COPIAR CONTEXTO/, /^PEGAR RUTINA/, /^ENTRENAMIENTO LIBRE/]) expect(enMenu().getByRole('button', { name: t })).toBeTruthy();
    expect(enMenu().queryByRole('button', { name: /^Plantillas/ })).toBeNull();
  });

  it('con 15 plantillas: todas dentro de la parte que se desplaza, con ⋯', async () => {
    await montar({ plantillas: 15 });
    abrir(); desplegar();
    const caja = tarjeta().querySelector('[data-desplaza]');
    expect(within(caja).getAllByTestId('plantilla')).toHaveLength(15);
    expect(caja.className).toContain('overflow-y-auto');
    click(within(caja).getByRole('button', { name: 'Opciones de TORSO 15' }));
    expect(enMenu().getByRole('menuitem', { name: 'Cambiar nombre' })).toBeTruthy();
  });

  it('⋯ abre hacia abajo si arriba no cabe dentro de la tarjeta, y hacia arriba si solo cabe arriba', async () => {
    await montar({ plantillas: 3 });
    abrir(); desplegar();
    const caja = tarjeta().querySelector('[data-desplaza]');
    const rect = (top, bottom) => () => ({ top, bottom });
    caja.getBoundingClientRect = rect(100, 500);
    const probar = (top, arriba) => {
      const b = enMenu().getByRole('button', { name: 'Opciones de TORSO 1' });
      b.getBoundingClientRect = rect(top, top + 44);
      click(b);
      expect(enMenu().getByRole('menu').className).toContain(arriba ? 'bottom-12' : 'top-12');
      click(screen.getByTestId('menu-fondo'));
    };
    probar(120, false); // pegado arriba: no cabe hacia arriba
    probar(440, true); // abajo del todo
  });

  it('renombrar y borrar: el nombre se guarda, la confirmación sale encima y el menú sigue', async () => {
    await montar();
    abrir(); desplegar();
    click(enMenu().getByRole('button', { name: 'Opciones de TORSO 1' }));
    click(enMenu().getByRole('menuitem', { name: 'Cambiar nombre' }));
    const input = tarjeta().querySelector('input');
    fireEvent.change(input, { target: { value: 'EMPUJE' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(enMenu().getByRole('button', { name: 'Iniciar EMPUJE' })).toBeTruthy());
    click(enMenu().getByRole('button', { name: 'Opciones de EMPUJE' }));
    click(enMenu().getByRole('menuitem', { name: 'Borrar' }));
    expect(menu()).toBeTruthy();
    expect((await db.routines.toArray()).map((r) => r.name)).toEqual(['EMPUJE']);
  });

  it('teclado del celular abierto al renombrar: la tarjeta queda sobre él y el nombre a la vista; al cerrarlo vuelve', async () => {
    const escuchas = {};
    const vv = { height: window.innerHeight, offsetTop: 0, scale: 1, addEventListener: (t, f) => { escuchas[t] = f; }, removeEventListener: (t) => { delete escuchas[t]; } };
    window.visualViewport = vv;
    await montar({ plantillas: 15 });
    abrir(); desplegar();
    expect(tarjeta().style.paddingBottom).toBe('62px');
    click(enMenu().getByRole('button', { name: 'Opciones de TORSO 15' }));
    click(enMenu().getByRole('menuitem', { name: 'Cambiar nombre' }));
    const input = tarjeta().querySelector('input'); input.scrollIntoView = vi.fn();
    expect(document.activeElement).toBe(input);
    vv.height = window.innerHeight - 300;
    act(() => { escuchas.resize(); });
    expect(tarjeta().style.bottom).toBe('308px');
    expect(tarjeta().style.maxHeight).toBe(`${vv.height - 16}px`);
    expect(tarjeta().style.paddingBottom).toBe('12px');
    expect(input.scrollIntoView).toHaveBeenCalled();
    vv.height = window.innerHeight;
    act(() => { escuchas.resize(); });
    expect(tarjeta().style.paddingBottom).toBe('62px');
  });

  it('dejar una rutina lista con la tarjeta desplazada: vuelve arriba, donde está', async () => {
    await montar({ plantillas: 15 });
    abrir(); desplegar();
    const caja = tarjeta().querySelector('[data-desplaza]');
    caja.scrollTop = 200;
    click(enMenu().getByRole('button', { name: /^PEGAR RUTINA/ }));
    await screen.findByRole('dialog', { name: 'Revisar rutina' });
    click(screen.getByRole('button', { name: 'Dejar lista para después' }));
    await waitFor(() => expect(enMenu().getByTestId('lista-para-despues')).toBeTruthy());
    expect(caja.scrollTop).toBe(0);
  });
});
