// @vitest-environment jsdom
// El gesto «atrás» de Android (docs/design/gesto-atras/PLAN.md), primer corte: la pieza compartida, las pestañas y las hojas y
// pantallas. jsdom no trae CloseWatcher: se usa un doble (helpers/closeWatcherFalso). El gesto real se prueba en el teléfono.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import { routineMd, exBlock } from './fixtures/builders.js';

vi.mock('../src/services/googleDriveService', async (io) => ({ ...(await io()), isSignedIn: async () => false, performDriveBackup: async () => {} }));

let App; let db; let setSetting; let sessions; let design; let Editor; let Confirm; let Reporte; let atras;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx'));
  ({ db } = await import('../src/db/database.js'));
  ({ setSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
  ({ default: Editor } = await import('../src/components/history/SessionEditorNew.jsx'));
  ({ ConfirmProvider: Confirm } = await import('../src/components/ui/ConfirmDialog.jsx'));
  ({ SessionExportModal: Reporte } = await import('../src/components/history/SessionExportModal.jsx'));
  ({ atrasManda: atras } = await import('../src/utils/atras.js'));
});

const s = (id, extra) => ({ id, type: 'normal', weight: '55', reps: '6', rpe: '7', completed: true, ...extra });
const SESION = () => ({ historyId: 'h1', name: 'TORSO', completedAt: '2026-12-22T18:40:00-03:00', durationSec: 3600,
  exercises: [{ id: 'a', name: 'Press Banca', equipment: 'barbell', sets: [s('a1'), s('a2')] }] });
const RUTINA = { name: 'PIERNA', exercises: [{ id: 1, name: 'Sentadilla', equipment: 'barbell', sets: [{ id: 's1', weight: 100, reps: 5, rpe: 8, completed: false }] }] };

let cw;
beforeEach(async () => {
  URL.createObjectURL ??= () => 'blob:x'; // el audio del descanso
  cw = instalarCloseWatcher();
  localStorage.clear();
  sessions.cancelPendingSessionPersist();
  sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null, closeMemory: {} });
  await Promise.all(db.tables.map((t) => t.clear()));
});
afterEach(() => { cleanup(); cw.quitar(); design.setState({ newDesign: false }); vi.restoreAllMocks(); });

const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const tab = (name) => screen.getByRole('button', { name: new RegExp(`^${name}$`, 'i') });
const activa = () => document.querySelector('[aria-current]')?.textContent;
const dialogo = (name) => screen.queryByRole('dialog', { name });
const confirmacion = () => screen.queryByTestId('confirm-dialog');
const atrasTocado = () => cw.atras();
const watchers = async () => { await cw.asentar(); return cw.vivos.length; };
const unWatcher = async () => expect(await watchers()).toBeLessThanOrEqual(1);

const montar = async ({ nuevo = true, texto = '', historia = true, activeTab } = {}) => {
  await setSetting('newDesign', nuevo);
  if (activeTab) await setSetting('activeTab', activeTab);
  if (historia) await db.history.add(SESION());
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => texto, writeText: async () => {} } });
  render(h(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (nuevo && !activeTab) await screen.findByRole('button', { name: /PEGAR RUTINA/ });
};
const irAHistorial = async () => { click(tab('Historial')); await screen.findAllByText('TORSO'); };
const abrirDetalle = async () => { await irAHistorial(); click(screen.getAllByText('TORSO')[0]); return screen.findByTestId('detalle'); };
const detalle = () => screen.queryByTestId('detalle');
const enRutinas = () => !!screen.queryByRole('button', { name: /PEGAR RUTINA/ });

describe('pestañas', () => {
  it('en la primera no hay watcher (sale de la app); en otra, «atrás» vuelve a la primera', async () => {
    await montar();
    expect(await watchers()).toBe(0);
    for (const nombre of ['Historial', 'Bloques', 'Fuerza']) {
      click(tab(nombre)); await unWatcher(); expect(await watchers()).toBe(1);
      await atrasTocado();
      expect(enRutinas()).toBe(true);
      expect(await watchers()).toBe(0);
    }
    expect(await atrasTocado()).toBe(false);
  });

  it('con sesión en curso: de la sesión a la primera pestaña, y otro «atrás» sale; la sesión queda igual', async () => {
    await montar();
    act(() => { sessions.useSessionStore.getState().startSession(RUTINA); });
    act(() => { sessions.useSessionStore.getState().updateSet(1, 0, 'weight', 105); });
    const antes = JSON.stringify(sessions.useSessionStore.getState().session);
    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeTruthy(); // al iniciar se entra
    await unWatcher(); await atrasTocado();
    expect(screen.queryByRole('button', { name: 'Finalizar' })).toBeNull();
    expect(screen.getByTestId('sesion-en-curso')).toBeTruthy();
    expect(await watchers()).toBe(0);
    expect(await atrasTocado()).toBe(false); // sale de la app
    click(screen.getByRole('button', { name: 'Volver a la sesión' }));
    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeTruthy();
    expect(JSON.stringify(sessions.useSessionStore.getState().session)).toBe(antes);
  });

  it('con sesión en curso, «atrás» en Historial vuelve a la primera pestaña, no a la sesión', async () => {
    await montar();
    act(() => { sessions.useSessionStore.getState().startSession(RUTINA); });
    await irAHistorial(); await unWatcher();
    await atrasTocado();
    expect(screen.getByTestId('sesion-en-curso')).toBeTruthy(); expect(screen.queryByRole('button', { name: 'Finalizar' })).toBeNull();
  });
});

describe('pila: solo lo de más arriba', () => {
  it('menú del detalle → detalle → pestaña, con un solo watcher', async () => {
    await montar();
    await abrirDetalle();
    click(boton('Opciones de la sesión'));
    await unWatcher();
    await atrasTocado();
    expect(screen.queryByRole('button', { name: 'Borrar sesión' })).toBeNull(); expect(detalle()).toBeTruthy();
    await atrasTocado();
    expect(detalle()).toBeNull(); expect(screen.getAllByText('TORSO').length).toBeGreaterThan(0);
    await atrasTocado();
    expect(enRutinas()).toBe(true);
  });

  it('Escape llega por el mismo camino: una pulsación cierra una sola cosa', async () => {
    await montar();
    await abrirDetalle();
    click(boton('Opciones de la sesión'));
    await cw.escape();
    expect(screen.queryByRole('button', { name: 'Borrar sesión' })).toBeNull(); expect(detalle()).toBeTruthy();
    await cw.escape();
    expect(detalle()).toBeNull(); expect(enRutinas()).toBe(false);
  });

  it('confirmación sobre el detalle: «atrás» es Cancelar', async () => {
    await montar();
    await abrirDetalle();
    click(boton('Opciones de la sesión')); click(boton('Borrar sesión'));
    await waitFor(() => expect(confirmacion()).toBeTruthy());
    await atrasTocado();
    expect(confirmacion()).toBeNull(); expect(detalle()).toBeTruthy();
    expect(await db.history.count()).toBe(1);
  });

  it('Progreso encima del detalle y la calculadora encima de Progreso se cierran en orden', async () => {
    await montar();
    await abrirDetalle();
    click(boton('Progreso de Press Banca'));
    await screen.findByTestId('progreso-sobre');
    click(screen.getByRole('button', { name: /Calcular series de trabajo/ }));
    expect(screen.getByTestId('calculadora')).toBeTruthy();
    await atrasTocado();
    expect(screen.queryByTestId('calculadora')).toBeNull(); expect(screen.getByTestId('progreso-sobre')).toBeTruthy();
    await atrasTocado();
    expect(screen.queryByTestId('progreso-sobre')).toBeNull(); expect(detalle()).toBeTruthy();
    await atrasTocado();
    expect(detalle()).toBeNull();
  });

  it('hoja de opciones de la sesión en curso', async () => {
    await montar();
    act(() => { sessions.useSessionStore.getState().startSession(RUTINA); });
    click(await screen.findByRole('button', { name: /Opciones de la sesión|Menú/ }));
    expect(dialogo('Opciones de la sesión')).toBeTruthy();
    await atrasTocado();
    expect(dialogo('Opciones de la sesión')).toBeNull();
    expect(sessions.useSessionStore.getState().session).toBeTruthy();
  });

  it('la alerta de fin de descanso se apaga antes que la hoja que tapa', async () => {
    await montar();
    act(() => { sessions.useSessionStore.getState().startSession(RUTINA); });
    click(await screen.findByRole('button', { name: /Opciones de la sesión|Menú/ }));
    act(() => { window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', { detail: { seconds: 1 } })); });
    await waitFor(() => expect(screen.queryByRole('alertdialog', { name: 'Descanso terminado' })).toBeTruthy(), { timeout: 5000 });
    await atrasTocado();
    expect(screen.queryByRole('alertdialog')).toBeNull(); expect(dialogo('Opciones de la sesión')).toBeTruthy();
  }, 15000);

  it('manda lo que se ve arriba, no lo último en aparecer: la hoja de cierre tapa la alerta', async () => {
    await montar();
    act(() => { sessions.useSessionStore.getState().startSession(RUTINA); });
    click(await screen.findByRole('button', { name: 'Finalizar' }));
    await screen.findByRole('dialog', { name: 'Antes de guardar' });
    act(() => { window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', { detail: { seconds: 1 } })); });
    await waitFor(() => expect(screen.queryByRole('alertdialog', { name: 'Descanso terminado' })).toBeTruthy(), { timeout: 5000 });
    await atrasTocado();
    expect(dialogo('Antes de guardar')).toBeNull(); expect(screen.getByRole('alertdialog', { name: 'Descanso terminado' })).toBeTruthy();
  }, 15000);
});

describe('editor', () => {
  const abrir = async () => {
    design.setState({ newDesign: true });
    const _id = await db.history.add(SESION());
    const fila = await db.history.get(_id);
    const cb = { onSaved: vi.fn(), onCancel: vi.fn() };
    render(h(Confirm, null, h(Editor, { session: fila, history: [fila], customExercises: [], addCustomExercise: vi.fn(), removeCustomExercise: vi.fn(), ...cb })));
    const nombre = await screen.findByRole('textbox', { name: 'Nombre de la sesión' });
    return { cb, nombre };
  };

  it('sin cambios «atrás» cierra', async () => {
    const { cb } = await abrir();
    await atrasTocado();
    await waitFor(() => expect(cb.onCancel).toHaveBeenCalled());
  });

  it('con cambios pregunta; «atrás» sobre la pregunta la cancela y no se pierde nada', async () => {
    const { cb, nombre } = await abrir();
    fireEvent.change(nombre, { target: { value: 'TORSO B' } });
    await atrasTocado();
    await waitFor(() => expect(confirmacion()).toBeTruthy());
    await unWatcher();
    await atrasTocado();
    expect(confirmacion()).toBeNull(); expect(cb.onCancel).not.toHaveBeenCalled(); expect(nombre.value).toBe('TORSO B');
  });

  it('guardando, «atrás» no hace nada y sigue registrado', async () => {
    const { cb, nombre } = await abrir();
    fireEvent.change(nombre, { target: { value: 'TORSO B' } });
    vi.spyOn(db, 'transaction').mockReturnValue(new Promise(() => {}));
    click(boton('GUARDAR'));
    for (let i = 0; i < 2; i++) { expect(await atrasTocado()).toBe(true); expect(confirmacion()).toBeNull(); }
    expect(cb.onCancel).not.toHaveBeenCalled();
  });

  it('con el teclado abierto, «atrás» cierra el teclado y el editor sigue', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 1 de Press Banca'));
    expect(dialogo('Teclado')).toBeTruthy();
    await atrasTocado();
    await waitFor(() => expect(dialogo('Teclado')).toBeNull());
    expect(cb.onCancel).not.toHaveBeenCalled();
  });
});

describe('pegar rutina', () => {
  const md = () => routineMd({ header: 'nombre: LEGS', exercises: [exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'descanso: 180'], rows: [['top', '80', '5', '8', '180s']] })] });
  const hoja = () => screen.queryByTestId('coach-import');
  const cuadro = () => screen.getByRole('textbox', { name: 'Rutina' });
  const pegar = async (texto) => { await montar({ texto, historia: false }); click(boton(/PEGAR RUTINA/)); await waitFor(() => expect(hoja()).toBeTruthy()); };

  it('cuadro vacío: cierra sin preguntar', async () => {
    await pegar('');
    await atrasTocado();
    expect(hoja()).toBeNull(); expect(confirmacion()).toBeNull();
  });

  it('con texto pregunta: «atrás» cancela la pregunta y el texto sigue; Descartar cierra', async () => {
    await pegar('');
    fireEvent.change(cuadro(), { target: { value: 'algo a medias' } });
    await atrasTocado();
    await waitFor(() => expect(confirmacion()).toBeTruthy());
    await atrasTocado();
    expect(confirmacion()).toBeNull(); expect(cuadro().value).toBe('algo a medias');
    await atrasTocado();
    await waitFor(() => expect(confirmacion()).toBeTruthy());
    click(within(confirmacion()).getByRole('button', { name: 'Descartar' }));
    await waitFor(() => expect(hoja()).toBeNull());
  });

  it('en la revisión pregunta; la ✕ sigue sin preguntar', async () => {
    await pegar(md());
    await screen.findByRole('dialog', { name: 'Revisar rutina' });
    await atrasTocado();
    await waitFor(() => expect(confirmacion()).toBeTruthy());
    await atrasTocado();
    click(within(hoja()).getByRole('button', { name: 'Cerrar' }));
    expect(hoja()).toBeNull(); expect(confirmacion()).toBeNull();
  });
});

describe('reporte', () => {
  const abrir = async () => {
    design.setState({ newDesign: true });
    const onClose = vi.fn();
    render(h(Confirm, null, h(Reporte, { open: true, onClose, session: SESION() })));
    return { onClose, area: await screen.findByRole('textbox', { name: 'Reporte de la sesión' }) };
  };

  it('sin editar cierra; editado pregunta, con la pregunta encima del reporte', async () => {
    const uno = await abrir();
    await atrasTocado();
    expect(uno.onClose).toHaveBeenCalled();
    cleanup();
    const { onClose, area } = await abrir();
    fireEvent.change(area, { target: { value: 'mi versión' } });
    await atrasTocado();
    await waitFor(() => expect(confirmacion()).toBeTruthy());
    expect(confirmacion().closest('.fixed').className).toContain('z-[220]');
    await atrasTocado();
    expect(onClose).not.toHaveBeenCalled(); expect(area.value).toBe('mi versión');
  });
});

describe('hoja de cierre', () => {
  const cierre = async () => {
    await montar();
    act(() => { sessions.useSessionStore.getState().startSession(RUTINA); });
    act(() => { sessions.useSessionStore.getState().toggleSetCompleted(1, 0); });
    click(await screen.findByRole('button', { name: 'Finalizar' }));
    return screen.findByRole('dialog', { name: 'Antes de guardar' });
  };
  const hoja = () => dialogo('Antes de guardar');

  it('el menú primero, después la hoja; la sesión sigue', async () => {
    await cierre();
    click(within(hoja()).getByRole('button', { name: 'Plantilla' }));
    await atrasTocado();
    expect(screen.queryByRole('menu')).toBeNull(); expect(hoja()).toBeTruthy();
    await atrasTocado();
    expect(hoja()).toBeNull();
    expect(sessions.useSessionStore.getState().session).toBeTruthy();
  });

  it('renombrando, «atrás» conserva el nombre escrito y no cierra la hoja', async () => {
    await cierre();
    click(within(hoja()).getByRole('button', { name: 'Editar nombre' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la sesión' }), { target: { value: 'Pierna fuerte' } });
    await atrasTocado();
    expect(screen.queryByRole('textbox', { name: 'Nombre de la sesión' })).toBeNull();
    expect(within(hoja()).getByRole('heading').textContent).toBe('Pierna fuerte');
  });

  it('mientras mira el Historial antes de descartar, «atrás» no hace nada', async () => {
    await cierre();
    vi.spyOn(db.history, 'where').mockReturnValue({ equals: () => ({ first: () => new Promise(() => {}) }) });
    click(within(hoja()).getByRole('button', { name: 'Descartar' }));
    await atrasTocado();
    expect(hoja()).toBeTruthy();
  });

  it('guardando, «atrás» no hace nada', async () => {
    await cierre();
    vi.spyOn(db, 'transaction').mockReturnValue(new Promise(() => {})); // el guardado queda en curso
    click(within(hoja()).getByRole('button', { name: 'GUARDAR' }));
    for (let i = 0; i < 2; i++) await atrasTocado();
    expect(hoja()).toBeTruthy();
    expect(within(hoja()).getByRole('button', { name: 'GUARDANDO…' }).disabled).toBe(true);
  });
});

describe('hojas del Historial', () => {
  it('Filtrar y Ejercicios se cierran sin salir del Historial', async () => {
    await montar();
    await irAHistorial();
    click(boton('Filtrar'));
    await atrasTocado();
    expect(dialogo('Filtrar')).toBeNull(); expect(enRutinas()).toBe(false);
    click(screen.getByRole('tab', { name: /Progreso/ }));
    click(screen.getByRole('button', { name: /Otros/ }));
    expect(dialogo('Ejercicios')).toBeTruthy();
    await atrasTocado();
    expect(dialogo('Ejercicios')).toBeNull(); expect(enRutinas()).toBe(false);
  });
});

describe('como hoy', () => {
  const recorre = async () => {
    await abrirDetalle();
    click(boton('Opciones de la sesión'));
    await cw.escape();
    expect(screen.queryByRole('button', { name: 'Borrar sesión' })).toBeNull(); expect(detalle()).toBeTruthy();
    await cw.escape();
    expect(detalle()).toBeNull();
  };

  it('sin CloseWatcher: Escape igual que antes', async () => {
    cw.quitar();
    await montar();
    await abrirDetalle();
    click(boton('Opciones de la sesión'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Borrar sesión' })).toBeNull(); expect(detalle()).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(detalle()).toBeNull();
  });

  it('diseño viejo: ningún watcher', async () => {
    await montar({ nuevo: false });
    click(tab('Historial'));
    expect(await watchers()).toBe(0); expect(atras()).toBe(false);
  });

  // Va al final: el fallo de creación deja la pieza apagada para el resto del archivo, como en la app hasta recargar.
  it('si crear el watcher falla, la app sigue como hoy', async () => {
    cw.quitar(); cw = instalarCloseWatcher({ falla: true });
    await montar();
    await recorre();
    expect(atras()).toBe(false);
  });
});
