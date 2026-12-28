// @vitest-environment jsdom
// Zona 7 · P2: la pestaña Progreso del diseño nuevo. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createElement as h, useState } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import App from '../src/App.jsx';
import ProgresoNew, { PROGRESO_INICIAL } from '../src/components/history/ProgresoNew.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import { saveExerciseMeta, getTracked1RM, setTracked1RM } from '../src/constants/exerciseMetadata.js';
import { buildExerciseShareText } from '../src/utils/exerciseHistoryLines.js';
import { textoSerie, textoSeries, fechaCorta } from '../src/utils/progresoData.js';

const AHORA = new Date('2026-12-23T12:00:00-03:00').getTime();
const DIA = 86400000;
const hace = (d) => new Date(AHORA - d * DIA).toISOString();
const s = (weight, reps, rpe = 8, extra = {}) => ({ type: 'normal', weight, reps, rpe, completed: true, ...extra });
const ex = (name, equipment, ...sets) => ({ name, equipment, sets });
const sesion = (d, ...exercises) => ({ historyId: `h${d}`, name: `DÍA ${d}`, completedAt: hace(d), exercises });
const HISTORIA = [
  sesion(2, ex('Sentadilla', 'barbell', s('100', '4')), ex('Dominadas', 'bodyweight', s('', '8'), s('', '8'), s('5', '6', 9)), ex('Bicicleta', 'machine', { seconds: '1200', companionValue: '142', completed: true })),
  sesion(16, ex('Sentadilla', 'barbell', s('105', '3', 8.5)), ex('Press Banca', 'barbell', s('70', '5')), ex('Remo', 'cable', s('70', '10'))),
  sesion(40, ex('Sentadilla', 'barbell', s('95', '5')), ex('Press Banca', 'barbell', s('', '5'))),
  sesion(200, ex('Sentadilla', 'barbell', s('130', '3', 9)), ex('Press Banca', 'barbell', s('80', '3'))),
];

beforeEach(async () => {
  localStorage.clear?.();
  await Promise.all(db.tables.map((t) => t.clear()));
  saveExerciseMeta('Bicicleta', { measurement: 'time', companion: 'hr' });
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const filas = () => screen.queryAllByTestId('fila').map((f) => f.textContent);
const chips = () => within(screen.getByRole('group', { name: 'Ejercicio' })).getAllByRole('button').map((b) => b.textContent);
const numero = () => screen.queryByTestId('numero')?.textContent ?? null;
const puntos = () => screen.getByTestId('curva').querySelector('polyline')?.getAttribute('points').split(' ').length ?? 1;

const abrir = (history = HISTORIA) => {
  const cb = { onOpenSession: vi.fn(), onAviso: vi.fn() };
  const Caso = () => {
    const [vista, setVista] = useState(PROGRESO_INICIAL);
    return h(ProgresoNew, { history, vista, setVista, cabecera: (accion) => accion, ...cb });
  };
  render(h(Caso));
  return cb;
};
const otro = (label) => { click(boton('Otros ▾')); click(within(screen.getByRole('dialog', { name: 'Ejercicios' })).getByRole('button', { name: new RegExp(`^${label}\\d`) })); };

describe('textos', () => {
  it('PC, lastre, sin peso y series seguidas', () => {
    expect(textoSerie({ weight: '97.5', reps: '4' }, 'barbell')).toBe('97,5 × 4');
    expect(textoSerie({ weight: '', reps: '5' }, 'barbell')).toBe('— × 5');
    expect(textoSerie({ weight: 0, reps: 5 }, null)).toBe('PC × 5');
    expect(textoSeries([s('', 8), s('', 8), s(5, 6), s(5, 6), s('', 7)], 'bodyweight')).toBe('PC × 8 · 8 · PC+5 × 6 · 6 · PC × 7');
    expect(fechaCorta(Date.parse('2025-11-05T12:00:00'), AHORA)).toBe('5 nov 25');
  });
});

describe('Progreso en pantalla', () => {
  it('con 1RM: fichas, número del Coach, mejor de toda la historia, curva por período y lista', () => {
    abrir();
    expect(chips()).toEqual(['Sentadilla', 'Press Banca', 'Otros ▾']);
    const coach = buildExerciseShareText('Sentadilla', HISTORIA, { equipment: null }).match(/1RM estimado: ([\d.]+)/)[1];
    expect(numero()).toBe(coach.replace('.', ','));
    expect(screen.getByTestId('mejor').textContent).toMatch(/^Mejor \d+(,5)? · 6 jun$/); // el de hace 200 días, fuera de los 3 meses
    expect(puntos()).toBe(3);
    click(boton('1 año')); expect(puntos()).toBe(4);
    expect(screen.getByTestId('mejor').textContent).toContain('6 jun');
    expect(filas()).toHaveLength(4);
    expect(filas()[0]).toMatch(/^21 dic100 × 4@8\d+(,5)?$/);
    click(boton('Mejores'));
    expect(filas()[0]).toContain('130 × 3@9');
  });

  it('al entrar abre el primer fijado, no el que más sesiones tiene', () => {
    setTracked1RM('Press Banca', true);
    abrir();
    expect(boton('Press Banca').getAttribute('aria-pressed')).toBe('true');
    expect(chips()).toEqual(['Press Banca', 'Otros ▾']);
  });

  it('tocar la curva muestra el punto más cercano y no abre nada', () => {
    const cb = abrir();
    fireEvent.click(screen.getByTestId('curva'), { clientX: 0 });
    expect(screen.getByTestId('punto-tocado').textContent).toMatch(/^13 nov · \d+/);
    fireEvent.click(screen.getByTestId('curva'), { clientX: 999 });
    expect(screen.getByTestId('punto-tocado').textContent).toMatch(/^21 dic · /);
    expect(cb.onOpenSession).not.toHaveBeenCalled();
  });

  it('una fila abre su sesión', () => {
    const cb = abrir();
    click(screen.getAllByTestId('fila')[1]);
    expect(cb.onOpenSession).toHaveBeenCalledWith(HISTORIA[1]);
  });

  it('máquina: sin número, con su leyenda', () => {
    abrir(); otro('Remo');
    expect(numero()).toBeNull();
    expect(screen.getByText('Referencia de esta máquina')).toBeTruthy();
    expect(screen.getByTestId('curva').querySelector('polyline')).toBeNull(); // un solo punto
    expect(chips()).toEqual(['Sentadilla', 'Press Banca', 'Remo', 'Otros ▾']);
  });

  it('peso corporal y tiempo: sin número ni curva', () => {
    abrir(); otro('Dominadas');
    expect(screen.queryByTestId('curva')).toBeNull(); expect(numero()).toBeNull();
    expect(filas()).toEqual(['21 dicPC × 8 · 8 · PC+5 × 6@9']);
    otro('Bicicleta');
    expect(filas()).toEqual(['21 dic20:00142 bpm']);
  });

  it('sin series en el período', () => {
    abrir([sesion(200, ex('Sentadilla', 'barbell', s('100', '5')))]);
    expect(screen.getByText('Sin series en este período')).toBeTruthy();
    expect(numero()).toBe('—');
    expect(screen.getByTestId('mejor').textContent).toContain('Mejor');
  });

  it('«Ver más» de a 20', () => {
    abrir(Array.from({ length: 45 }, (_, i) => sesion(i + 1, ex('Sentadilla', 'barbell', s('100', '5')))));
    expect(filas()).toHaveLength(20);
    click(boton('Ver más')); expect(filas()).toHaveLength(40);
    click(boton('Ver más')); expect(filas()).toHaveLength(45);
    expect(screen.queryByRole('button', { name: 'Ver más' })).toBeNull();
    click(boton('Mejores')); expect(filas()).toHaveLength(10);
  });

  it('«Otros»: buscar; la estrella fija sin abrir; el nombre abre', () => {
    abrir(); click(boton('Otros ▾'));
    const hoja = screen.getByRole('dialog', { name: 'Ejercicios' });
    fireEvent.change(within(hoja).getByRole('searchbox'), { target: { value: 'DOMIN' } });
    expect(within(hoja).getAllByRole('listitem')).toHaveLength(1);
    click(within(hoja).getByRole('button', { name: 'Fijar: Dominadas' }));
    expect(screen.getByRole('dialog', { name: 'Ejercicios' })).toBeTruthy();
    expect(getTracked1RM('Dominadas')).toBe(true);
    expect(within(hoja).getByRole('button', { name: 'Quitar de fijados: Dominadas' })).toBeTruthy();
    click(within(hoja).getByRole('button', { name: 'Cerrar' }));
    expect(chips()).toEqual(['Dominadas', 'Press Banca', 'Sentadilla', 'Otros ▾']);
    expect(boton('Sentadilla').getAttribute('aria-pressed')).toBe('true'); // lo que se miraba se queda
  });

  it('enviar manda el texto de siempre', async () => {
    const share = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    abrir();
    await act(async () => { click(boton('Enviar al Coach')); });
    expect(share).toHaveBeenCalledWith({ text: buildExerciseShareText('Sentadilla', HISTORIA, { equipment: null }) });
    delete navigator.share;
  });

  it('sin historial', () => {
    abrir([]);
    expect(screen.getByText('Faltan sesiones para ver tu progreso.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Enviar al Coach' })).toBeNull();
  });
});

describe('en la app', () => {
  const montar = async (nuevo = true) => {
    await db.history.bulkAdd(structuredClone(HISTORIA));
    await setSetting('newDesign', nuevo); await setSetting('activeTab', 'history');
    sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
    render(h(App));
  };
  it('abrir el detalle y volver deja el mismo ejercicio y lista; también al cambiar de pestaña', async () => {
    await montar();
    click(await screen.findByRole('button', { name: 'Progreso' }, { timeout: 10000 }));
    await screen.findByRole('group', { name: 'Ejercicio' });
    otro('Press Banca'); click(boton('Mejores'));
    click(screen.getAllByTestId('fila')[0]);
    click(await screen.findByRole('button', { name: 'Volver' }));
    expect(boton('Press Banca').getAttribute('aria-pressed')).toBe('true');
    expect(boton('Mejores').getAttribute('aria-pressed')).toBe('true');
    click(screen.getByRole('button', { name: 'Historial' })); click(screen.getByRole('button', { name: 'Progreso' }));
    expect(boton('Press Banca').getAttribute('aria-pressed')).toBe('true');
  });
  it('con el diseño viejo no está', async () => {
    await montar(false);
    await screen.findAllByText(/DÍA 2/, {}, { timeout: 10000 });
    expect(screen.queryByRole('button', { name: 'Otros ▾' })).toBeNull();
  });
});
