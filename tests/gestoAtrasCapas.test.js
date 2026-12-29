// @vitest-environment jsdom
// «Atrás», segundo corte: teclados, nota, selector y crear ejercicio, Ajustes y lo de dentro, plantillas y bloques.
// jsdom no trae CloseWatcher: se usa un doble (helpers/closeWatcherFalso). Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act, within } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import { routineMd, exBlock } from './fixtures/builders.js';
import App from '../src/App.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { CustomNumPadNew } from '../src/components/session-new/CustomNumPadNew.jsx';
import { SecondsNumPad } from '../src/components/keypad/SecondsNumPad.jsx';
import { NoteModal } from '../src/components/session/NoteModal.jsx';
import { TagPicker } from '../src/components/blocks/TagPicker.jsx';
import { BlockEditModal } from '../src/components/blocks/BlockEditModal.jsx';
import { BlockCreateModal } from '../src/components/blocks/BlockCreateModal.jsx';
import { BlockReportModal } from '../src/components/blocks/BlockReportModal.jsx';
import { UpdateRoutineModal } from '../src/components/routineUpdate/UpdateRoutineModal.jsx';
import CreateExerciseModal from '../src/components/modals/CreateExerciseModal.jsx';
import ExerciseSelectorModal from '../src/components/modals/ExerciseSelectorModal.jsx';
import RoutineImportWizard from '../src/components/import/RoutineImportWizard.jsx';
import StrongImportWizard from '../src/components/import/StrongImportWizard.jsx';
import * as importer from '../src/services/strongImporter/importer.js';
import * as routineUpdate from '../src/utils/routineUpdate.js';
import * as blocks from '../src/db/blocks.js';
import * as backup from '../src/services/backupService.js';

vi.mock('../src/services/googleDriveService', async (io) => ({ ...(await io()), isSignedIn: async () => false, performDriveBackup: async () => {} }));

let cw;
beforeEach(async () => {
  URL.createObjectURL ??= () => 'blob:x'; // el audio del descanso
  cw = instalarCloseWatcher();
  localStorage.clear();
  useDesignStore.setState({ newDesign: true });
  sessions.cancelPendingSessionPersist();
  sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null, closeMemory: {} });
  await Promise.all(db.tables.map((t) => t.clear()));
});
afterEach(() => { cleanup(); cw.quitar(); useDesignStore.setState({ newDesign: false }); vi.restoreAllMocks(); });

const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const escribir = (el, value) => fireEvent.change(el, { target: { value } });
const confirmacion = () => screen.queryByTestId('confirm-dialog');
const atras = () => cw.atras();
const watchers = async () => { await cw.asentar(); return cw.vivos.length; };
const pintar = (C, props) => render(h(ConfirmProvider, null, h(C, props)));
const pregunta = async (titulo) => { await waitFor(() => expect(confirmacion()).toBeTruthy()); expect(confirmacion().textContent).toContain(titulo); };
const descartar = async () => { click(boton('Descartar')); await waitFor(() => expect(confirmacion()).toBeNull()); };
// Con la pregunta a la vista, «atrás» la cancela.
const seQueda = async (onClose) => { await atras(); expect(confirmacion()).toBeNull(); expect(onClose).not.toHaveBeenCalled(); };
// Sin cambios: cierra sin preguntar.
const cierraSinPreguntar = async (onClose) => { expect(await atras()).toBe(true); await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1)); expect(confirmacion()).toBeNull(); };

describe('teclados: su ✕, sin preguntar', () => {
  const props = (onClose) => ({ open: true, set: { id: 's', weight: '60', reps: '5', rpe: '' }, exerciseName: 'Press Banca', equipment: 'barbell', activeField: 'weight', setIndex: 1, onChange: () => {}, onClose, onNext: () => {}, onSwitchField: () => {}, onSaveIncrement: () => {} });
  const abrirSelector = async () => {
    const mas = document.querySelector('[role="dialog"] button') && screen.getAllByRole('button').find((b) => /^\+/.test(b.textContent));
    fireEvent.mouseDown(mas); await act(() => new Promise((r) => setTimeout(r, 550))); fireEvent.mouseUp(mas);
  };
  const dialogos = () => screen.queryAllByRole('dialog').length;

  it('peso: primero el selector de incrementos, después el teclado; Escape igual, de a una', async () => {
    const onClose = vi.fn();
    pintar(CustomNumPadNew, props(onClose));
    await abrirSelector(); expect(dialogos()).toBe(2);
    await atras(); expect(dialogos()).toBe(1); expect(onClose).not.toHaveBeenCalled();
    await abrirSelector(); await cw.escape(); expect(dialogos()).toBe(1); expect(onClose).not.toHaveBeenCalled();
    await cw.escape(); expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('tiempo: cierra, con algo tecleado y sin guardar', async () => {
    const onClose = vi.fn(); const onSave = vi.fn();
    pintar(SecondsNumPad, { open: true, onClose, onSave, initialValue: '', setIndex: 1 });
    click(boton('4'));
    await cierraSinPreguntar(onClose); expect(onSave).not.toHaveBeenCalled();
  });
});

describe('nota', () => {
  const montar = () => { const p = { open: true, initialText: 'Agarre medio', onClose: vi.fn(), onSave: vi.fn() }; pintar(NoteModal, p); return p; };
  it('sin cambios cierra; cambiada pregunta, «atrás» sobre la pregunta la conserva y Descartar cierra sin guardar', async () => {
    let p = montar(); await cierraSinPreguntar(p.onClose); cleanup();
    p = montar();
    const texto = screen.getByRole('textbox');
    escribir(texto, 'Agarre cerrado');
    await atras(); await pregunta('¿Descartar los cambios?');
    await seQueda(p.onClose); expect(texto.value).toBe('Agarre cerrado');
    await atras(); await descartar();
    expect(p.onClose).toHaveBeenCalledTimes(1); expect(p.onSave).not.toHaveBeenCalled();
  });
});

describe('selector y crear ejercicio', () => {
  const selector = () => { const onClose = vi.fn(); pintar(ExerciseSelectorModal, { onClose, onSelect: () => {}, customExercises: [], addCustomExercise: () => {}, removeCustomExercise: () => {}, history: [] }); return onClose; };
  const nuevo = () => screen.queryByText('Nuevo ejercicio');

  it('crear sin nada escrito cierra solo crear; después, el selector', async () => {
    const onClose = selector();
    click(boton(/Crear/)); expect(nuevo()).toBeTruthy();
    await atras(); await waitFor(() => expect(nuevo()).toBeNull()); expect(onClose).not.toHaveBeenCalled(); expect(confirmacion()).toBeNull();
    await cierraSinPreguntar(onClose);
  });

  it('crear con algo escrito pregunta', async () => {
    const onClose = selector();
    click(boton(/Crear/));
    const nombre = screen.getByPlaceholderText(/Remo con Cable/);
    escribir(nombre, 'Remo Inventado');
    await atras(); await pregunta('¿Descartar el ejercicio?');
    await seQueda(onClose); expect(nombre.value).toBe('Remo Inventado');
    await atras(); await descartar();
    await waitFor(() => expect(nuevo()).toBeNull()); expect(onClose).not.toHaveBeenCalled();
  });

  it('editar: sin cambios cierra; en la confirmación del renombrado, «atrás» es Cancelar', async () => {
    const p = { existingName: 'Remo Inventado', allExerciseNames: ['Remo Inventado'], customExerciseNames: ['Remo Inventado'], onSave: vi.fn(), onClose: vi.fn() };
    await db.customExercises.add({ name: 'Remo Inventado' });
    pintar(CreateExerciseModal, p);
    await cierraSinPreguntar(p.onClose); cleanup(); p.onClose.mockClear();
    pintar(CreateExerciseModal, p);
    escribir(screen.getByPlaceholderText(/Remo con Cable/), 'Remo Inventado B');
    click(boton('Espalda'));
    click(boton('Continuar'));
    await screen.findByRole('heading', { name: 'Confirmar renombrado' });
    await atras();
    expect(screen.queryByRole('heading', { name: 'Confirmar renombrado' })).toBeNull();
    expect(p.onClose).not.toHaveBeenCalled(); expect(p.onSave).not.toHaveBeenCalled();
  });

  it('«Tipo» (medición) se cierra solo', async () => {
    const onClose = vi.fn();
    pintar(TagPicker, { value: 'main', onChange: () => {}, onClose });
    await cw.escape(); expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('bloques y actualizar plantilla', () => {
  const BLOQUE = { id: 'b1', name: 'Bloque Inventado', type: 'peaking', status: 'active', appliesTo: ['main'], color: '#f59e0b', sessionsTarget: 10, params: {} };

  it('editar bloque: sin cambios cierra; cambiado pregunta', async () => {
    let onClose = vi.fn(); pintar(BlockEditModal, { block: BLOQUE, onClose });
    await cierraSinPreguntar(onClose); cleanup();
    onClose = vi.fn(); pintar(BlockEditModal, { block: BLOQUE, onClose });
    escribir(screen.getByDisplayValue('Bloque Inventado'), 'Otro nombre');
    await atras(); await pregunta('¿Descartar los cambios?'); await seQueda(onClose);
  });

  it('editar bloque guardando: «atrás» no hace nada', async () => {
    vi.spyOn(blocks, 'upsertBlock').mockReturnValue(new Promise(() => {}));
    const onClose = vi.fn(); pintar(BlockEditModal, { block: BLOQUE, onClose });
    click(boton(/Guardar/));
    expect(await atras()).toBe(true); expect(onClose).not.toHaveBeenCalled(); expect(confirmacion()).toBeNull();
    expect(await watchers()).toBe(1); // sigue registrado
  });

  it('crear bloque: tal como se abre cierra; con algo cambiado pregunta', async () => {
    let onClose = vi.fn(); pintar(BlockCreateModal, { open: true, onClose });
    await cierraSinPreguntar(onClose); cleanup();
    onClose = vi.fn(); pintar(BlockCreateModal, { open: true, onClose });
    escribir(screen.getAllByRole('textbox')[0], 'Bloque de prueba');
    await atras(); await pregunta('¿Descartar el bloque?'); await seQueda(onClose);
  });

  it('reporte de bloque: sin editar cierra; editado pregunta', async () => {
    let onClose = vi.fn(); pintar(BlockReportModal, { block: BLOQUE, onClose });
    await screen.findByRole('textbox'); await cierraSinPreguntar(onClose); cleanup();
    onClose = vi.fn(); pintar(BlockReportModal, { block: BLOQUE, onClose });
    escribir(await screen.findByRole('textbox'), 'texto propio');
    await atras(); await pregunta('¿Descartar los cambios?'); await seQueda(onClose);
  });

  it('actualizar plantilla: cierra; actualizando, nada', async () => {
    const rutina = { id: 'r1', name: 'PIERNA', exercises: [] };
    const props = () => ({ open: true, onClose: vi.fn(), routine: rutina, session: { exercises: [] } });
    let p = props(); pintar(UpdateRoutineModal, p); await cierraSinPreguntar(p.onClose); cleanup();
    vi.spyOn(routineUpdate, 'diffRoutineVsSession').mockReturnValue([{ type: 'add_exercise', exercise: { name: 'Remo' }, sets: [] }]);
    vi.spyOn(routineUpdate, 'updateRoutineFromSession').mockReturnValue(new Promise(() => {}));
    p = props(); pintar(UpdateRoutineModal, p);
    click(screen.getAllByRole('button').find((b) => /Aplicar/.test(b.textContent)));
    expect(await atras()).toBe(true); expect(p.onClose).not.toHaveBeenCalled();
  });
});

describe('importar', () => {
  const MD = () => routineMd([exBlock('Press Banca', [['top', '80', '5', '8', '180s']])]);

  it('plantilla: cuadro vacío cierra; con la rutina pegada pregunta', async () => {
    let onClose = vi.fn(); pintar(RoutineImportWizard, { onClose });
    await cierraSinPreguntar(onClose); cleanup();
    onClose = vi.fn(); pintar(RoutineImportWizard, { onClose });
    escribir(screen.getByRole('textbox'), MD());
    await atras(); await pregunta('¿Descartar la rutina pegada?'); await seQueda(onClose);
  });

  const CSV = [
    ['Workout #', 'Date', 'Workout Name', 'Duration (sec)', 'Exercise Name', 'Set Order', 'Weight (kg)', 'Reps', 'RPE', 'Distance (meters)', 'Seconds', 'Notes', 'Workout Notes'],
    ['1', '2026-01-05 10:00:00', 'Inventada', '3600', 'Zzz Movement', '1', '50', '5', '8', '', '', '', ''],
  ].map((f) => f.join(';')).join('\n');
  const subir = async () => {
    const file = new File([CSV], 'strong.csv', { type: 'text/csv' });
    file.text ??= async () => CSV;
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } });
    await screen.findByText('Ejercicios no reconocidos');
  };

  it('Strong: sin decisiones cierra; decidido pregunta; importando, nada', async () => {
    let onClose = vi.fn(); pintar(StrongImportWizard, { onClose });
    await subir(); await cierraSinPreguntar(onClose); cleanup();
    onClose = vi.fn(); pintar(StrongImportWizard, { onClose });
    await subir();
    click(boton('Ignorar'));
    await atras(); await pregunta('¿Descartar la importación?'); await seQueda(onClose);
    vi.spyOn(importer, 'importToDexie').mockReturnValue(new Promise(() => {}));
    for (let i = 0; i < 3 && !screen.queryByRole('button', { name: /^Importar/ }); i++) {
      click(screen.getByRole('button', { name: /Siguiente|Continuar/ })); await cw.asentar();
    }
    click(screen.getByRole('button', { name: /^Importar/ }));
    for (let i = 0; i < 2; i++) { expect(await atras()).toBe(true); expect(confirmacion()).toBeNull(); }
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('en la app', () => {
  const enAhora = () => screen.getByRole('button', { name: 'Ahora' }).getAttribute('aria-current') === 'page';
  const montar = async () => {
    await setSetting('newDesign', true);
    render(h(App));
    await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
    await screen.findByTestId('go-iniciar');
  };
  const PLANTILLA = () => db.routines.add({ id: 'r1', name: 'PIERNA', lastPerformed: null, archived: false, exercises: [{ id: 1, name: 'Sentadilla', equipment: 'barbell', sets: [{ id: 's1', weight: 100, reps: 5 }] }] });
  const opciones = async () => {
    if (!screen.queryByRole('dialog', { name: 'Iniciar' })) click(screen.getByRole('button', { name: /^Iniciar entrenamiento/ }));
    if (!screen.queryByRole('button', { name: 'Opciones de PIERNA' })) click(await screen.findByRole('button', { name: /^Plantillas \(/ }));
    click(await screen.findByRole('button', { name: 'Opciones de PIERNA' }));
  };

  it('menú ⋯ y renombrar: cierra; con el nombre cambiado pregunta', async () => {
    await PLANTILLA(); await montar();
    await opciones(); expect(screen.getByRole('menu')).toBeTruthy();
    await atras(); expect(screen.queryByRole('menu')).toBeNull();
    const campo = () => screen.queryByRole('textbox', { name: 'Nombre de la plantilla' });
    await opciones(); click(screen.getByRole('menuitem', { name: 'Cambiar nombre' }));
    await atras(); expect(campo()).toBeNull(); expect(confirmacion()).toBeNull();
    await opciones(); click(screen.getByRole('menuitem', { name: 'Cambiar nombre' }));
    escribir(campo(), 'PIERNA B');
    await atras(); await pregunta('¿Descartar los cambios?');
    await atras(); expect(campo().value).toBe('PIERNA B');
    await atras(); await descartar();
    await waitFor(() => expect(campo()).toBeNull()); expect(screen.getByText('PIERNA')).toBeTruthy();
  });

  it('borrar plantilla: «atrás» es Cancelar', async () => {
    await PLANTILLA(); await montar();
    await opciones(); click(screen.getByRole('menuitem', { name: 'Borrar' }));
    await screen.findByRole('button', { name: 'Confirmar' });
    await atras();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).toBeNull(); expect(screen.getByText('PIERNA')).toBeTruthy();
  });

  const ajustes = async () => { click(screen.getByTitle('Ajustes')); await screen.findByRole('dialog', { name: 'Ajustes' }); };
  const enAjustes = () => !!screen.queryByRole('dialog', { name: 'Ajustes' });

  it('Ajustes: los registros primero, después Ajustes', async () => {
    await montar(); await ajustes();
    click(boton('Más')); click(await screen.findByRole('button', { name: 'Diagnóstico' }));
    click(await screen.findByRole('button', { name: /^Ver/ }));
    const visor = () => screen.queryByRole('button', { name: 'warn' });
    await waitFor(() => expect(visor()).toBeTruthy());
    await atras(); expect(visor()).toBeNull(); expect(screen.getByRole('dialog', { name: 'Diagnóstico' })).toBeTruthy();
    await atras(); expect(screen.queryByRole('dialog', { name: 'Diagnóstico' })).toBeNull();
    await atras(); expect(screen.queryByRole('dialog', { name: 'Más' })).toBeNull(); expect(enAjustes()).toBe(true);
    await atras(); await waitFor(() => expect(enAjustes()).toBe(false)); expect(enAhora()).toBe(true);
    expect(await watchers()).toBe(0);
  });

  it('restaurando un respaldo, «atrás» no cierra Ajustes', async () => {
    await db.backups.add({ createdAt: '2026-12-20T10:00:00-03:00', trigger: 'manual', version: 1, data: { history: [], routines: [] } });
    await montar(); await ajustes();
    vi.spyOn(backup, 'createAutoBackup').mockReturnValue(new Promise(() => {})); // después de arrancar: las migraciones también copian
    click(boton('Restaurar')); click(await screen.findByRole('radio', { name: 'Este teléfono' }));
    const restaurar = () => within(screen.getByTestId('auto-backups')).getAllByRole('button', { name: /Manual/ })[0];
    await waitFor(() => expect(restaurar()).toBeTruthy());
    click(restaurar());
    await pregunta('¿Restaurar este respaldo?');
    await atras(); expect(confirmacion()).toBeNull(); // «atrás» es Cancelar
    click(restaurar()); await pregunta('¿Restaurar este respaldo?');
    click(within(confirmacion()).getByRole('button', { name: 'Restaurar' }));
    await waitFor(() => expect(backup.createAutoBackup).toHaveBeenCalled());
    for (let i = 0; i < 2; i++) expect(await atras()).toBe(true);
    expect(enAjustes()).toBe(true);
  });

  it('fin del descanso fuera de la sesión: «atrás» apaga la alerta antes de cambiar de pestaña', async () => {
    await montar();
    const rutina = { name: 'PIERNA', exercises: [{ id: 1, name: 'Sentadilla', equipment: 'barbell', sets: [{ id: 's1', weight: 100, reps: 5, completed: false }] }] };
    await act(async () => { sessions.useSessionStore.getState().startSession(rutina); });
    click(screen.getByRole('button', { name: /^Progreso$/i }));
    act(() => { window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', { detail: { seconds: 1 } })); });
    await screen.findByRole('alertdialog', { name: 'Descanso terminado' }, { timeout: 4000 });
    await atras();
    expect(screen.queryByRole('alertdialog', { name: 'Descanso terminado' })).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Progreso' })).toBeTruthy();
  }, 15000);
});
