// @vitest-environment jsdom
// Zona 6, H4: el editor del diseño nuevo en pantalla y su conexión con la app. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import App from '../src/App.jsx';
import SessionEditorNew from '../src/components/history/SessionEditorNew.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import * as drive from '../src/services/googleDriveService.js';
import { saveExerciseMeta, getCompanion } from '../src/constants/exerciseMetadata.js';

vi.mock('../src/services/googleDriveService.js', async (orig) => ({ ...(await orig()), isSignedIn: vi.fn(async () => false), performDriveBackup: vi.fn(async () => {}) }));

const s = (id, extra) => ({ id, type: 'normal', weight: '55', reps: '6', rpe: '7', completed: true, ...extra });
const SESION = () => ({
  historyId: 'h1', name: 'TORSO', completedAt: '2026-12-22T18:40:00-03:00', durationSec: 4380, updatedAt: '2026-12-22T21:00:00.000Z',
  exercises: [
    { id: 'a', name: 'Press Banca', equipment: 'barbell', sets: [s('a1', { type: 'warmup', weight: '40' }), s('a2')] },
    { id: 'e', name: 'Bicicleta', equipment: 'machine', sets: [{ id: 'e1', seconds: '1200', companionValue: '142', completed: true }, { id: 'e2', seconds: '45', completed: true }] },
  ],
});

beforeEach(async () => {
  localStorage.clear?.();
  await Promise.all(db.tables.map((t) => t.clear()));
  saveExerciseMeta('Bicicleta', { measurement: 'time', companion: 'difficulty' });
  vi.clearAllMocks();
  drive.isSignedIn.mockResolvedValue(false);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const teclado = () => screen.getByRole('dialog', { name: 'Teclado' });
const enTeclado = (name) => within(teclado()).getByRole('button', { name });
const teclear = (texto) => [...texto].forEach((t) => click(enTeclado(t)));
const listo = () => click(enTeclado('Listo'));
const filas = () => screen.getAllByTestId('serie').map((e) => e.textContent);
const guardada = () => db.history.toCollection().first();
const guardarBtn = () => boton('GUARDAR');

const abrir = async (sesion = SESION()) => {
  const _id = await db.history.add(sesion);
  const fila = await db.history.get(_id);
  const cb = { onSaved: vi.fn(), onCancel: vi.fn() };
  render(h(ConfirmProvider, null, h(SessionEditorNew, { session: fila, history: [fila], customExercises: [], addCustomExercise: vi.fn(), removeCustomExercise: vi.fn(), ...cb })));
  await screen.findByRole('textbox', { name: 'Nombre de la sesión' });
  return { cb, fila };
};
const guardar = async (cb) => { click(guardarBtn()); await waitFor(() => expect(cb.onSaved).toHaveBeenCalled()); };

describe('editor en pantalla', () => {
  it('muestra la sesión y GUARDAR parte deshabilitado', async () => {
    await abrir();
    expect(screen.getByTestId('editor').textContent).toContain('EDITANDO');
    expect(filas()).toEqual(['W40 × 6@7', '55 × 6@7', '20:00142 bpm', '0:45']);
    expect(guardarBtn().disabled).toBe(true);
    expect(within(screen.getByTestId('editor')).queryByRole('button', { name: /Calculadora/ })).toBeNull();
  });

  it('KG → REPS → RPE → serie siguiente; la primera tecla reemplaza; sin discos ni fuerza', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 1 de Press Banca'));
    expect(within(teclado()).queryByRole('button', { name: 'Calculadora' })).toBeNull();
    expect(teclado().textContent).not.toContain('Primera serie');
    teclear('45'); click(enTeclado(/SIG/)); teclear('8'); click(enTeclado(/SIG/)); teclear('9'); click(enTeclado(/SIG/));
    expect(teclado().textContent).toContain('SERIE 2');
    listo();
    expect(filas()[0]).toBe('W45 × 8@9');
    await guardar(cb);
    expect((await guardada()).exercises[0].sets[0]).toEqual(s('a1', { type: 'warmup', weight: '45', reps: '8', rpe: '9' }));
  });

  it('el tipo se cambia en la letra, la serie se borra con la papelera y la nota se escribe', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 2 de Press Banca'));
    click(enTeclado(/Tipo de serie/));
    expect(enTeclado(/Tipo de serie/).getAttribute('aria-label')).not.toContain('Normal');
    click(enTeclado('Nota de la serie'));
    fireEvent.change(screen.getByPlaceholderText(/Notas, observaciones/), { target: { value: 'ojo' } });
    click(within(screen.getByRole('dialog', { name: 'Nota' })).getByRole('button', { name: 'GUARDAR' }));
    click(boton('Editar serie 1 de Press Banca')); click(enTeclado('Borrar serie'));
    await guardar(cb);
    const sets = (await guardada()).exercises[0].sets;
    expect(sets).toHaveLength(1);
    expect(sets[0]).toMatchObject({ id: 'a2', notes: 'ojo' });
    expect(sets[0].type).not.toBe('normal');
  });

  it('+ Serie copia la última, queda completada y abre el teclado', async () => {
    const { cb } = await abrir();
    click(boton('Agregar serie a Bicicleta'));
    expect(teclado().textContent).toContain('SERIE 3');
    listo();
    await guardar(cb);
    const nueva = (await guardada()).exercises[1].sets[2];
    expect(nueva).toMatchObject({ seconds: '45', completed: true });
    expect(nueva.id).not.toBe('e2');
  });

  it('tiempo: se abre en lo guardado; cambiar de lado sin anotar no borra; anotar reemplaza solo en esa serie', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 1 de Bicicleta'));
    expect(enTeclado('FC').getAttribute('aria-pressed')).toBe('true');
    expect(teclado().textContent).toContain('20:00');
    click(enTeclado('Dificultad')); click(enTeclado('FC')); listo();
    expect(guardarBtn().disabled).toBe(true);
    click(boton('Editar serie 1 de Bicicleta'));
    click(enTeclado('Dificultad')); click(enTeclado(/Alta/)); listo();
    await guardar(cb);
    const [a, b] = (await guardada()).exercises[1].sets;
    expect(a.companionValue).toBe('3'); expect(b).toEqual({ id: 'e2', seconds: '45', completed: true });
    expect(getCompanion('Bicicleta')).toBe('difficulty');
  });

  it('tiempo: se escribe mm:ss y se guarda en segundos; FC fuera de rango no se guarda', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 2 de Bicicleta'));
    expect(enTeclado('Dificultad').getAttribute('aria-pressed')).toBe('true'); // nada guardado: lo que usa el ejercicio
    teclear('130');
    expect(teclado().textContent).toContain('1:30');
    click(enTeclado('+15'));
    click(enTeclado('FC')); teclear('14');
    expect(within(teclado()).getByRole('alert').textContent).toContain('30');
    listo();
    await guardar(cb);
    expect((await guardada()).exercises[1].sets[1]).toEqual({ id: 'e2', seconds: '105', completed: true });
  });

  const bici = () => screen.getByRole('button', { name: 'Editar serie 2 de Bicicleta' });
  const borrar = () => { fireEvent.pointerDown(enTeclado('Borrar')); fireEvent.pointerUp(enTeclado('Borrar')); };
  const caja = () => teclado().querySelector('[data-field=seconds] [data-value]').textContent;

  it('tiempo: hasta 180:00; la cifra que pasa el tope se ignora y +5/+15 no lo pasan', async () => {
    const { cb } = await abrir();
    click(bici());
    teclear('18001'); expect(caja()).toBe('18:00'); // 180:01 no entra
    borrar(); borrar(); borrar(); borrar();
    teclear('17959'); expect(caja()).toBe('179:59');
    click(enTeclado('+15')); expect(caja()).toBe('180:00');
    click(enTeclado('+5')); expect(caja()).toBe('180:00');
    borrar(); expect(caja()).toBe('18:00');
    teclear('0'); expect(caja()).toBe('180:00');
    teclear('0'); expect(caja()).toBe('180:00'); // sexta cifra
    listo(); await guardar(cb);
    expect((await guardada()).exercises[1].sets[1].seconds).toBe('10800');
  });

  for (const [cifras, segundos] of [['130', '90'], ['90', '90'], ['199', '159'], ['9959', '5999'], ['9999', '6039']]) {
    it(`tiempo: hasta 99:59 se guarda como antes (${cifras} → ${segundos} s)`, async () => {
      const { cb } = await abrir();
      click(bici()); teclear(cifras); listo(); await guardar(cb);
      expect((await guardada()).exercises[1].sets[1].seconds).toBe(segundos);
    });
  }

  it('tiempo: borrar sobre algo muy pasado del tope no deja otro valor pasado', async () => {
    const vieja = SESION(); vieja.exercises[1].sets[1].seconds = '120000'; // 2000:00
    await abrir(vieja);
    click(bici()); expect(caja()).toBe('2000:00');
    borrar(); expect(caja()).toBe('20:00'); // «20000» = 200:00 todavía pasa: cae otra cifra
  });

  it('tiempo: lo guardado sobre el tope se muestra tal cual y abrirlo no lo cambia', async () => {
    const vieja = SESION(); vieja.exercises[1].sets[1].seconds = '12000';
    const { cb } = await abrir(vieja);
    click(bici()); expect(caja()).toBe('200:00');
    listo(); expect(guardarBtn().disabled).toBe(true);
    click(bici()); click(enTeclado('+5')); click(enTeclado('+15')); expect(caja()).toBe('200:00'); // sumar no lo recorta ni lo sube
    click(enTeclado('−15')); expect(caja()).toBe('199:45');
    borrar(); expect(caja()).toBe('20:34'); // quita una cifra, como siempre: «1994» = 19:94
    listo(); await guardar(cb);
    expect((await guardada()).exercises[1].sets[1].seconds).toBe('1234');
  });

  it('tiempo: FC vacía la quita; escribirla y borrarla sobre una dificultad la conserva', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 1 de Bicicleta')); click(within(teclado()).getByText('BPM').closest('button')); click(enTeclado('Borrar'));
    fireEvent.pointerDown(enTeclado('Borrar')); fireEvent.pointerUp(enTeclado('Borrar'));
    fireEvent.pointerDown(enTeclado('Borrar')); fireEvent.pointerUp(enTeclado('Borrar'));
    fireEvent.pointerDown(enTeclado('Borrar')); fireEvent.pointerUp(enTeclado('Borrar'));
    listo();
    click(boton('Editar serie 2 de Bicicleta')); click(enTeclado(/Media/)); listo();
    await guardar(cb);
    const [a, b] = (await guardada()).exercises[1].sets;
    expect(a.companionValue).toBe(''); expect(b.companionValue).toBe('2');
  });

  it('escribir FC sobre una dificultad y borrarla deja la dificultad', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 2 de Bicicleta')); click(enTeclado(/Media/)); listo();
    await guardar(cb);
    cleanup();
    const fila = await guardada();
    const otro = { onSaved: vi.fn(), onCancel: vi.fn() };
    render(h(ConfirmProvider, null, h(SessionEditorNew, { session: fila, history: [fila], customExercises: [], ...otro })));
    await screen.findByRole('textbox', { name: 'Nombre de la sesión' });
    click(boton('Editar serie 2 de Bicicleta')); click(enTeclado('FC')); teclear('142');
    for (let i = 0; i < 3; i++) { fireEvent.pointerDown(enTeclado('Borrar')); fireEvent.pointerUp(enTeclado('Borrar')); }
    listo();
    expect(filas()[3]).toBe('0:45Media');
    expect(guardarBtn().disabled).toBe(true);
  });

  it('nombre, implemento, nota, quitar, agregar y cambiar ejercicio', async () => {
    const { cb } = await abrir();
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la sesión' }), { target: { value: 'TORSO B' } });
    click(boton('Opciones de Press Banca')); click(boton('Implemento')); click(boton('Smith'));
    click(boton('Opciones de Press Banca')); click(boton('Nota'));
    fireEvent.change(screen.getByPlaceholderText(/Notas, observaciones/), { target: { value: 'pausa' } }); click(within(screen.getByRole('dialog', { name: 'Nota' })).getByRole('button', { name: 'GUARDAR' }));
    click(boton('Opciones de Bicicleta')); click(boton('Quitar ejercicio'));
    await guardar(cb);
    const fila = await guardada();
    expect(fila.name).toBe('TORSO B');
    expect(fila.exercises).toHaveLength(1);
    expect(fila.exercises[0]).toMatchObject({ equipment: 'smith', exerciseNotes: 'pausa' });
  });

  it('+ Ejercicio y Cambiar ejercicio pasan por el selector', async () => {
    const { cb } = await abrir();
    const elegidos = [];
    const elegir = async () => {
      fireEvent.change(await screen.findByRole('textbox', { name: 'Buscar ejercicio' }), { target: { value: 'Sentadilla' } });
      const titulo = screen.getByRole('heading', { name: 'EJERCICIO' });
      const fila = await waitFor(() => { const f = screen.queryAllByTestId('ejercicio')[0]; if (!f) throw new Error('sin filas'); return f; });
      elegidos.push(fila.querySelector('.font-medium').textContent);
      click(fila.querySelector('button'));
      await waitFor(() => expect(titulo.isConnected).toBe(false));
    };
    click(boton('+ Ejercicio')); await elegir();
    click(boton('Opciones de Press Banca')); click(boton('Cambiar ejercicio')); await elegir();
    await guardar(cb);
    const ex = (await guardada()).exercises;
    expect(ex.map((e) => e.name)).toEqual([elegidos[1], 'Bicicleta', elegidos[0]]);
    expect(ex[0].replacedFrom).toEqual({ name: 'Press Banca', equipment: 'barbell', tag: null });
  });

  it('doble toque: un solo guardado y un solo respaldo', async () => {
    const { cb } = await abrir();
    click(boton('Editar serie 2 de Press Banca')); teclear('60'); listo();
    const b = guardarBtn();
    await act(async () => { b.click(); b.click(); });
    await waitFor(() => expect(cb.onSaved).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 50));
    expect(cb.onSaved).toHaveBeenCalledTimes(1);
    expect(await db.backups.count()).toBe(1);
  });

  it.each([
    ['cambió en otra ventana', (id) => db.history.update(id, { name: 'otra' }), /cambió en otra ventana/],
    ['se borró', (id) => db.history.delete(id), /se borró/],
  ])('si %s: avisa y el borrador sigue abierto', async (_, hacer, texto) => {
    const { cb, fila } = await abrir();
    click(boton('Editar serie 2 de Press Banca')); teclear('60'); listo();
    await hacer(fila._id);
    click(guardarBtn());
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(texto));
    expect(filas()[1]).toBe('60 × 6@7');
    expect(cb.onSaved).not.toHaveBeenCalled();
    expect(guardarBtn().disabled).toBe(false);
    expect(cb.onCancel).not.toHaveBeenCalled();
  });

  it('Cancelar: sin cambios sale; con cambios pregunta', async () => {
    const { cb } = await abrir();
    click(boton('Cancelar'));
    await waitFor(() => expect(cb.onCancel).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la sesión' }), { target: { value: 'x' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    const pregunta = await screen.findByTestId('confirm-dialog');
    expect(pregunta.textContent).toContain('¿Descartar los cambios?');
    await act(async () => { click(within(pregunta).getByRole('button', { name: 'Descartar' })); });
    await waitFor(() => expect(cb.onCancel).toHaveBeenCalledTimes(2));
    expect((await guardada()).name).toBe('TORSO');
  });
});

describe('si la lectura falla', () => {
  const montar = async () => {
    const _id = await db.history.add(SESION());
    const fila = await db.history.get(_id);
    const cb = { onSaved: vi.fn(), onCancel: vi.fn() };
    const pintar = () => render(h(ConfirmProvider, null, h(SessionEditorNew, { session: fila, history: [fila], customExercises: [], ...cb })));
    return { cb, fila, pintar };
  };

  it('al abrir: avisa, no deja guardar y Cancelar cierra sin volver a leer', async () => {
    const { cb, fila, pintar } = await montar();
    const get = vi.spyOn(db.history, 'get').mockRejectedValue(new Error('rota'));
    pintar();
    expect((await screen.findByRole('alert')).textContent).toContain('No se pudo abrir la sesión');
    expect(guardarBtn().disabled).toBe(true);
    click(boton('Cancelar'));
    await waitFor(() => expect(cb.onCancel).toHaveBeenCalledWith(fila));
    expect(get).toHaveBeenCalledTimes(1);
    get.mockRestore();
  });

  it('al cancelar: cierra igual, con la fila que se había abierto', async () => {
    const { cb, fila, pintar } = await montar();
    pintar();
    await screen.findByRole('textbox', { name: 'Nombre de la sesión' });
    const get = vi.spyOn(db.history, 'get').mockRejectedValue(new Error('rota'));
    click(boton('Cancelar'));
    await waitFor(() => expect(cb.onCancel).toHaveBeenCalledWith(fila));
    get.mockRestore();
  });
});

describe('en la app', () => {
  const montar = async ({ nuevo = true, sesion = null } = {}) => {
    await db.history.add(SESION());
    await setSetting('newDesign', nuevo); await setSetting('activeTab', 'history');
    sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: sesion, hydrated: false, lastDeleted: null });
    render(h(App));
    await screen.findByRole('heading', { name: 'Historial' }, { timeout: 10000 }).catch(() => null);
    if (sesion && nuevo) click(await screen.findByRole('button', { name: 'Historial' })); // con sesión en curso se entra a ella
  };
  const editar = async () => {
    click((await screen.findAllByTestId('sesion', {}, { timeout: 10000 }))[0]);
    click(await screen.findByRole('button', { name: 'Editar' }));
    await screen.findByRole('textbox', { name: 'Nombre de la sesión' });
  };
  const renombrarYGuardar = async (nombre) => {
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la sesión' }), { target: { value: nombre } });
    click(guardarBtn());
    await screen.findByRole('button', { name: 'Deshacer' });
  };

  it('guardar vuelve al detalle con lo nuevo; «Deshacer» repone la fila', async () => {
    await montar();
    const antes = await guardada();
    await editar(); await renombrarYGuardar('NUEVO');
    expect(screen.getByRole('dialog', { name: 'NUEVO' })).toBeTruthy();
    click(boton('Deshacer'));
    await screen.findByText('Edición deshecha');
    expect(await guardada()).toEqual(antes);
    expect(screen.getByRole('dialog', { name: 'TORSO' })).toBeTruthy();
  });

  it('dura 10 s y ningún otro aviso lo tapa; el que llega se muestra después', async () => {
    drive.isSignedIn.mockResolvedValue(true);
    drive.performDriveBackup.mockRejectedValue(new Error('sin red'));
    await montar(); await editar();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la sesión' }), { target: { value: 'N' } });
    await act(async () => { click(guardarBtn()); });
    for (let i = 0; i < 2000 && !screen.queryByRole('button', { name: 'Deshacer' }); i++) await act(async () => { await new Promise((r) => setImmediate(r)); });
    expect(boton('Deshacer')).toBeTruthy();
    await act(async () => { await new Promise((r) => setImmediate(r)); });
    await act(async () => { await vi.advanceTimersByTimeAsync(9000); });
    expect(boton('Deshacer')).toBeTruthy();
    expect(screen.queryByText(/sin red/)).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
    expect(screen.getByText(/sin red/)).toBeTruthy();
    expect((await guardada()).name).toBe('N');
  });

  it('Drive colgado: ni el guardado ni «Deshacer» lo esperan', async () => {
    drive.isSignedIn.mockResolvedValue(true);
    drive.performDriveBackup.mockReturnValue(new Promise(() => {}));
    await montar(); await editar(); await renombrarYGuardar('N');
    click(boton('Deshacer'));
    await screen.findByText('Edición deshecha');
    expect((await guardada()).name).toBe('TORSO');
  });

  it('con otra sesión en curso, editar no la toca', async () => {
    const enCurso = { id: 'session-1', name: 'EN CURSO', startTime: Date.now(), exercises: [] };
    await montar({ sesion: structuredClone(enCurso) });
    const antes = sessions.useSessionStore.getState().session;
    await editar();
    click(boton('Editar serie 2 de Press Banca')); teclear('60'); listo();
    click(guardarBtn());
    await screen.findByRole('button', { name: 'Deshacer' });
    expect(sessions.useSessionStore.getState().session).toBe(antes);
  });

  it('con el diseño viejo sigue el editor de antes', async () => {
    await montar({ nuevo: false });
    click(await screen.findByText('TORSO', {}, { timeout: 10000 }));
    click(await screen.findByRole('button', { name: /Editar/ }));
    expect(await screen.findByRole('button', { name: /Guardar cambios/ })).toBeTruthy();
    expect(screen.queryByTestId('editor')).toBeNull();
  });
});
