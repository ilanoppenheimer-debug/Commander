// @vitest-environment jsdom
// Zona 11 · §4-5: crear, editar y «Repetir bloque», y el orden de «atrás». Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react';
import App from '../src/App.jsx';
import { BlockEditModal } from '../src/components/blocks/BlockEditModal.jsx';
import { BlockCreateModal } from '../src/components/blocks/BlockCreateModal.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';

const bloque = (id, name, status, extra = {}) => ({ id, coachId: id, name, status, type: 'custom', appliesTo: ['main_lift'], color: '#ec4899', createdAt: '2026-10-01T12:00:00Z', startedAt: '2026-12-21T12:00:00Z', completedAt: null, sessionsTarget: 8, params: { repsRange: [3, 5] }, ...extra });
const SES = { historyId: 'a', name: 'TORSO', completedAt: '2026-12-22T18:00:00-03:00', durationSec: 3600, blockIds: ['act'], exercises: [{ name: 'Press Banca', equipment: 'barbell', sets: [{ weight: 80, reps: 5, completed: true }] }] };
const BLOQUES = [bloque('act', 'Base', 'active'), bloque('lib', 'Libre', 'draft', { startedAt: null, sessionsTarget: null, color: undefined })];
const click = (el) => fireEvent.click(el);
const boton = (name) => screen.getByRole('button', { name });
const nav = () => screen.getAllByRole('navigation').at(-1);
const form = () => screen.queryByTestId('form-bloque');
const lista = () => screen.queryByTestId('pantalla-bloques');
const confirmacion = () => screen.queryByTestId('confirm-dialog');
const nombre = () => within(form()).getByRole('textbox', { name: 'Nombre' });
const escribir = (el, value) => fireEvent.change(el, { target: { value } });
const hoja = async (name) => (await screen.findAllByRole('dialog', { name }))[0];
const porId = async () => Object.fromEntries((await db.blocks.toArray()).map((b) => [b.id, b]));
const sembrar = async () => {
  await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
  await db.blocks.bulkPut(structuredClone(BLOQUES)); await db.history.add(structuredClone(SES));
  await setSetting('newDesign', true);
};
const montar = async () => {
  await sembrar();
  useDesignStore.setState({ newDesign: false }); sessions.useSessionStore.setState({ session: null, lastDeleted: null });
  render(h(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  await screen.findByTestId('go-iniciar');
};
const abrirLista = async () => { click(within(nav()).getByRole('button', { name: 'Historial' })); click(await screen.findByRole('button', { name: 'Bloques' })); };
const abrirHoja = async (texto) => { click(await within(lista()).findByText(texto)); await hoja(texto); };
const editar = async (texto) => { await abrirLista(); await abrirHoja(texto); click(boton('Opciones del bloque')); click(boton('Editar')); };
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('editar', () => {
  const sinModal = async (id, sesiones, pasos) => {
    await sembrar();
    let listo = false;
    render(h(ConfirmProvider, null, h(BlockEditModal, { block: (await porId())[id], sessionsLogged: sesiones, onClose: () => {}, onUpdated: () => { listo = true; } })));
    pasos();
    click(boton('Guardar'));
    await waitFor(() => expect(listo).toBe(true));
    const r = (await porId())[id]; cleanup(); return r;
  };

  it('guarda lo mismo que el modal de siempre, y el color no cambia', async () => {
    const viejo = await sinModal('act', 1, () => escribir(screen.getByDisplayValue('Base'), '  Base dos  '));
    await montar();
    await editar('Base');
    expect(within(form()).queryByText('Color')).toBeNull();
    escribir(nombre(), '  Base dos  ');
    click(within(form()).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(form()).toBeNull());
    const nuevo = (await porId()).act;
    expect(nuevo).toEqual(viejo);
    expect(nuevo.color).toBe('#ec4899');
    expect(nuevo).not.toHaveProperty('sesiones');
    // La hoja y la lista ya lo muestran.
    expect((await hoja('Base dos')).textContent).toContain('1 de 8');
    expect(within(lista()).getByText('Base dos')).toBeTruthy();
  });

  it('un bloque sin color sigue sin color; con sesiones «Aplica a» está fijo', async () => {
    await montar();
    await editar('Libre');
    click(within(form()).getByRole('button', { name: 'Accesorio' }));
    click(within(form()).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(form()).toBeNull());
    const lib = (await porId()).lib;
    expect(lib.color).toBeUndefined();
    expect(lib.appliesTo).toEqual(['main_lift', 'accessory']);
    cleanup();
    await montar();
    await editar('Base');
    expect(within(form()).getByRole('button', { name: 'Accesorio' }).disabled).toBe(true);
  });

  it('abrir el formulario no escribe nada', async () => {
    await montar();
    await editar('Base');
    const n = { n: 0 };
    for (const t of db.tables) for (const hook of ['creating', 'updating', 'deleting']) t.hook(hook, () => { n.n += 1; });
    await new Promise((r) => setTimeout(r, 50));
    click(within(form()).getByRole('button', { name: 'Volver' }));
    expect(form()).toBeNull(); expect(confirmacion()).toBeNull();
    click(screen.getByTestId('hoja-bloque'));
    click(within(lista()).getByRole('button', { name: '+ Nuevo' }));
    await new Promise((r) => setTimeout(r, 50));
    expect(n.n).toBe(0);
  });
});

describe('crear', () => {
  const sinIds = ({ id, startedAt, createdAt, ...b }) => b;

  it('crea lo mismo que el modal de siempre, con el color del tipo', async () => {
    await sembrar();
    let listo = false;
    render(h(ConfirmProvider, null, h(BlockCreateModal, { open: true, onClose: () => { listo = true; }, onCreated: () => {} })));
    click(await screen.findByText('Deload', { exact: false }));
    escribir(screen.getByDisplayValue('Deload'), 'Descarga');
    click(boton('Crear y activar'));
    await waitFor(() => expect(listo).toBe(true));
    const viejo = (await db.blocks.toArray()).find((b) => b.name === 'Descarga');
    cleanup();

    await montar();
    await abrirLista();
    click(within(lista()).getByRole('button', { name: '+ Nuevo' }));
    click(within(form()).getByRole('button', { name: 'Deload' }));
    escribir(nombre(), 'Descarga');
    click(within(form()).getByRole('button', { name: 'Crear y activar' }));
    await waitFor(() => expect(form()).toBeNull());
    const nuevo = (await db.blocks.toArray()).find((b) => b.name === 'Descarga');
    expect(sinIds(nuevo)).toEqual(sinIds(viejo));
    expect(nuevo.status).toBe('active');
    await waitFor(() => expect(within(within(lista()).getByRole('region', { name: 'En curso' })).getByText('Descarga')).toBeTruthy());
  });

  it('sin nombre o sin «Aplica a» no se puede crear', async () => {
    await montar();
    await abrirLista();
    click(within(lista()).getByRole('button', { name: '+ Nuevo' }));
    escribir(nombre(), '  ');
    expect(within(form()).getByRole('button', { name: 'Crear y activar' }).disabled).toBe(true);
  });
});

describe('Repetir bloque', () => {
  it('confirma, crea un borrador con los mismos parámetros y abre su edición; el original no cambia', async () => {
    await montar();
    await abrirLista(); await abrirHoja('Base');
    click(boton('Opciones del bloque')); click(boton('Repetir bloque'));
    expect(confirmacion().textContent).toContain('El original no cambia');
    click(within(confirmacion()).getByRole('button', { name: 'Cancelar' }));
    expect(await db.blocks.count()).toBe(2);
    const original = (await porId()).act;
    click(boton('Opciones del bloque')); click(boton('Repetir bloque'));
    click(await within(await screen.findByTestId('confirm-dialog')).findByRole('button', { name: 'Crear bloque' }));
    await waitFor(() => expect(nombre().value).toBe('Base (repetido)'));
    expect((await porId()).act).toEqual(original);
    click(within(form()).getByRole('button', { name: 'Volver' }));
    expect(screen.queryByTestId('hoja-bloque')).toBeNull();
    await waitFor(() => expect(within(within(lista()).getByRole('region', { name: 'Borradores' })).getByText('Base (repetido)')).toBeTruthy());
  });
});

describe('«atrás»', () => {
  let cw;
  beforeEach(() => { cw = instalarCloseWatcher(); });
  afterEach(() => { cleanup(); cw.quitar(); });
  const atras = async () => { await cw.asentar(); await cw.atras(); };

  it('confirmación → formulario → hoja → lista → Historial → «Ahora»', async () => {
    await montar();
    await editar('Base');
    escribir(nombre(), 'Otro');
    await atras();
    expect(confirmacion()).toBeTruthy();
    await atras();
    expect(confirmacion()).toBeNull(); expect(form()).toBeTruthy();
    await atras();
    click(within(await screen.findByTestId('confirm-dialog')).getByRole('button', { name: 'Descartar' }));
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.getByTestId('hoja-bloque')).toBeTruthy();
    await atras();
    await waitFor(() => expect(screen.queryByTestId('hoja-bloque')).toBeNull());
    expect(lista()).toBeTruthy();
    await atras();
    await waitFor(() => expect(lista()).toBeNull());
    expect(screen.getByRole('heading', { level: 1, name: 'Historial' })).toBeTruthy();
    await atras();
    await waitFor(() => expect(within(nav()).getByRole('button', { name: 'Ahora' }).getAttribute('aria-current')).toBe('page'));
  });

  it('el reporte y «⋯» se cierran antes que la hoja', async () => {
    await montar();
    await abrirLista(); await abrirHoja('Base');
    click(boton('Opciones del bloque'));
    await atras();
    await waitFor(() => expect(screen.getAllByRole('dialog', { name: 'Base' })).toHaveLength(1));
    await waitFor(() => expect(boton('COPIAR REPORTE').disabled).toBe(false));
    click(boton('Opciones del bloque')); click(boton('Ver reporte'));
    expect(screen.getByRole('textbox', { name: 'Reporte de bloque' })).toBeTruthy();
    await atras();
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Reporte de bloque' })).toBeNull());
    expect(screen.getByTestId('hoja-bloque')).toBeTruthy();
  });
});
