// @vitest-environment jsdom
// Zona 7 · P3: el detalle abre Progreso encima, el número abre la calculadora y Fuerza queda sin Mis 1RM. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, within, cleanup } from '@testing-library/react';
import App from '../src/App.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';

const AHORA = new Date('2026-12-23T12:00:00-03:00').getTime();
const DIA = 86400000;
const s = (weight, reps, rpe = 8) => ({ type: 'normal', weight, reps, rpe, completed: true });
const ex = (name, equipment, ...sets) => ({ name, equipment, sets });
const sesion = (d, name, ...exercises) => ({ historyId: `h${d}`, name, completedAt: new Date(AHORA - d * DIA).toISOString(), exercises });
const HISTORIA = [
  sesion(2, 'DIA UNO', ex('Sentadilla', 'barbell', s('100', '4', 8.5)), ex('Curl', 'dumbbell', s('14', '10'))),
  sesion(9, 'DIA DOS', ex('Sentadilla', 'barbell', s('95', '5')), ex('Press Banca', 'barbell', s('70', '5'))),
  sesion(16, 'DIA TRES', ex('Curl', 'barbell', s('40', '8'))),
  sesion(300, 'VIEJA', ex('Militar', 'barbell', s('50', '5'))),
];

beforeEach(async () => {
  localStorage.clear?.();
  await Promise.all(db.tables.map((t) => t.clear()));
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const montar = async (tab = 'history', nuevo = true) => {
  await db.history.bulkAdd(structuredClone(HISTORIA));
  await setSetting('newDesign', nuevo); await setSetting('activeTab', tab);
  sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
  render(h(App));
};
const click = (el) => fireEvent.click(el);
const escape = () => fireEvent.keyDown(document.activeElement || document.body, { key: 'Escape' });
const detalles = () => screen.queryAllByTestId('detalle').map((d) => d.getAttribute('aria-label'));
const sobre = () => screen.queryByTestId('progreso-sobre');
const enSobre = () => within(sobre());
const abrirDetalle = async (nombre) => { click((await screen.findByText(nombre, {}, { timeout: 10000 })).closest('button')); await screen.findByTestId('detalle'); };
const curvaDe = (nombre, i = -1) => click(screen.getAllByRole('button', { name: `Progreso de ${nombre}` }).at(i));
const volver = () => click(screen.getAllByRole('button', { name: 'Volver' }).at(-1));
const fila = (i) => click(enSobre().getAllByTestId('fila')[i]);

describe('desde el detalle', () => {
  it('abre Progreso encima, sin fichas, con su implemento; volver regresa al detalle', async () => {
    await montar();
    await abrirDetalle('DIA UNO');
    curvaDe('Curl');
    expect(enSobre().getByRole('heading', { level: 2 }).textContent).toBe('Curl · mancuerna');
    expect(enSobre().queryByRole('group', { name: 'Ejercicio' })).toBeNull();
    expect(enSobre().queryByRole('button', { name: 'Otros ▾' })).toBeNull();
    expect(enSobre().queryByRole('tab')).toBeNull();
    expect(screen.queryByText('Progreso 1RM')).toBeNull();
    volver();
    expect(sobre()).toBeNull(); expect(detalles()).toEqual(['DIA UNO']);
  });

  it('las pantallas no se apilan sin fin: otra sesión va encima, y su curva reemplaza a Progreso', async () => {
    await montar();
    await abrirDetalle('DIA UNO');
    curvaDe('Sentadilla'); fila(1);
    expect(detalles()).toEqual(['DIA UNO', 'DIA DOS']);
    for (let i = 0; i < 3; i++) {
      curvaDe('Press Banca');
      expect(detalles()).toEqual(['DIA UNO']);
      expect(screen.getAllByTestId('progreso-sobre')).toHaveLength(1);
      expect(enSobre().getByRole('heading', { level: 2 }).textContent).toBe('Press Banca');
      fila(0);
      expect(detalles()).toEqual(['DIA UNO', 'DIA DOS']);
    }
    volver(); expect(detalles()).toEqual(['DIA UNO']); expect(sobre()).not.toBeNull();
    volver(); expect(sobre()).toBeNull();
    volver(); expect(detalles()).toEqual([]);
  });

  it('tocar en la lista la sesión de abajo vuelve a ella, sin apilarla', async () => {
    await montar();
    await abrirDetalle('DIA UNO');
    curvaDe('Sentadilla'); fila(0);
    expect(sobre()).toBeNull(); expect(detalles()).toEqual(['DIA UNO']);
  });

  it('al volver de la otra sesión, Progreso sigue como estaba; la pestaña no se mueve', async () => {
    await montar();
    await abrirDetalle('DIA UNO');
    curvaDe('Sentadilla');
    click(enSobre().getByRole('button', { name: 'Mejores' })); click(enSobre().getByRole('button', { name: 'Todo' }));
    fila(1); volver();
    expect(enSobre().getByRole('button', { name: 'Mejores' }).getAttribute('aria-pressed')).toBe('true');
    expect(enSobre().getByRole('button', { name: 'Todo' }).getAttribute('aria-pressed')).toBe('true');
    volver(); volver();
    click(screen.getByRole('tab', { name: 'Progreso' }));
    expect(screen.getByRole('button', { name: 'Recientes' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Escape cierra de a una', async () => {
    await montar();
    await abrirDetalle('DIA UNO');
    curvaDe('Sentadilla'); fila(1);
    escape(); expect(detalles()).toEqual(['DIA UNO']); expect(sobre()).not.toBeNull();
    escape(); expect(sobre()).toBeNull(); expect(detalles()).toEqual(['DIA UNO']);
    escape(); expect(detalles()).toEqual([]);
  });

  it('editar la de encima cierra lo demás', async () => {
    await montar();
    await abrirDetalle('DIA UNO');
    curvaDe('Sentadilla'); fila(1);
    click(screen.getAllByRole('button', { name: 'Editar' }).at(-1));
    expect(await screen.findByDisplayValue('DIA DOS')).toBeTruthy();
    expect(sobre()).toBeNull(); expect(detalles()).toEqual([]);
    click(screen.getByRole('button', { name: 'Cancelar' }));
    await screen.findByTestId('detalle');
    expect(detalles()).toEqual(['DIA DOS']); expect(sobre()).toBeNull();
  });
});

describe('el número abre la calculadora', () => {
  const calc = () => screen.queryByTestId('calculadora');
  const irAProgreso = async () => { await montar(); click(await screen.findByRole('tab', { name: 'Progreso' }, { timeout: 10000 })); };

  it('con el ejercicio y el mismo número; volver deja Progreso como estaba', async () => {
    await irAProgreso();
    const numero = screen.getByTestId('numero').textContent;
    click(screen.getByRole('button', { name: `Calcular series de trabajo con ${numero}` }));
    expect(within(calc()).getByPlaceholderText('Buscar ejercicio...').value).toBe('Sentadilla');
    expect(within(calc()).getByText('1RM estimado').nextElementSibling.textContent).toBe(`${numero}kg`);
    expect(within(calc()).getByText(/Series de trabajo/)).toBeTruthy();
    escape();
    expect(calc()).toBeNull();
    expect(screen.getByRole('button', { name: 'Sentadilla' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('con dos implementos lleva el suyo, también encima del detalle', async () => {
    await montar();
    await abrirDetalle('DIA UNO');
    curvaDe('Curl');
    const numero = enSobre().getByTestId('numero').textContent;
    click(enSobre().getByTestId('numero').closest('button'));
    expect(within(calc()).getByText('Ejercicio · mancuerna')).toBeTruthy();
    expect(within(calc()).getByText('1RM estimado').nextElementSibling.textContent).toBe(`${numero}kg`);
    escape();
    expect(calc()).toBeNull(); expect(sobre()).not.toBeNull();
  });

  it('con «—» no se toca y va chico y apagado', async () => {
    await montar();
    await abrirDetalle('VIEJA');
    curvaDe('Militar');
    const raya = enSobre().getByTestId('numero');
    expect(raya.textContent).toBe('—');
    expect(raya.closest('button')).toBeNull();
    expect(raya.className).toContain('text-[40px]');
    expect(raya.parentElement.className).toContain('text-ic-muted');
    click(raya); expect(calc()).toBeNull();
  });
});

describe('Fuerza', () => {
  it('diseño nuevo: solo la calculadora', async () => {
    await montar('work');
    fireEvent.click(await screen.findByRole('tab', { name: 'Fuerza' }, { timeout: 10000 })); // zona 10: abre en Cargar
    expect(await screen.findByPlaceholderText('Buscar ejercicio...', {}, { timeout: 10000 })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mis 1RM' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Placas' })).toBeNull();
  });
  it('diseño viejo: como estaba', async () => {
    await montar('work', false);
    expect(await screen.findByRole('button', { name: 'Mis 1RM' }, { timeout: 10000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Calculadora' })).toBeTruthy();
  });
});
