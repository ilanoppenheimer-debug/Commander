// @vitest-environment jsdom
// Zona 6 · H3: el detalle de una sesión en el diseño nuevo.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import App from '../src/App.jsx';
import SessionDetailNew from '../src/components/history/SessionDetailNew.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { saveExerciseMeta } from '../src/constants/exerciseMetadata.js';
import { cuando, lineaDeSerie, agruparSuperseries } from '../src/utils/sessionView.js';

const AHORA = new Date('2026-12-23T12:00:00-03:00').getTime();
const s = (extra) => ({ type: 'normal', weight: 55, reps: 6, rpe: 7, completed: true, ...extra });
const SESION = {
  historyId: 'h1', name: 'TORSO', completedAt: '2026-12-22T18:40:00-03:00', durationSec: 4380, blockIds: ['b1'], workoutNotes: 'Hombro mejor',
  exercises: [
    { id: 'a', name: 'Press Banca', equipment: 'barbell', exerciseNotes: 'Pausa de 2 s', sets: [s({ type: 'warmup', weight: 40, reps: 8, rpe: 0 }), s({ type: 'top', weight: 62.5, reps: 5 }), s({ notes: 'Se fue a la derecha' }), s({ rpe: 7.5, completed: false })] },
    { id: 'b', name: 'Dominadas', equipment: 'bodyweight', supersetId: 'ss1', sets: [s({ weight: 0, reps: 8 })] },
    { id: 'c', name: 'Elevaciones Laterales', equipment: 'dumbbell', supersetId: 'ss1', sets: [s({ weight: 8, reps: 12, rpe: 8 })] },
    { id: 'd', name: 'Plancha', equipment: 'bodyweight', sets: [{ type: 'normal', seconds: 45, companionValue: '2', completed: true }] },
    { id: 'e', name: 'Bicicleta', equipment: 'machine', sets: [{ type: 'normal', seconds: 1200, companionValue: '142', completed: true }] },
  ],
};
const BLOQUE = { id: 'b1', name: 'Bloque 6A — Resiliencia', status: 'active', color: '#22c55e', appliesTo: [] };

describe('detalle: lo puro', () => {
  it('fecha, hora y minutos; con año si no es el actual', () => {
    expect(cuando(SESION, AHORA)).toBe('Mar 22 dic · 18:40 · 73 min');
    expect(cuando({ completedAt: '2025-11-05T09:05:00-03:00' }, AHORA)).toBe('Mié 5 nov 2025 · 09:05');
    expect(cuando({}, AHORA)).toBe('—');
  });
  it('cada serie', () => {
    expect(lineaDeSerie(s({ weight: 62.5, reps: 5, rpe: 7.5 }))).toMatchObject({ texto: '62,5 × 5', rpe: '@7,5', hecha: true });
    expect(lineaDeSerie(s({ weight: 0, reps: 8, rpe: 0 }), { equipment: 'bodyweight' })).toMatchObject({ texto: 'PC × 8', rpe: null });
    expect(lineaDeSerie(s({ weight: 10 }), { equipment: 'bodyweight' }).texto).toBe('PC+10 × 6');
    expect(lineaDeSerie({ weight: 50, reps: 5 }).hecha).toBe(true); // importadas: sin el campo
    expect(lineaDeSerie({ seconds: 45, companionValue: '2' }, { companion: 'hr' })).toMatchObject({ texto: '0:45', dificultad: { nivel: 2, texto: 'Media' }, bpm: null });
    expect(lineaDeSerie({ seconds: 1200, companionValue: '142' }, { companion: 'difficulty' })).toMatchObject({ texto: '20:00', dificultad: null, bpm: '142 bpm' });
    expect(lineaDeSerie({ weight: 0, reps: 0 }, { measurement: 'time' }).texto).toBe('—');
    expect(lineaDeSerie({ weight: 100, reps: 0 }).texto).toBe('100 × —');
    // Sin peso: «PC» solo en peso corporal o con el equipo sin definir.
    for (const equipment of ['barbell', 'dumbbell', 'smith', 'machine', 'cable', 'kettlebell', 'landmine', 'band']) {
      expect(lineaDeSerie({ weight: '', reps: '5' }, { equipment }).texto).toBe('— × 5');
    }
    for (const equipment of ['bodyweight', null, undefined]) expect(lineaDeSerie({ weight: 0, reps: 5 }, { equipment }).texto).toBe('PC × 5');
  });
  it('superseries: solo los seguidos con el mismo id, y con dos o más', () => {
    const g = agruparSuperseries(SESION.exercises);
    expect(g.map((x) => [x.superserie, x.ejercicios.map((e) => e.id).join('')])).toEqual([[false, 'a'], [true, 'bc'], [false, 'd'], [false, 'e']]);
    expect(agruparSuperseries([{ supersetId: 'z' }])[0].superserie).toBe(false);
  });
});

beforeEach(async () => {
  localStorage.clear?.();
  await Promise.all(db.tables.map((t) => t.clear()));
  saveExerciseMeta('Plancha', { measurement: 'time', companion: 'hr' });
  saveExerciseMeta('Bicicleta', { measurement: 'time', companion: 'difficulty' });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const abrir = async (props = {}) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA);
  const cb = { onClose: vi.fn(), onEdit: vi.fn(), onDeleted: vi.fn(), onOpenTrend: vi.fn(), onGoToRoutines: vi.fn(), onError: vi.fn() };
  render(h(ConfirmProvider, null, h(SessionDetailNew, { session: SESION, blocksById: new Map([['b1', BLOQUE]]), ...cb, ...props })));
  await act(async () => {});
  return cb;
};

describe('detalle en pantalla', () => {
  it('encabezado, tarjetas, series; sin kg totales ni volumen', async () => {
    await abrir();
    const d = screen.getByRole('dialog', { name: 'TORSO' });
    expect(d.textContent).toContain('6A · Resiliencia'); expect(d.textContent).toContain('Mar 22 dic · 18:40 · 73 min');
    expect(screen.getAllByTestId('tarjeta')).toHaveLength(4);
    expect(screen.getAllByText('SUPERSERIE')).toHaveLength(1);
    expect(screen.getAllByTestId('serie').map((e) => e.textContent)).toEqual(['W40 × 8', 'T62,5 × 5@7', '55 × 6@7', '55 × 6@7,5', 'PC × 8@7', '8 × 12@8', '0:45Media', '20:00142 bpm']);
    expect(d.textContent).not.toMatch(/Volumen|kg|Vol\./);
    const atenuada = screen.getAllByTestId('serie')[3].firstChild;
    expect(atenuada.className).toContain('text-ic-faint'); expect(screen.getAllByTestId('serie')[2].firstChild.className).not.toContain('text-ic-faint');
  });

  it('notas plegadas: de la sesión, del ejercicio y de la serie', async () => {
    await abrir();
    expect(document.body.textContent).not.toMatch(/Hombro mejor|Pausa de 2 s|Se fue a la derecha/);
    const [sesion, ejercicio] = screen.getAllByRole('button', { name: /^Nota/ });
    click(sesion); expect(screen.getByText('Hombro mejor')).toBeTruthy();
    click(ejercicio); expect(screen.getByText('Pausa de 2 s')).toBeTruthy();
    click(screen.getByRole('img', { name: 'Con nota' }).closest('button')); expect(screen.getByText('Se fue a la derecha')).toBeTruthy();
    click(screen.getByRole('img', { name: 'Con nota' }).closest('button')); expect(screen.queryByText('Se fue a la derecha')).toBeNull();
  });

  it('volver, Escape, curva, Editar y Enviar al Coach', async () => {
    useDesignStore.setState({ newDesign: true });
    const cb = await abrir();
    click(boton('Progreso de Press Banca')); expect(cb.onOpenTrend).toHaveBeenCalledWith('Press Banca', 'barbell'); expect(cb.onClose).not.toHaveBeenCalled();
    click(boton('Editar')); expect(cb.onEdit).toHaveBeenCalledWith(SESION);
    click(boton('ENVIAR AL COACH')); await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(1));
    fireEvent.keyDown(document, { key: 'Escape' }); // lo cierra el reporte, no el detalle
    expect(cb.onClose).not.toHaveBeenCalled();
    click(boton('Volver')); expect(cb.onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape cierra el detalle, salvo que haya algo encima', async () => {
    const cb = await abrir({ covered: true });
    fireEvent.keyDown(document, { key: 'Escape' }); expect(cb.onClose).not.toHaveBeenCalled();
    cleanup();
    const cb2 = await abrir();
    fireEvent.keyDown(document, { key: 'Escape' }); expect(cb2.onClose).toHaveBeenCalledTimes(1);
  });

  const opciones = () => [...document.querySelectorAll('[role="dialog"] button.text-base.text-left')].map((b) => b.textContent);

  it('⋯ sin plantillas: no ofrece actualizar', async () => {
    await abrir(); click(boton('Opciones de la sesión'));
    expect(opciones()).toEqual(['Guardar como plantilla', 'Borrar sesión']);
  });

  it('⋯ Guardar como plantilla: una sola aunque se toque dos veces', async () => {
    const cb = await abrir(); click(boton('Opciones de la sesión'));
    const guardar = boton('Guardar como plantilla');
    await act(async () => { guardar.click(); guardar.click(); });
    await waitFor(() => expect(cb.onGoToRoutines).toHaveBeenCalledWith('TORSO (Plantilla)'));
    expect(await db.routines.count()).toBe(1);
  });

  it('⋯ Actualizar plantilla: se elige cuál si no salió de una', async () => {
    await db.routines.add({ id: 'r1', routineId: 'r1', name: 'OTRA', exercises: [] });
    await abrir(); click(boton('Opciones de la sesión'));
    await waitFor(() => expect(opciones()).toContain('Actualizar plantilla'));
    click(boton('Actualizar plantilla')); click(boton('OTRA'));
    expect(screen.getByRole('heading', { name: 'Actualizar plantilla' })).toBeTruthy();
    expect(screen.getByText('OTRA')).toBeTruthy();
  });

  it('⋯ Borrar: confirma; va a la Papelera', async () => {
    await db.history.add(structuredClone(SESION));
    const fila = await db.history.toCollection().first();
    const cb = await abrir({ session: fila });
    click(boton('Opciones de la sesión')); click(boton('Borrar sesión'));
    let dialogo = await screen.findByTestId('confirm-dialog');
    expect(dialogo.textContent).toContain('Papelera 30 días');
    await act(async () => { click(within(dialogo).getByRole('button', { name: 'Cancelar' })); });
    expect(await db.history.count()).toBe(1);
    click(boton('Opciones de la sesión')); click(boton('Borrar sesión'));
    dialogo = await screen.findByTestId('confirm-dialog');
    await act(async () => { click(within(dialogo).getByRole('button', { name: 'Borrar' })); });
    await waitFor(() => expect(cb.onDeleted).toHaveBeenCalled());
    expect(await db.history.count()).toBe(0); expect(await db.trash.count()).toBe(1);
  });
});

describe('detalle dentro de la app (diseño nuevo)', () => {
  it('la curva abre el progreso encima y al cerrarlo se vuelve al detalle', async () => {
    await db.history.add(structuredClone(SESION));
    await setSetting('newDesign', true); await setSetting('activeTab', 'history');
    sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
    render(h(App));
    click((await screen.findAllByText('TORSO', {}, { timeout: 10000 }))[0]);
    await screen.findByTestId('detalle');
    click(boton('Progreso de Press Banca'));
    await waitFor(() => expect(screen.getAllByText(/Press Banca/).length).toBeGreaterThan(1));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('detalle')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('detalle')).toBeNull();
  });
});
