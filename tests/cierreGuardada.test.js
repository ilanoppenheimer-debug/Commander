// @vitest-environment jsdom
// Zona 3, C2: la hoja pasa a «Guardada». Lo que se escribe ya lo fija cierreHoja.test.js contra el golden de C0.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, within, waitFor, act, renderHook } from '@testing-library/react';
import { cierre, UI_NUEVA, pausa, st, ex, session, routine, LARGA } from './helpers/cierreHarness.js';

const L = vi.hoisted(() => ({ drive: [], failBlocks: false, signedIn: null, subida: null }));
vi.mock('../src/services/googleDriveService', async (io) => ({
  ...(await io()),
  preloadGoogleAuth: () => {},
  isSignedIn: async () => { L.drive.push('isSignedIn'); if (L.signedIn) await L.signedIn; return false; },
  signInToGoogle: async () => { L.drive.push('signInToGoogle'); },
  performDriveBackup: async () => { L.drive.push('performDriveBackup'); if (L.subida) await L.subida; return { id: 'f1' }; },
}));
vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

let App; let db; let design; let setSetting;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js'));
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
  ({ setSetting } = await import('../src/db/repository.js'));
});
beforeEach(() => { L.signedIn = null; L.subida = null; });
afterEach(() => { design.setState({ newDesign: false }); });

const hoja = () => screen.getByRole('dialog', { name: 'Sesión guardada' });
const q = () => within(hoja());
const abierta = () => !!screen.queryByRole('dialog', { name: 'Sesión guardada' });
const click = (el) => fireEvent.click(el);
const esc = () => fireEvent.keyDown(document, { key: 'Escape' });
const guardar = async (ui) => { ui.guardar(); await waitFor(() => expect(hoja()).toBeTruthy()); };
const tiles = () => [...hoja().querySelectorAll('.grid-cols-3 > div')].map((d) => d.textContent);
const filas = () => [...hoja().querySelectorAll('li')].map((li) => [...li.querySelectorAll('span')].map((x) => x.textContent));
const ver = (opts) => cierre({ App, db, L, ui: UI_NUEVA, settle: 300, ...opts });
const una = (over = {}) => session({ name: 'LEGS', exercises: [ex('e1', 'Sentadilla', [st('a', '100', '5', true), st('b', '100', '5', true), st('c', '100', '5', false)])], ...over });
const vencido = () => setSetting('googleToken', { access_token: 'viejo', expiresAt: Date.now() - 1000, email: null });
const FALTA = 'Falta el respaldo en Drive';
const TARJETA = 'Tu sesión de Drive venció';

describe('hoja «Guardada»', () => {
  it('resumen de la copia previa: nombre, ✓ Guardada, cuadros y «2 de 3»; sin lápiz ni ⋯, sin aviso ni tarjeta del reporte', async () => {
    await ver({ active: una(), drive: async (ui) => {
      await guardar(ui);
      expect(q().getByRole('status').textContent).toBe('Guardada');
      expect(q().getByRole('heading', { name: 'LEGS' })).toBeTruthy();
      expect(tiles()).toEqual(['45min', '2series', '1ejercicio']);
      expect(filas()).toEqual([['Sentadilla', '100 × 5', '2 de 3']]);
      expect(q().queryByRole('button', { name: 'Editar nombre' })).toBeNull(); expect(q().queryByRole('button', { name: 'Plantilla' })).toBeNull();
      expect(screen.queryByText('Sesión guardada')).toBeNull(); expect(screen.queryByText('¿Enviar el reporte al Coach?')).toBeNull();
      expect(q().queryByText(/sin tipo/)).toBeNull(); expect(q().queryByText(FALTA)).toBeNull();
    } });
  }, 30000);

  it('el resumen queda como al guardar: los minutos no siguen corriendo, y nunca parpadea «sin series»', async () => {
    await ver({ active: una(), drive: async (ui) => {
      let parpadeo = false;
      const mira = new MutationObserver(() => { if (document.body.textContent.includes('Sin series hechas')) parpadeo = true; });
      mira.observe(document.body, { childList: true, subtree: true, characterData: true });
      await guardar(ui); mira.disconnect();
      expect(parpadeo).toBe(false);
      const antes = tiles();
      vi.setSystemTime(new Date(Date.now() + 10 * 60000));
      click(q().getByRole('button', { name: 'ENVIAR AL COACH' })); // cualquier repintado
      expect(tiles()).toEqual(antes);
    } });
  }, 30000);

  it('con la duración elegida, los cuadros muestran esos minutos', async () => {
    await ver({ active: una({ startTime: LARGA }), drive: async (ui) => {
      ui.guardar(); await waitFor(() => expect(screen.getByRole('group', { name: 'Duración' })).toBeTruthy());
      fireEvent.change(screen.getByLabelText('Minutos reales'), { target: { value: '72' } }); click(screen.getByRole('button', { name: 'Usar' }));
      await waitFor(() => expect(hoja()).toBeTruthy());
      expect(tiles()[0]).toBe('72min');
    } });
  }, 30000);

  it.each([[1, '1 ejercicio sin tipo: no cuenta para el bloque'], [2, '2 ejercicios sin tipo: no cuentan para el bloque']])('%i sin tipo: aviso en la hoja', async (n, texto) => {
    const raros = Array.from({ length: n }, (_, i) => ex(`z${i}`, `Invento ${i}`, [st(`s${i}`, '10', '5', true)], { tag: null }));
    const bloque = async () => { await db.blocks.add({ id: 'b1', name: 'B1', status: 'active', appliesTo: ['main_lift'], startedAt: '2026-11-01T00:00:00Z' }); };
    await ver({ active: una({ exercises: raros }), seed: bloque, drive: async (ui) => {
      await guardar(ui);
      expect(q().getByText(texto)).toBeTruthy(); expect(screen.queryByText(/Sesión guardada ·/)).toBeNull();
    } });
  }, 30000);

  it.each([['Listo', () => click(q().getByRole('button', { name: 'Listo' }))], ['tocar fuera', () => click(screen.getByTestId('close-sheet-backdrop'))], ['Escape', esc]])(
    '%s cierra, deja ver Rutinas y no reaparece al cambiar de pestaña ni al iniciar otra sesión', async (_, cerrar) => {
      await ver({ seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); }, active: una(), drive: async (ui) => {
        await guardar(ui);
        click(hoja()); expect(abierta()).toBe(true); // adentro no cierra
        cerrar(); expect(abierta()).toBe(false);
        await waitFor(() => expect(screen.getByTestId('go-iniciar')).toBeTruthy()); // la portada
        for (const tab of ['Historial', 'Ahora']) { click(screen.getByRole('button', { name: tab })); await pausa(50); expect(abierta()).toBe(false); }
        const { useSessionStore } = await import('../src/stores/sessionStore.js');
        await act(async () => { useSessionStore.getState().startSession({ name: 'Otra', exercises: [] }); });
        await pausa(50); expect(abierta()).toBe(false); expect(screen.queryByRole('dialog', { name: 'Antes de guardar' })).toBeNull();
        await act(async () => { useSessionStore.getState().discardSession(); });
      } });
    }, 30000);

  it('ENVIAR AL COACH abre el reporte encima con la sesión guardada; cerrarlo o Escape vuelve a la hoja', async () => {
    await ver({ active: una(), drive: async (ui) => {
      await guardar(ui);
      const abrir = async () => { click(q().getByRole('button', { name: 'ENVIAR AL COACH' })); await waitFor(() => expect(document.querySelector('textarea')).toBeTruthy()); };
      await abrir();
      const texto = document.querySelector('textarea').value;
      const { generateSessionReport } = await import('../src/utils/sessionExport.js');
      const guardada = (await db.history.toArray())[0];
      expect(texto).toContain('Sentadilla'); expect(texto).toContain(guardada.name);
      expect(texto.split('\n').filter((l) => l.includes('100'))).toEqual(generateSessionReport(guardada, { allSessions: [guardada] }).split('\n').filter((l) => l.includes('100')));
      const reporte = () => screen.queryByRole('dialog', { name: 'Reporte' });
      click(screen.getByRole('button', { name: 'Cerrar' })); expect(reporte()).toBeNull(); expect(abierta()).toBe(true);
      await abrir(); esc(); expect(reporte()).toBeNull(); expect(abierta()).toBe(true);
      await abrir(); click(screen.getByTestId('report-backdrop')); expect(reporte()).toBeNull(); expect(abierta()).toBe(true);
      esc(); expect(abierta()).toBe(false); expect(screen.queryByText('¿Enviar el reporte al Coach?')).toBeNull();
    } });
  }, 30000);
});

describe('hoja «Guardada» y Drive', () => {
  it('sesión de Drive vencida: el aviso sale en la hoja, «Respaldar» sube y se va solo; sin tarjeta detrás', async () => {
    await ver({ active: una(), seed: vencido, drive: async (ui) => {
      await guardar(ui);
      await waitFor(() => expect(q().getByText(FALTA)).toBeTruthy());
      expect(screen.queryByText(TARJETA)).toBeNull();
      click(q().getByRole('button', { name: 'Respaldar' }));
      await waitFor(() => expect(q().getByText('Respaldo subido a Drive')).toBeTruthy());
      await waitFor(() => expect(q().queryByText('Respaldo subido a Drive')).toBeNull(), { timeout: 4000 });
      click(q().getByRole('button', { name: 'Listo' })); expect(screen.queryByText(TARJETA)).toBeNull();
    } });
    expect(L.drive).toContain('performDriveBackup');
  }, 30000);

  it('llega después de «Listo»: sale la tarjeta de Drive de hoy', async () => {
    let soltar; L.signedIn = new Promise((res) => { soltar = res; });
    await ver({ active: una(), seed: vencido, drive: async (ui) => {
      await guardar(ui); click(q().getByRole('button', { name: 'Listo' }));
      expect(screen.queryByText(TARJETA)).toBeNull();
      soltar(); await waitFor(() => expect(screen.getByText(TARJETA)).toBeTruthy());
      expect(screen.queryByText('¿Enviar el reporte al Coach?')).toBeNull();
    } });
  }, 30000);

  it('«Listo» sin respaldar: el aviso pasa a la tarjeta; subiendo, la tarjeta sigue la misma subida', async () => {
    let soltar; L.subida = new Promise((res) => { soltar = res; });
    await ver({ active: una(), seed: vencido, drive: async (ui) => {
      await guardar(ui); await waitFor(() => expect(q().getByText(FALTA)).toBeTruthy());
      click(q().getByRole('button', { name: 'Respaldar' }));
      await waitFor(() => expect(q().getByText('Respaldando…')).toBeTruthy());
      click(q().getByRole('button', { name: 'Listo' }));
      expect(screen.getByText(TARJETA)).toBeTruthy(); expect(screen.getByRole('button', { name: /Respaldando…/ }).disabled).toBe(true);
      soltar(); await waitFor(() => expect(screen.getByText('Respaldo subido a Drive')).toBeTruthy());
    } });
    expect(L.drive.filter((d) => d === 'performDriveBackup')).toHaveLength(1);
  }, 30000);

  it('si el respaldo falla, el motivo y «Reintentar»', async () => {
    L.subida = Promise.reject(new Error('x')); L.subida.catch(() => {});
    await ver({ active: una(), seed: vencido, drive: async (ui) => {
      await guardar(ui); await waitFor(() => expect(q().getByText(FALTA)).toBeTruthy());
      click(q().getByRole('button', { name: 'Respaldar' }));
      await waitFor(() => expect(q().getByRole('button', { name: 'Reintentar' })).toBeTruthy());
      expect(q().queryByText(FALTA)).toBeNull();
    } });
  }, 30000);
});

describe('useDriveRetry', () => {
  it('dos toques seguidos suben una vez; un nuevo ofrecimiento en plena subida no la reinicia', async () => {
    const { useDriveRetry } = await import('../src/hooks/useDriveRetry.js');
    L.drive.length = 0;
    let soltar; L.subida = new Promise((res) => { soltar = res; });
    const h = renderHook(({ activo }) => useDriveRetry(activo), { initialProps: { activo: true } });
    await act(async () => { h.result.current.backup(); h.result.current.backup(); await pausa(100); });
    h.rerender({ activo: false }); h.rerender({ activo: true });
    expect(h.result.current.phase).toBe('saving');
    await act(async () => { soltar(); await pausa(50); });
    expect(h.result.current.phase).toBe('done');
    expect(L.drive.filter((d) => d === 'performDriveBackup')).toHaveLength(1);
    h.rerender({ activo: false }); h.rerender({ activo: true });
    expect(h.result.current.phase).toBe('idle'); // ya terminada: el siguiente empieza de cero
  });
});

describe('pregunta por la duración al tocar GUARDAR (corrección de C1)', () => {
  it('se lleva a la vista y bloquea GUARDAR hasta elegir o cerrarla', async () => {
    const vista = vi.fn(); Element.prototype.scrollIntoView = vista;
    const r = await ver({ active: una({ startTime: LARGA }), drive: async (ui) => {
      const boton = () => screen.getByRole('button', { name: 'GUARDAR' });
      expect(boton().disabled).toBe(false);
      ui.guardar(); await waitFor(() => expect(screen.getByRole('group', { name: 'Duración' })).toBeTruthy());
      expect(vista.mock.contexts.some((el) => el.querySelector('[aria-label="Duración"]'))).toBe(true); // lo que se desplaza es la pregunta
      expect(boton().disabled).toBe(true);
      click(within(screen.getByRole('group', { name: 'Duración' })).getByRole('button', { name: 'Cerrar' }));
      expect(screen.queryByRole('group', { name: 'Duración' })).toBeNull(); expect(boton().disabled).toBe(false);
      vista.mockClear();
      click(screen.getByRole('button', { name: 'Corregir' })); expect(vista).not.toHaveBeenCalled(); expect(boton().disabled).toBe(false);
    } });
    expect(r.writes).toEqual([]);
    delete Element.prototype.scrollIntoView;
  }, 30000);
});
