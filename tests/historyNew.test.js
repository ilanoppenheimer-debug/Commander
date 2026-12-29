// @vitest-environment jsdom
// Zona 6 · H2: sesiones y filtros del Historial en el diseño nuevo.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react';
import App from '../src/App.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import { saveExerciseMeta } from '../src/constants/exerciseMetadata.js';
import { plano, coincide, filtrarSesiones, agrupar, fechaFila, favoritosDe1RM } from '../src/utils/historyView.js';

const AHORA = new Date('2026-12-23T12:00:00-03:00').getTime(); // miércoles
const ses = (id, dia, name, extra = {}) => ({ historyId: id, name, completedAt: `${dia}T18:40:00-03:00`, durationSec: 4380, blockIds: ['b1'], exercises: [{ name: 'Sentadilla', equipment: 'barbell', sets: [{ weight: 100, reps: 5, completed: true }] }], ...extra });
const H = [
  ses('a', '2026-12-22', 'TORSO', { exercises: [{ name: 'Press Banca', equipment: 'barbell', sets: [] }] }),
  ses('b', '2026-12-21', 'LEGS'),
  ses('c', '2026-12-20', 'DL', { exercises: [{ name: 'Elevación de Talón', equipment: 'machine', sets: [] }] }), // domingo: semana pasada
  ses('d', '2026-12-11', 'TORSO', { blockIds: ['viejo'] }),
  ses('e', '2026-08-03', 'LEGS', { blockIds: [], durationSec: 0 }),
  ses('f', '2025-11-05', 'DL', { blockIds: ['b1', 'viejo'] }),
];
const BLOQUES = [{ id: 'b1', name: '6A', status: 'active', color: '#22c55e', appliesTo: ['main_lift'] }, { id: 'viejo', name: '5A', status: 'completed', color: '#3b82f6' }];
const ids = (lista) => lista.map((s) => s.historyId).join('');

describe('historial: lo puro', () => {
  it('busca por sesión y por ejercicio, sin mayúsculas ni tildes; la ñ se respeta', () => {
    expect(plano('Elevación de TALÓN')).toBe('elevacion de talon');
    expect(plano('Año')).toBe('año');
    expect(coincide(H[2], 'talon')).toBe(true); expect(coincide(H[2], 'dl')).toBe(true); expect(coincide(H[2], 'banca')).toBe(false);
  });
  it('filtros: ejercicio, período y orden', () => {
    const op = { activeBlockIds: ['b1'], now: AHORA };
    expect(ids(filtrarSesiones(H, {}, op))).toBe('abcdef');
    expect(ids(filtrarSesiones(H, { exercise: 'press banca' }, op))).toBe('a');
    expect(ids(filtrarSesiones(H, { period: 'block' }, op))).toBe('abcf');
    expect(ids(filtrarSesiones(H, { period: '3m' }, op))).toBe('abcd');
    expect(ids(filtrarSesiones(H, { period: 'year' }, op))).toBe('abcde');
    expect(ids(filtrarSesiones(H, { sort: 'oldest' }, op))).toBe('fedcba');
    expect(ids(filtrarSesiones(H, { period: 'block' }, { now: AHORA }))).toBe('abcdef'); // sin bloque activo no esconde
  });
  it('grupos: semana desde el lunes, después por mes, con año si no es el actual', () => {
    expect(agrupar(H, AHORA).map((g) => [g.titulo, ids(g.sesiones)])).toEqual([['Esta semana', 'ab'], ['Semana pasada', 'c'], ['Diciembre', 'd'], ['Agosto', 'e'], ['Noviembre 2025', 'f']]);
    expect(agrupar([...H].reverse(), AHORA).map((g) => g.titulo)).toEqual(['Noviembre 2025', 'Agosto', 'Diciembre', 'Semana pasada', 'Esta semana']);
    expect(agrupar([{ historyId: 'x' }], AHORA)[0].titulo).toBe('Sin fecha');
    // lunes 00:00 local: todavía esta semana
    expect(agrupar([{ completedAt: '2026-12-21T00:00:00-03:00' }, { completedAt: '2026-12-20T23:59:00-03:00' }], AHORA).map((g) => g.titulo)).toEqual(['Esta semana', 'Semana pasada']);
    expect(fechaFila('2026-12-22T18:40:00-03:00')).toEqual(['Mar', '22 dic']);
    for (const vacio of [null, undefined, '']) expect(fechaFila(vacio)).toEqual(['—', '']);
  });
  it('ejercicios a mano: lo marcado en «Mis 1RM»; sin marcas, los tres más repetidos de barra o mancuerna', () => {
    const comparable = (ex) => ex.equipment === 'barbell';
    expect(favoritosDe1RM(H, { tracked: () => undefined, hasSelection: false, comparable })).toEqual(['Sentadilla', 'Press Banca']);
    expect(favoritosDe1RM(H, { tracked: (n) => n === 'Elevación de Talón', hasSelection: true, comparable })).toEqual(['Elevación de Talón']);
  });
});

const montar = async ({ history = H, blocks = BLOQUES } = {}) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA);
  localStorage.clear?.();
  await Promise.all(db.tables.map((t) => t.clear()));
  await db.history.bulkAdd(structuredClone(history)); await db.blocks.bulkAdd(structuredClone(blocks));
  await setSetting('newDesign', true); await setSetting('activeTab', 'history');
  sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
  render(h(App));
  await screen.findByRole('heading', { name: 'Historial' }, { timeout: 10000 });
  if (history.length) await waitFor(() => expect(filas().length).toBeGreaterThan(0));
};
const filas = () => screen.queryAllByTestId('sesion');
const textos = () => filas().map((f) => f.textContent);
const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const buscar = (v) => fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar' }), { target: { value: v } });
const hoja = () => screen.getByRole('dialog', { name: 'Filtrar' });
const enHoja = (name) => within(hoja()).getByRole('button', { name });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('historial en pantalla', () => {
  it('filas: fecha, fase, nombre y minutos; sin kg, series ni menú; grupos', async () => {
    await montar();
    expect(textos()[0]).toBe('Mar22 dicTORSO73 min');
    expect(textos()[4]).toBe('Lun3 agoLEGS'); // sin duración
    expect([...filas()].map((f) => within(f).queryByTestId('fase')?.style.backgroundColor ?? null)).toEqual(['rgb(34, 197, 94)', 'rgb(34, 197, 94)', 'rgb(34, 197, 94)', 'rgb(59, 130, 246)', null, null]);
    expect(screen.getAllByRole('heading', { level: 2 }).map((e) => e.textContent)).toEqual(['Esta semana', 'Semana pasada', 'Diciembre', 'Agosto', 'Noviembre 2025']);
    expect(document.body.textContent).not.toMatch(/kg|serie|Descargar|IRON/);
    expect(screen.queryByTitle(/respaldo/i)).toBeNull();
    click(filas()[0]);
    await waitFor(() => expect(screen.getByRole('button', { name: /Editar/ })).toBeTruthy());
  });

  it('buscar por ejercicio; sin resultados hay «Limpiar»', async () => {
    await montar();
    buscar('talon'); expect(textos()).toEqual(['Dom20 dicDL73 min']);
    buscar('zzz'); expect(filas()).toHaveLength(0); expect(screen.getByText('Ninguna sesión coincide.')).toBeTruthy();
    click(boton('Limpiar')); expect(filas()).toHaveLength(6); expect(screen.getByRole('searchbox').value).toBe('');
  });

  it('filtrar: cuenta, aplica, se ve aplicado, se limpia; ✕ no aplica', async () => {
    saveExerciseMeta('Sentadilla', {});
    await montar();
    click(boton('Filtrar'));
    expect(enHoja('Ver 6 sesiones')).toBeTruthy();
    click(enHoja('3 meses')); click(enHoja('Más antigua'));
    expect(enHoja('Ver 4 sesiones')).toBeTruthy();
    click(enHoja('Cerrar'));
    expect(screen.queryByRole('dialog')).toBeNull(); expect(filas()).toHaveLength(6); expect(screen.queryByTestId('punto')).toBeNull();
    click(boton('Filtrar'));
    expect(enHoja('Todo').getAttribute('aria-pressed')).toBe('true');
    click(enHoja('Este bloque')); click(enHoja('Más antigua')); click(enHoja('Ver 4 sesiones'));
    expect(screen.getByTestId('aplicados').textContent).toBe('Este bloque · Más antiguaLimpiar');
    expect(screen.getByTestId('punto')).toBeTruthy(); expect(boton('Filtrar (con filtros)').className).toContain('text-volt');
    expect(textos()[0]).toContain('5 nov');
    click(boton('Limpiar')); expect(screen.queryByTestId('aplicados')).toBeNull(); expect(filas()).toHaveLength(6);
  });

  it('«Otros» abre la lista completa; con cero el botón queda deshabilitado', async () => {
    await montar();
    click(boton('Filtrar'));
    click(enHoja('Otros ▾'));
    click(within(screen.getByRole('list', { name: 'Todos los ejercicios' })).getByRole('button', { name: 'Elevación de Talón' }));
    expect(enHoja('Elevación de Talón').getAttribute('aria-pressed')).toBe('true'); expect(enHoja('Ver 1 sesión')).toBeTruthy();
    click(enHoja('Cerrar'));
    buscar('torso'); click(boton('Filtrar'));
    click(enHoja('Otros ▾')); click(within(screen.getByRole('list', { name: 'Todos los ejercicios' })).getByRole('button', { name: 'Elevación de Talón' }));
    expect(enHoja('Sin sesiones').disabled).toBe(true);
  });

  it('sin bloque activo no se ofrece «Este bloque»', async () => {
    await montar({ blocks: [] });
    click(boton('Filtrar'));
    expect(within(hoja()).queryByRole('button', { name: 'Este bloque' })).toBeNull();
  });

  it('búsqueda y filtros siguen puestos al cambiar de pestaña; pasar por «Progreso» no los borra', async () => {
    await montar();
    click(boton('Filtrar')); click(enHoja('1 año')); click(enHoja('Ver 5 sesiones'));
    buscar('legs'); expect(filas()).toHaveLength(2);
    click(screen.getByRole('button', { name: 'Progreso' }));
    expect(filas()).toHaveLength(0); expect(screen.getAllByText('Sentadilla').length).toBeGreaterThan(0);
    click(boton('Ahora')); click(boton('Historial'));
    expect(filas()).toHaveLength(2); expect(screen.getByTestId('aplicados').textContent).toContain('1 año');
  });

  it('vacío total: importar o iniciar', async () => {
    await montar({ history: [] });
    expect(boton('Restaurar un respaldo')).toBeTruthy(); expect(screen.queryByRole('button', { name: 'Importar Strong' })).toBeNull(); expect(boton('Iniciar')).toBeTruthy();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('«Descargar al teléfono» está en Ajustes', async () => {
    await montar();
    click(boton('Ahora')); click(await screen.findByRole('button', { name: 'Ajustes' }));
    expect(await screen.findByRole('button', { name: 'Descargar al teléfono' })).toBeTruthy();
  });

  it('«Restaurar un respaldo» del historial vacío abre Ajustes directo en Restaurar', async () => {
    await montar({ history: [] });
    click(boton('Restaurar un respaldo'));
    expect(await screen.findByRole('dialog', { name: 'Restaurar' })).toBeTruthy();
  });
});
