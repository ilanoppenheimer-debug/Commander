// @vitest-environment jsdom
// Zona 3, C1: la fila guardada es idéntica con los dos diseños. Los mismos escenarios de C0, hechos con la hoja «Antes de guardar»,
// contra el MISMO golden (sin recapturarlo). Lo único que cambia: una escritura que falla se informa en la hoja en vez de quedar sin capturar.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { screen, fireEvent, within, waitFor, act, renderHook } from '@testing-library/react';
import golden from './golden/cierreDatos.golden.js';
import { cierre, UI_NUEVA, pausa, st, ex, session, routine, LARGA } from './helpers/cierreHarness.js';
import { ESCENARIOS } from './helpers/cierreEscenarios.js';

const L = vi.hoisted(() => ({ drive: [], failBlocks: false, gate: null }));
vi.mock('../src/services/googleDriveService', async (io) => ({
  ...(await io()), isSignedIn: async () => { L.drive.push('isSignedIn'); return false; }, performDriveBackup: async () => { L.drive.push('performDriveBackup'); },
}));
vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));
vi.mock('../src/db/blocks', async (io) => { const m = await io(); return { ...m, getActiveBlocks: (...a) => (L.failBlocks ? Promise.reject(new Error('bloques')) : m.getActiveBlocks(...a)) }; });

vi.mock('../src/services/backupService', async (io) => {
  const m = await io(); // el backup previo se puede dejar en curso (gate), para mirar la hoja mientras guarda
  return { ...m, createAutoBackup: async (t) => { if (t === 'pre-data-sprint' && L.gate) await L.gate; return m.createAutoBackup(t); } };
});

let App; let db; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js'));
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});
afterEach(() => { design.setState({ newDesign: false }); L.gate = null; });

it.each(Object.keys(ESCENARIOS))('diseño nuevo · %s', async (name) => {
  const r = await cierre({ App, db, L, ui: UI_NUEVA, ...ESCENARIOS[name](db) });
  expect(r).toEqual({ ...golden[name], rechazos: [] });
}, 30000);

describe('hoja «Antes de guardar»', () => {
  const hoja = () => screen.getByRole('dialog', { name: 'Antes de guardar' });
  const q = () => within(hoja());
  const abierta = () => !!screen.queryByRole('dialog', { name: 'Antes de guardar' });
  const btn = (name) => q().getByRole('button', { name });
  const click = (el) => fireEvent.click(el);
  const esc = () => fireEvent.keyDown(document, { key: 'Escape' });
  const confirmacion = () => screen.queryByRole('alertdialog', { name: 'Descartar la sesión' });
  const filas = () => [...hoja().querySelectorAll('li')].map((li) => [...li.querySelectorAll('span')].map((x) => x.textContent));
  const ver = (opts) => cierre({ App, db, L, ui: UI_NUEVA, settle: 300, ...opts });
  const torso = (over = {}) => ({ seed: async () => { await db.routines.add(routine('r-torso', 'TORSO')); },
    active: session({ name: 'TORSO', routineId: 'r-torso', exercises: [ex('x1', 'Sentadilla', [st('s1', '85', '5', true), st('s2', '75', '6', true)])], ...over }) });
  const variada = () => session({ exercises: [
    ex('e1', 'Sentadilla', [st('a', '150', '5', true, { rpe: '8' }), st('b', '140', '5', true), st('c', '140', '5', false)]),
    ex('e2', 'Dominadas', [st('d', '', '12', true), st('e', '10', '8', true)], { equipment: 'bodyweight' }),
    ex('e3', 'Push-Ups', [st('f', '', '12', true)], { equipment: 'bodyweight' }),
    ex('e4', 'Plancha', [st('g', '', '', true, { seconds: 45 })], { equipment: 'bodyweight' }),
    ex('e5', 'Curl', [st('h', '20', '10', false)]),
  ] });

  it('cuadros, aviso y lista: cuentan lo que se va a guardar, con el formato de la sesión', async () => {
    await ver({ active: variada(), drive: async () => {
      expect([...hoja().querySelectorAll('.grid-cols-3 > div')].map((d) => d.textContent)).toEqual(['45min', '6series', '4ejercicios']);
      expect(q().getByText('2 series sin marcar o vacías no se guardan')).toBeTruthy();
      expect(filas()).toEqual([['Sentadilla', '150 × 5 @8', '2 de 3'], ['Dominadas', 'PC+10 × 8', '2'], ['Push-Ups', '12 reps', '1'], ['Plancha', '0:45', '1']]);
      expect(hoja().textContent).toContain('Dom 29 nov');
    } });
  }, 30000);

  it('el aviso en singular', async () => {
    await ver({ active: session({ exercises: [ex('e1', 'Sentadilla', [st('a', '100', '5', true), st('b', '100', '5', false)])] }), drive: async () => {
      expect(q().getByText('1 serie sin marcar o vacía no se guarda')).toBeTruthy();
    } });
  }, 30000);

  it('tocar fuera, «Volver a entrenar» y Escape cierran sin escribir; Escape cierra solo lo de más arriba', async () => {
    const r = await ver({ drive: async (ui) => {
      click(hoja()); expect(abierta()).toBe(true); // adentro no cierra
      click(screen.getByTestId('close-sheet-backdrop')); expect(abierta()).toBe(false);
      await ui.abrir(); click(btn('Volver a entrenar')); expect(abierta()).toBe(false);
      await ui.abrir(); esc(); expect(abierta()).toBe(false);
      await ui.abrir();
      click(btn('Plantilla')); esc(); expect(q().queryByRole('menuitem')).toBeNull(); expect(abierta()).toBe(true);
      click(btn('Editar nombre')); fireEvent.change(q().getByRole('textbox'), { target: { value: 'otro' } }); esc(); expect(q().queryByRole('textbox')).toBeNull(); expect(q().getByRole('heading').textContent).toBe('LEGS');
      click(btn('Descartar')); await waitFor(() => expect(confirmacion()).toBeTruthy()); esc(); expect(confirmacion()).toBeNull(); expect(abierta()).toBe(true);
    } });
    expect(r.writes).toEqual([]); expect(r.sesionAbierta).toBe(true);
  }, 30000);

  it('descartar confirma dentro de la hoja con las series que se pierden', async () => {
    const r = await ver({ drive: async (ui) => {
      ui.descartar(); await waitFor(() => expect(confirmacion()).toBeTruthy());
      expect(confirmacion().textContent).toContain('¿Descartar la sesión? Se pierden 2 series.');
      click(within(confirmacion()).getByRole('button', { name: 'Cancelar' })); expect(confirmacion()).toBeNull(); expect(ui.sesionAbierta()).toBe(true);
      ui.descartar(); await waitFor(() => expect(confirmacion()).toBeTruthy());
      click(within(confirmacion()).getByRole('button', { name: 'Descartar' }));
      expect(abierta()).toBe(false); expect(screen.getByText('Sesión descartada.')).toBeTruthy();
    } });
    expect(r.history).toEqual([]); expect(r.sesionAbierta).toBe(false);
  }, 30000);

  it('una sola serie: «Se pierde 1 serie.»', async () => {
    await ver({ active: session({ exercises: [ex('e1', 'Sentadilla', [st('a', '100', '5', true)])] }), drive: async (ui) => {
      ui.descartar(); await waitFor(() => expect(confirmacion().textContent).toContain('Se pierde 1 serie.'));
    } });
  }, 30000);

  it('sin series hechas: solo el aviso, VOLVER A ENTRENAR y Descartar, que descarta directo', async () => {
    const r = await ver({ active: session({ exercises: [ex('e1', 'Sentadilla', [st('a', '100', '5', false)])] }), drive: async (ui) => {
      expect(q().getByText('Sin series hechas: no hay nada que guardar')).toBeTruthy();
      for (const name of ['GUARDAR', 'Plantilla']) expect(q().queryByRole('button', { name })).toBeNull();
      expect(hoja().querySelector('.grid-cols-3')).toBeNull(); expect(filas()).toEqual([]);
      click(btn('VOLVER A ENTRENAR')); expect(abierta()).toBe(false); await ui.abrir();
      ui.descartar(); await waitFor(() => expect(abierta()).toBe(false)); expect(confirmacion()).toBeNull();
    } });
    expect(r.history).toEqual([]); expect(r.sesionAbierta).toBe(false);
  }, 30000);

  it('mientras guarda: todo bloqueado, tocar fuera y Escape no hacen nada; después pasa a «Guardada»', async () => {
    let soltar; L.gate = new Promise((res) => { soltar = res; });
    const r = await ver({ ...torso(), drive: async (ui) => {
      ui.guardar(); await pausa(100);
      expect(btn('GUARDANDO…').disabled).toBe(true);
      expect(q().getAllByRole('button').filter((b) => !b.disabled)).toEqual([]);
      click(screen.getByTestId('close-sheet-backdrop')); esc(); expect(abierta()).toBe(true);
      soltar(); await waitFor(() => expect(screen.getByRole('dialog', { name: 'Sesión guardada' })).toBeTruthy());
    } });
    expect(r.history).toHaveLength(1);
  }, 30000);

  it('«Descartar» y enseguida «GUARDAR»: no se guarda mientras se pregunta', async () => {
    const r = await ver({ drive: async (ui) => {
      ui.descartar(); ui.guardar();
      await waitFor(() => expect(confirmacion()).toBeTruthy()); expect(q().queryByRole('button', { name: /GUARDA/ })).toBeNull();
    } });
    expect(r.writes).toEqual([]);
  }, 30000);

  it('si falla: error a la vista y GUARDAR reintenta; queda una sola fila', async () => {
    const r = await ver({ fallar: { tabla: 'history', op: 'create', nth: 1 }, drive: async (ui) => {
      ui.guardar(); await waitFor(() => expect(q().getByRole('alert').textContent).toContain('No se pudo guardar. La sesión sigue abierta.'));
      expect(btn('GUARDAR').disabled).toBe(false); expect(btn('Volver a entrenar').disabled).toBe(false);
      ui.guardar(); await waitFor(() => expect(abierta()).toBe(false));
      expect(screen.getByRole('dialog', { name: 'Sesión guardada' })).toBeTruthy();
    } });
    expect(r.history).toHaveLength(1); expect(r.rechazos).toEqual([]);
  }, 30000);

  it('falló después de escribir la fila: Descartar lo dice antes y no la borra, ni siquiera sin series marcadas', async () => {
    const r = await ver({ ...torso(), fallar: { tabla: 'routines', op: 'update', nth: 1 }, drive: async (ui) => {
      ui.guardar(); await waitFor(() => expect(q().getByRole('alert')).toBeTruthy());
      ui.descartar(); await waitFor(() => expect(confirmacion()).toBeTruthy());
      expect(confirmacion().textContent).toContain('¿Descartar la sesión? Ya está en el Historial. Descartar no la borra.');
      expect(confirmacion().textContent).not.toContain('Se pierden');
      click(within(confirmacion()).getByRole('button', { name: 'Cancelar' }));
      const { useSessionStore } = await import('../src/stores/sessionStore.js');
      await act(async () => { for (const i of [0, 1]) useSessionStore.getState().toggleSetCompleted('x1', i); });
      ui.descartar(); await waitFor(() => expect(confirmacion()?.textContent).toContain('Ya está en el Historial'));
      click(within(confirmacion()).getByRole('button', { name: 'Descartar' }));
    } });
    expect(r.history.map((h) => h.name)).toEqual(['TORSO']); expect(r.sesionAbierta).toBe(false);
  }, 30000);

  it('el lápiz cambia el nombre de esta sesión, nunca el de la plantilla; vacío vuelve al de antes', async () => {
    const r = await ver({ ...torso(), drive: async (ui) => {
      click(btn('Editar nombre')); fireEvent.change(q().getByRole('textbox'), { target: { value: '   ' } }); fireEvent.keyDown(q().getByRole('textbox'), { key: 'Enter' });
      expect(q().getByRole('heading').textContent).toBe('TORSO');
      click(btn('Editar nombre')); fireEvent.change(q().getByRole('textbox'), { target: { value: 'Torso pesado' } }); fireEvent.blur(q().getByRole('textbox'));
      ui.guardar();
    } });
    expect(r.history[0].name).toBe('Torso pesado'); expect(r.routines.map((x) => x.name)).toEqual(['TORSO']);
  }, 30000);

  it('⋯ y la línea de plantilla: por defecto nada; al tocarla se ven los cambios; «Quitar» la saca', async () => {
    const r = await ver({ ...torso(), drive: async (ui) => {
      expect(hoja().textContent).not.toContain('Se actualiza');
      await ui.actualizarPlantilla();
      click(btn('Se actualiza la plantilla TORSO'));
      expect(q().getByTestId('update-diff').textContent).toContain('Sentadilla · serie 1: 80 × 5 → 85 × 5');
      click(btn('Quitar')); expect(hoja().textContent).not.toContain('Se actualiza'); expect(q().queryByTestId('update-diff')).toBeNull();
      ui.guardar();
    } });
    expect(r.routines[0].exercises[0].sets.map((s) => s.weight)).toEqual([80, 70]);
  }, 30000);

  it('nombre repetido: GUARDAR bloqueado hasta resolver; «Actualizar la existente» actualiza esa', async () => {
    const r = await ver({ seed: async () => { await db.routines.add(routine('r-legs', 'LEGS')); }, drive: async (ui) => {
      await ui.plantillaNueva();
      expect(q().getByTestId('name-conflict').textContent).toContain('Ya existe una plantilla activa llamada LEGS.');
      expect(btn('GUARDAR').disabled).toBe(true);
      click(btn('Cambiar nombre')); expect(q().getByRole('textbox').value).toBe('LEGS'); esc();
      click(btn('Actualizar la existente')); expect(hoja().textContent).toContain('Se actualiza la plantilla LEGS'); expect(btn('GUARDAR').disabled).toBe(false);
      ui.guardar();
    } });
    expect(r.routines).toHaveLength(1); expect(r.routines[0].exercises[0].sets.map((s) => s.weight)).toEqual([100, 90]);
  }, 30000);

  it('duración sospechosa: GUARDAR sin elegir pregunta ahí mismo y no escribe nada', async () => {
    const r = await ver({ active: session({ startTime: LARGA }), drive: async (ui) => {
      expect(q().getByText('960 min: ¿quedó abierta?')).toBeTruthy();
      ui.guardar(); expect(q().getByText('Antes de guardar: ¿qué hago con la duración?')).toBeTruthy();
      esc(); expect(q().queryByRole('group', { name: 'Duración' })).toBeNull(); expect(abierta()).toBe(true);
    } });
    expect(r.writes).toEqual([]);
  }, 30000);

  it('«Corregir» solo anota la elección (se ve y se puede cambiar); se guarda con GUARDAR', async () => {
    const r = await ver({ active: session({ startTime: LARGA }), drive: async (ui) => {
      click(btn('Corregir')); expect(q().queryByText('Antes de guardar: ¿qué hago con la duración?')).toBeNull(); expect(btn('Usar').disabled).toBe(true);
      await ui.duracionSinRegistrar(); expect(q().getByText('Se guarda sin duración')).toBeTruthy(); expect(hoja().querySelector('.grid-cols-3 > div').textContent).toBe('—min');
      expect(abierta()).toBe(true);
      click(btn('Cambiar')); await ui.duracionCorregir(55); expect(q().getByText('Se guarda con 55 min')).toBeTruthy(); expect(hoja().querySelector('.grid-cols-3 > div').textContent).toBe('55min');
      ui.guardar();
    } });
    expect(r.history[0].durationSec).toBe(3300);
  }, 30000);

  it('bloques ilegibles y «Volver»: la hoja sigue, sin error y con los botones libres', async () => {
    await ver({ failBlocks: true, drive: async (ui) => {
      ui.guardar(); await ui.responderBloques('Volver');
      await waitFor(() => expect(btn('GUARDAR').disabled).toBe(false));
      expect(q().queryByRole('alert')).toBeNull();
    } });
  }, 30000);
});

describe('handleFinishMission informa el resultado', () => {
  const uno = [ex('e1', 'Sentadilla', [st('a', '100', '5', true)])];
  const props = (over = {}) => ({ session: session({ exercises: uno, startTime: new Date(Date.now() - 60000).toISOString() }), safeRoutines: [], showNotify: () => {}, storeFinish: () => {}, setShowPostSessionBanner: () => {},
    pendingDurationSave: null, setPendingDurationSave: vi.fn(), confirm: async () => true, ...over });
  const usar = async (p) => { const { useSessionClose } = await import('../src/hooks/useSessionClose.js'); return renderHook(() => useSessionClose(p)).result.current.handleFinishMission; };
  const hojaArg = { duracion: null };

  it('guardada, cancelada (sin series, bloques, duración) y fallo; sin la hoja, una falla sigue lanzando', async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    const avisos = vi.fn(); const banner = vi.fn();
    const ok = await (await usar(props({ showNotify: avisos, setShowPostSessionBanner: banner })))('LEGS', uno, false, hojaArg);
    expect(ok).toMatchObject({ estado: 'guardada', sinTipo: 0, sesion: { name: 'LEGS' } });
    expect((await db.history.toArray()).map((h) => h.historyId)).toEqual([ok.sesion.historyId]);
    expect(avisos).not.toHaveBeenCalled(); expect(banner).not.toHaveBeenCalled(); // «Guardada» los reemplaza
    expect(await (await usar(props()))('LEGS', [], false, hojaArg)).toEqual({ estado: 'cancelada' });
    L.failBlocks = true;
    expect(await (await usar(props({ confirm: async () => false })))('LEGS', uno, false, hojaArg)).toEqual({ estado: 'cancelada' });
    L.failBlocks = false;
    const largo = props({ session: session({ startTime: '2020-01-01T00:00:00Z', exercises: uno }) });
    expect(await (await usar(largo))('LEGS', uno, false, hojaArg)).toEqual({ estado: 'cancelada', motivo: 'duracion' });
    expect(largo.setPendingDurationSave).not.toHaveBeenCalled(); // la hoja pregunta en el mismo lugar, sin el diálogo viejo
    const roto = () => props({ storeFinish: () => { throw new Error('boom'); } });
    expect(await (await usar(roto()))('LEGS', uno, false, hojaArg)).toEqual({ estado: 'fallo' });
    await expect((await usar(roto()))('LEGS', uno, false)).rejects.toThrow('boom');
    await pausa(400); // backups que no se esperan
  }, 30000);
});
