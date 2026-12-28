// @vitest-environment jsdom
// Zona 10, PR 1: Cargar, Sumar y la pestaña. Solo «Diseño nuevo»; nada se escribe.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import WorkTab from '../src/components/work/WorkTab.jsx';
import { useDesignStore } from '../src/stores/designStore.js';
import { useCalculatorStore, calculatorInitial, SIN_USO_MS } from '../src/stores/calculatorStore.js';
import { db } from '../src/db/database.js';

const INV = { kg: { 25: 6, 20: 4, 15: 4, 10: 4, 5: 4, 2.5: 4, 1.25: 4 }, lb: { 45: 8, 35: 4, 25: 4, 10: 6, 5: 4, 2.5: 4, 1.25: 2 } };
const props = (over = {}) => ({ workSubTab: 'strength', setWorkSubTab: vi.fn(), platesSubTab: 'target', setPlatesSubTab: vi.fn(), history: [], barUnit: 'kg', barWeight: 20, inventory: INV, globalIncrementOverrides: {}, ...over });
const mount = (over) => render(h(WorkTab, props(over)));
const tap = (name) => fireEvent.click(screen.getByRole('button', { name }));
const escribe = (txt) => [...txt].forEach((t) => fireEvent.click(within(screen.getByTestId('teclado-calculadora')).getByRole('button', { name: t })));
const barra = () => [...screen.getByTestId('barra-discos').querySelectorAll('[data-plate]')].map((e) => Number(e.dataset.plate));
const peso = () => screen.getByTestId('peso-objetivo').textContent;
const chip = (n) => screen.getByRole('button', { name: new RegExp(`^Disco de ${n}, (sin límite|máximo)`) });

beforeEach(() => { useCalculatorStore.setState(calculatorInitial()); useDesignStore.setState({ newDesign: true }); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); useDesignStore.setState({ newDesign: false }); });

describe('diseño viejo', () => {
  it('apagado, la pestaña es la de antes', () => {
    useDesignStore.setState({ newDesign: false });
    mount();
    expect(screen.queryByTestId('calculadora-nueva')).toBeNull();
    expect(screen.getByRole('button', { name: 'Mis 1RM' })).toBeTruthy();
  });
});

describe('Cargar', () => {
  it('abre en 100; el primer dígito reemplaza; los discos se arman mientras se escribe', () => {
    mount();
    expect(peso()).toBe('100');
    expect(barra()).toEqual([25, 15]);
    escribe('142,5');
    expect(peso()).toBe('142,5');
    expect(barra()).toEqual([25, 25, 10, 1.25]);
  });
  it('tocar un disco de la barra lo limita; el chip lo dice; tocar el chip quita el límite', () => {
    mount(); escribe('142,5');
    fireEvent.click(screen.getAllByRole('button', { name: 'No tengo otro disco de 25 kg' })[1]);
    expect(barra()).toEqual([25, 20, 15, 1.25]);
    expect(chip('25').textContent).toBe('25×1');
    fireEvent.click(chip('25'));
    expect(barra()).toEqual([25, 25, 10, 1.25]);
    fireEvent.click(chip('25')); // sin límite → 0
    expect(barra()).not.toContain(25);
    expect(chip('25').getAttribute('aria-label')).toContain('máximo 0');
  });
  it('si no calza, ofrece los dos pesos cercanos; bajo la barra, la barra sola; vacío, nada', () => {
    mount(); escribe('101');
    expect(screen.getByRole('status').textContent).toBe('No se arma con estos discos');
    expect(screen.getAllByTestId('peso-cercano').map((e) => e.textContent)).toEqual(['100', '102,5']);
    fireEvent.click(screen.getAllByTestId('peso-cercano')[1]);
    expect(peso()).toBe('102,5');
    escribe('10');
    expect(screen.getAllByTestId('peso-cercano').map((e) => e.textContent)).toEqual(['20']);
    tap('Borrar'); tap('Borrar');
    expect(screen.queryByRole('status')).toBeNull();
  });
  it('los saltos son los de Ajustes → Teclado', () => {
    mount({ globalIncrementOverrides: { weight: { barbell: { small: 1.25, large: 10 } } } });
    expect(screen.getAllByTestId('salto').map((e) => e.textContent)).toEqual(['−10', '−1,25', '+1,25', '+10']);
    tap('+10');
    expect(peso()).toBe('110');
  });
  it('la barra se escribe aquí (30), con saltos 20 · 15 · 10 · 0; en lb, 45 · 35 · 15 · 0', () => {
    mount(); escribe('130');
    fireEvent.click(screen.getByTestId('barra-peso'));
    expect(screen.getAllByTestId('salto').map((e) => e.textContent)).toEqual(['20', '15', '10', '0']);
    escribe('30');
    expect(screen.getByTestId('barra-peso').textContent).toBe('Barra 30');
    expect(barra()).toEqual([25, 25]);
    expect(peso()).toBe('130');
    tap('Unidad kg');
    expect(screen.getAllByTestId('salto').map((e) => e.textContent)).toEqual(['45', '35', '15', '0']);
  });
  it('12 discos en el inventario: 12 chips en dos filas de 6', () => {
    mount({ inventory: { kg: Object.fromEntries([25, 20, 15, 10, 5, 2.5, 2, 1.5, 1.25, 1, 0.5, 0.25].map((p) => [p, 2])) } });
    const chips = screen.getAllByTestId('chip-disco');
    expect(chips).toHaveLength(12);
    expect(chips[0].parentElement.style.gridTemplateColumns).toContain('repeat(6, ');
  });
});

describe('Sumar', () => {
  it('mezcla kg y lb sin borrar lo puesto; total en la unidad de Equipo y la otra debajo', () => {
    mount();
    fireEvent.click(screen.getByRole('tab', { name: 'Sumar' }));
    tap('Agregar disco de 25 kg'); tap('Agregar disco de 25 kg');
    tap('Discos kg');
    expect(screen.getByRole('button', { name: 'Agregar disco de 1,25 lb' })).toBeTruthy();
    tap('Agregar disco de 45 lb');
    expect(screen.getByTestId('total-suma').textContent).toBe('160,8');
    expect(screen.getByTestId('total-otra').textContent).toBe('= 354,6 lb');
    tap('Sacar disco de 45 lb');
    expect(screen.getByTestId('total-suma').textContent).toBe('120');
    tap('Vaciar');
    expect(screen.getByTestId('total-suma').textContent).toBe('20');
  });
  it('12 discos en kg, y la barra es la misma de Cargar, con LISTO', () => {
    mount(); fireEvent.click(screen.getByRole('tab', { name: 'Sumar' }));
    expect(within(screen.getByTestId('botones-discos')).getAllByRole('button')).toHaveLength(12);
    fireEvent.click(screen.getByTestId('barra-peso')); escribe('15'); tap('LISTO');
    fireEvent.click(screen.getByRole('tab', { name: 'Cargar' }));
    expect(screen.getByTestId('barra-peso').textContent).toBe('Barra 15 ▾');
  });
});

describe('Fuerza', () => {
  it('es la calculadora de 1RM de hoy, sin «Mis 1RM»', () => {
    mount(); fireEvent.click(screen.getByRole('tab', { name: 'Fuerza' }));
    expect(screen.getByText('Reps')).toBeTruthy(); expect(screen.getByText('RPE (opcional)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mis 1RM' })).toBeNull();
  });
});

describe('memoria', () => {
  it('cambiar de pestaña conserva el peso y la barra', () => {
    const v = mount(); escribe('80'); v.unmount(); mount();
    expect(peso()).toBe('80');
  });
  it('el límite dura menos de 6 horas sin usar; se revisa al abrir y al volver, no en cada toque', () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-28T23:00:00'));
    let v = mount(); fireEvent.click(chip('25'));
    v.unmount(); vi.setSystemTime(Date.now() + SIN_USO_MS - 60000); // pasa la medianoche
    v = mount();
    expect(chip('25').getAttribute('aria-label')).toContain('máximo 0');
    vi.setSystemTime(Date.now() + SIN_USO_MS);
    fireEvent.click(chip('20')); // un toque no revisa
    expect(chip('25').getAttribute('aria-label')).toContain('máximo 0');
    vi.setSystemTime(Date.now() + SIN_USO_MS);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(chip('25').getAttribute('aria-label')).toContain('sin límite');
  });
  it('usarla no escribe en Dexie ni en localStorage', async () => {
    const conteo = async () => Promise.all(db.tables.map((t) => t.count()));
    await db.open(); const antes = await conteo();
    const set = vi.fn(); localStorage.setItem = set;
    mount(); escribe('142,5'); fireEvent.click(chip('25')); fireEvent.click(screen.getByTestId('barra-peso')); escribe('30'); tap('Unidad kg');
    fireEvent.click(screen.getByRole('tab', { name: 'Sumar' })); tap('Agregar disco de 10 kg');
    expect(set).not.toHaveBeenCalled();
    expect(await conteo()).toEqual(antes);
  });
});

describe('«atrás»', () => {
  it('cierra primero el teclado de la barra', async () => {
    let watcher = null;
    window.CloseWatcher = class { constructor() { watcher = this; } destroy() { watcher = null; } };
    vi.useFakeTimers();
    mount();
    fireEvent.click(screen.getByTestId('barra-peso'));
    act(() => { vi.advanceTimersByTime(1); });
    act(() => { watcher.onclose(); });
    expect(screen.getByTestId('barra-peso').getAttribute('aria-pressed')).toBe('false');
    delete window.CloseWatcher;
  });
});
