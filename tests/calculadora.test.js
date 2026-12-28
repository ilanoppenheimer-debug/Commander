// @vitest-environment jsdom
// Zona 10 (DISCOS.md): Cargar, Sumar, la hoja «Discos» y la pestaña. Solo «Diseño nuevo»; lo único que se guarda es qué discos hay.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within, act, waitFor } from '@testing-library/react';
import WorkTab from '../src/components/work/WorkTab.jsx';
import { useDesignStore } from '../src/stores/designStore.js';
import { useCalculatorStore, calculatorInitial, SIN_USO_MS } from '../src/stores/calculatorStore.js';
import App from '../src/App.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import { createBackup, restoreFromBackup } from '../src/services/backupService.js';
import * as sessions from '../src/stores/sessionStore.js';
import { DEFAULT_INVENTORY_STATE } from '../src/constants/gymConstants.js';

const INV = { kg: { 25: 6, 20: 4, 15: 4, 10: 4, 5: 4, 2.5: 4, 2: 0, 1.5: 0, 1.25: 4, 1: 0, 0.5: 0, 0.25: 0 }, lb: { 45: 8, 35: 4, 25: 4, 10: 6, 5: 4, 2.5: 4, 1.25: 2 } };
let inventory; let setInventory;
const props = (over = {}) => ({ workSubTab: 'strength', setWorkSubTab: vi.fn(), platesSubTab: 'target', setPlatesSubTab: vi.fn(), history: [], barUnit: 'kg', barWeight: 20, inventory, setInventory, globalIncrementOverrides: {}, ...over });
const mount = (over) => {
  let v;
  setInventory = vi.fn((f) => { inventory = f(inventory); v.rerender(h(WorkTab, props(over))); });
  v = render(h(WorkTab, props(over)));
  return v;
};
const tap = (name) => fireEvent.click(screen.getByRole('button', { name }));
const tab = (name) => fireEvent.click(screen.getByRole('tab', { name }));
const escribe = (txt) => [...txt].forEach((t) => fireEvent.click(within(screen.getByTestId('teclado-calculadora')).getByRole('button', { name: t })));
const barra = () => [...screen.getByTestId('barra-discos').querySelectorAll('[data-plate]')].map((e) => Number(e.dataset.plate));
const peso = () => screen.getByTestId('peso-objetivo').textContent;
const textoBarra = () => screen.getByTestId('barra-peso').textContent;
const editando = () => screen.queryByTestId('numero-barra');
const abrirBarra = () => fireEvent.click(screen.getByTestId('barra-peso'));
const limitar = (p) => screen.getAllByRole('button', { name: `Limitar disco de ${p} kg` }).at(-1);
const fila = () => screen.queryByRole('group', { name: /por lado, hoy/ });
const opciones = () => within(fila()).getAllByRole('button').map((b) => b.textContent);
const elegir = (n) => fireEvent.click(within(fila()).getByRole('button', { name: n }));
const hoja = () => screen.queryByRole('dialog', { name: 'Discos que hay' });
const abrirHoja = () => tap(/^Discos/);
const disco = (p, u = 'kg') => within(hoja()).getByRole('button', { name: new RegExp(`^Disco de ${p} ${u}(,|$)`) });
const listo = () => fireEvent.click(within(hoja()).getByRole('button', { name: 'LISTO' }));
const anillos = () => within(screen.getByTestId('botones-discos')).queryAllByRole('button').map((b) => b.textContent);

beforeEach(() => { inventory = structuredClone(INV); useCalculatorStore.setState(calculatorInitial()); useDesignStore.setState({ newDesign: true }); localStorage.clear(); });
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
  it('cada disco que hay se supone de sobra; 180 sin 25 ni 20 = 15 ×5 + 5', () => {
    inventory.kg = { ...inventory.kg, 25: 0, 20: 0, 15: 1 };
    mount(); escribe('180');
    expect(barra()).toEqual([15, 15, 15, 15, 15, 5]);
  });
  it('sin chips ni fila de saltos; a los lados del número, el salto chico de Ajustes → Teclado', () => {
    mount({ globalIncrementOverrides: { weight: { barbell: { small: 1.25, large: 10 } } } });
    expect(screen.queryByTestId('chip-disco')).toBeNull();
    expect(screen.getAllByTestId('paso').map((e) => e.textContent)).toEqual(['−1,25', '+1,25']);
    tap('+1,25');
    expect(peso()).toBe('101,25');
    expect(screen.getByTestId('fila-extra').textContent).toBe('');
  });
  it('si no calza, ofrece los dos pesos cercanos; con todos los discos apagados, la barra sola', () => {
    mount(); escribe('101');
    expect(screen.getByRole('status').textContent).toBe('No se arma con estos discos');
    expect(screen.getAllByTestId('peso-cercano').map((e) => e.textContent)).toEqual(['100', '102,5']);
    fireEvent.click(screen.getAllByTestId('peso-cercano')[1]);
    expect(peso()).toBe('102,5');
    cleanup(); inventory.kg = Object.fromEntries(Object.keys(INV.kg).map((p) => [p, 0]));
    mount();
    expect(screen.getAllByTestId('peso-cercano').map((e) => e.textContent)).toEqual(['20']);
  });
});

describe('límite de ese rato', () => {
  it('tocar un disco de la barra lo marca y ofrece 0, los menores que los puestos y Todos', () => {
    mount(); escribe('142,5');
    fireEvent.click(limitar('25'));
    expect(limitar('25').getAttribute('aria-pressed')).toBe('true');
    expect(opciones()).toEqual(['0', '1', 'Todos']);
    expect(fila().textContent).toContain('De 25 por lado, hoy');
    elegir('1');
    expect(fila()).toBeNull();
    expect(barra()).toEqual([25, 20, 15, 1.25]);
    expect(screen.getByTestId('punto-limites')).toBeTruthy();
    abrirHoja();
    expect(disco('25').textContent).toBe('25×1');
    tap('Quitar límites'); listo();
    expect(barra()).toEqual([25, 25, 10, 1.25]);
    expect(screen.queryByTestId('punto-limites')).toBeNull();
    expect(setInventory).not.toHaveBeenCalled();
  });
  it('con más de tres números, sin el texto: como máximo 0 y los cuatro más altos', () => {
    mount(); escribe('420');
    fireEvent.click(screen.getByRole('button', { name: 'Limitar disco de 25 kg, 8 iguales' })); // no caben de a uno: ×8
    expect(opciones()).toEqual(['0', '4', '5', '6', '7', 'Todos']);
    expect(screen.queryByText('De 25 por lado, hoy')).toBeNull();
  });
  it('la fila se cierra al escribir, al tocar fuera y al abrir la barra; elegir 0 quita el disco', () => {
    mount(); escribe('142,5');
    fireEvent.click(limitar('25')); escribe('0'); expect(fila()).toBeNull();
    escribe(''); tap('Borrar'); fireEvent.click(limitar('10')); fireEvent.click(screen.getByTestId('unidad')); expect(fila()).toBeNull();
    fireEvent.click(limitar('10')); abrirBarra(); expect(fila()).toBeNull();
    tap('LISTO');
    fireEvent.click(limitar('10')); elegir('0');
    expect(barra()).not.toContain(10);
  });
  it('apagar un disco en la hoja borra su límite', () => {
    mount(); escribe('142,5'); fireEvent.click(limitar('25')); elegir('1');
    abrirHoja(); fireEvent.click(disco('25')); fireEvent.click(disco('25')); listo();
    expect(barra()).toEqual([25, 25, 10, 1.25]);
    expect(screen.queryByTestId('punto-limites')).toBeNull();
  });
});

describe('barra', () => {
  it('57 en Cargar: el número grande es el de la barra, con la fila 20 · 15 · 10 · 0 y LISTO; el total no cambia', () => {
    mount(); escribe('157');
    abrirBarra();
    expect(screen.queryByTestId('peso-objetivo')).toBeNull();
    expect(screen.queryByTestId('paso')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Discos/ })).toBeNull();
    expect(screen.getByText('Peso de la barra o máquina, kg')).toBeTruthy();
    expect(screen.getByTestId('fila-extra').textContent).toBe('2015100LISTO');
    expect(editando().textContent).toBe('20');
    escribe('57');
    expect(editando().textContent).toBe('57');
    expect(editando().className).toContain('text-volt');
    expect(barra()).toEqual([25, 25]);
    expect(screen.queryByRole('button', { name: /^Limitar/ })).toBeNull(); // los discos no se tocan
    tap('LISTO');
    expect(editando()).toBeNull();
    expect(peso()).toBe('157');
    expect(textoBarra()).toBe('Barra 57 ▾');
    abrirBarra(); escribe('30'); tap('LISTO'); // el primer dígito reemplaza
    expect(textoBarra()).toBe('Barra 30 ▾');
    expect(peso()).toBe('157');
  });
  it('57 y 30 en Sumar: el total se recalcula con la barra', () => {
    mount(); tab('Sumar'); tap('Agregar disco de 25 kg');
    for (const [v, total] of [['57', '107'], ['30', '80']]) {
      abrirBarra();
      expect(screen.queryByTestId('total-suma')).toBeNull();
      expect(screen.queryByTestId('botones-discos')).toBeNull();
      expect(screen.queryByRole('button', { name: /^Sacar/ })).toBeNull();
      escribe(v);
      expect(editando().textContent).toBe(v);
      tap('LISTO');
      expect(screen.getByTestId('total-suma').textContent).toBe(total);
      expect(textoBarra()).toBe(`Barra ${v} ▾`);
    }
  });
  it('una barra rápida pone ese peso y el dígito siguiente lo reemplaza', () => {
    mount(); abrirBarra(); tap('15'); expect(editando().textContent).toBe('15'); escribe('8'); expect(editando().textContent).toBe('8');
  });
  it('al cambiar de unidad, 20 kg = 45 lb y 15 kg = 35 lb, en los dos sentidos; otra se convierte como siempre', () => {
    for (const [kg, lb] of [[20, '45'], [15, '35'], [30, '66,14']]) {
      mount({ barWeight: kg }); abrirHoja(); tap('lb'); listo();
      expect(textoBarra()).toBe(`Barra ${lb} ▾`);
      cleanup(); useCalculatorStore.setState(calculatorInitial());
    }
    for (const [lb, kg] of [[45, '20'], [35, '15']]) {
      mount({ barWeight: lb, barUnit: 'lb' }); abrirHoja(); tap('kg'); listo();
      expect(textoBarra()).toBe(`Barra ${kg} ▾`);
      cleanup(); useCalculatorStore.setState(calculatorInitial());
    }
  });
});

describe('Sumar', () => {
  it('sin «Discos ▾»; solo los anillos de los discos que hay; uno apagado en Cargar ya puesto sigue en la barra', () => {
    mount(); tab('Sumar');
    expect(screen.queryByRole('button', { name: /^Discos/ })).toBeNull();
    expect(anillos()).toEqual(['25', '20', '15', '10', '5', '2,5', '1,25']);
    expect(screen.queryByRole('button', { name: 'Vaciar' })).toBeNull();
    tap('Agregar disco de 25 kg');
    tab('Cargar'); abrirHoja(); fireEvent.click(disco('25')); listo(); tab('Sumar');
    expect(anillos()).not.toContain('25');
    expect(barra()).toEqual([25]);
    expect(screen.getByTestId('total-suma').textContent).toBe('70');
    tap('Vaciar'); expect(screen.getByTestId('total-suma').textContent).toBe('20');
  });
  it('«Usar lb» / «Usar kg» mezcla sin borrar lo puesto; la equivalencia solo entonces', () => {
    mount(); tab('Sumar');
    tap('Agregar disco de 25 kg'); tap('Agregar disco de 25 kg');
    expect(screen.getByTestId('total-otra').textContent).toBe('');
    tap('Usar lb');
    expect(screen.getByTestId('total-otra').textContent).toBe('');
    tap('Agregar disco de 45 lb');
    expect(screen.getByTestId('total-suma').textContent).toBe('160,8');
    expect(screen.getByTestId('total-otra').textContent).toBe('= 354,6 lb');
    tap('Sacar disco de 45 lb');
    expect(screen.getByTestId('total-suma').textContent).toBe('120');
    tap('Usar kg');
    expect(barra()).toEqual([25, 25]);
  });
  it('la barra va en la unidad de Equipo aunque Cargar esté en la otra', () => {
    mount(); abrirHoja(); tap('lb'); listo(); tab('Sumar');
    expect(textoBarra()).toBe('Barra 20 ▾');
    expect(screen.getByTestId('unidad').textContent).toBe('kg');
    abrirBarra(); escribe('15'); tap('LISTO');
    tab('Cargar');
    expect(textoBarra()).toBe('Barra 35 ▾');
  });
});

describe('Fuerza', () => {
  it('es la calculadora de 1RM de hoy, sin «Mis 1RM»', () => {
    mount(); tab('Fuerza');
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
    let v = mount(); fireEvent.click(limitar('25')); elegir('0');
    v.unmount(); vi.setSystemTime(Date.now() + SIN_USO_MS - 60000); // pasa la medianoche
    v = mount();
    expect(screen.getByTestId('punto-limites')).toBeTruthy();
    vi.setSystemTime(Date.now() + SIN_USO_MS);
    escribe('100'); // escribir no revisa
    expect(screen.getByTestId('punto-limites')).toBeTruthy();
    vi.setSystemTime(Date.now() + SIN_USO_MS);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(screen.queryByTestId('punto-limites')).toBeNull();
  });
});

describe('persistencia', () => {
  it('abrir, calcular, limitar o sumar no escribe nada', async () => {
    const todo = async () => JSON.stringify(await Promise.all(db.tables.map((t) => t.toArray())));
    await db.open(); const antes = await todo();
    const set = vi.fn(); localStorage.setItem = set;
    mount(); abrirHoja(); tap('lb'); tap('kg'); listo();
    escribe('142,5'); fireEvent.click(limitar('25')); elegir('1'); abrirBarra(); escribe('30'); tap('LISTO');
    tab('Sumar'); tap('Agregar disco de 10 kg'); tab('Fuerza'); tab('Cargar');
    expect(setInventory).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
    expect(await todo()).toBe(antes);
  });
  it('tocar un disco escribe solo ese: apagar 0, encender la cantidad de fábrica; la otra unidad igual', () => {
    mount(); abrirHoja();
    fireEvent.click(disco('20'));
    expect(inventory).toEqual({ kg: { ...INV.kg, 20: 0 }, lb: INV.lb });
    fireEvent.click(disco('20'));
    expect(inventory.kg[20]).toBe(DEFAULT_INVENTORY_STATE.kg[20]);
    tap('lb'); fireEvent.click(disco('45', 'lb'));
    expect(inventory.lb).toEqual({ ...INV.lb, 45: 0 });
    expect(setInventory).toHaveBeenCalledTimes(3);
  });

  it('en la app: un disco apagado sigue apagado al recargar y tras respaldar y restaurar', async () => {
    const guardado = async () => (await db.settings.get('inventory'))?.value;
    const abrirApp = async () => {
      sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
      useCalculatorStore.setState(calculatorInitial());
      render(h(App));
      await screen.findByTestId('calculadora-nueva', {}, { timeout: 10000 });
      abrirHoja();
    };
    await db.open();
    await setSetting('newDesign', true); await setSetting('activeTab', 'work'); await setSetting('inventory', structuredClone(INV));
    await abrirApp();
    fireEvent.click(disco('25'));
    await waitFor(async () => expect(await guardado()).toEqual({ kg: { ...INV.kg, 25: 0 }, lb: INV.lb }));
    cleanup(); await abrirApp();
    expect(disco('25').getAttribute('aria-pressed')).toBe('false');
    const respaldo = JSON.parse(JSON.stringify(await createBackup()));
    fireEvent.click(disco('25'));
    await waitFor(async () => expect((await guardado()).kg[25]).toBe(6));
    cleanup();
    await restoreFromBackup(respaldo);
    await abrirApp();
    expect(disco('25').getAttribute('aria-pressed')).toBe('false');
    expect((await guardado()).kg[25]).toBe(0);
  }, 40000);
});

describe('«atrás»', () => {
  const conAtras = () => {
    let watcher = null;
    window.CloseWatcher = class { constructor() { watcher = this; } destroy() { watcher = null; } };
    vi.useFakeTimers();
    return () => { act(() => { vi.advanceTimersByTime(1); }); act(() => { watcher.onclose(); }); };
  };
  it('cierra la hoja; en la barra, vuelve al total; y cierra la fila del disco', () => {
    const atras = conAtras(); mount();
    abrirHoja(); atras(); expect(hoja()).toBeNull();
    abrirBarra(); atras(); expect(editando()).toBeNull(); expect(peso()).toBe('100');
    fireEvent.click(limitar('25')); atras(); expect(fila()).toBeNull();
    tab('Sumar'); abrirBarra(); atras(); expect(editando()).toBeNull(); expect(screen.getByTestId('total-suma')).toBeTruthy();
    delete window.CloseWatcher;
  });
});
