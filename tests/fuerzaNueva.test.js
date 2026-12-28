// @vitest-environment jsdom
// Zona 10, Fuerza (FUERZA.md): la tabla sale de calcWorkWeight, a 2,5. Datos inventados; no se guarda nada.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import CalculadoraNew from '../src/components/calculadora/CalculadoraNew.jsx';
import { CalculadoraSobre } from '../src/components/history/CalculadoraSobre.jsx';
import { useCalculatorStore, calculatorInitial } from '../src/stores/calculatorStore.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { calcWorkWeight, estimate1RM } from '../src/utils/strengthMath.js';
import { tableReps } from '../src/components/session-new/forceTable.js';
import { db } from '../src/db/database.js';

const REPS = [1, 2, 3, 4, 5, 6, 8, 10];
const a25 = (w) => String(Math.round(w / 2.5) * 2.5).replace('.', ',');
const mount = () => render(h(CalculadoraNew, { barUnit: 'kg', barWeight: 20, inventory: { kg: { 25: 2, 20: 2, 10: 2, 5: 2, 2.5: 2 }, lb: {} }, setInventory: vi.fn() }));
const poner = (kg, reps, rpe) => useCalculatorStore.setState({ tab: 'fuerza', fuerza: { kg, reps, rpe } });
const tap = (name) => fireEvent.click(screen.getByRole('button', { name }));
const escribe = (txt) => [...txt].forEach((t) => fireEvent.click(within(screen.getByTestId('teclado-calculadora')).getByRole('button', { name: t })));
const celda = (n, c) => screen.getByTestId(`celda-${n}-${c}`);
const uno = () => screen.getByTestId('uno-rm').textContent;
const cinco = () => screen.getAllByTestId('una-de-cinco').map((e) => e.textContent);
const marcadas = () => [...document.querySelectorAll('[aria-current="true"]')].map((e) => e.dataset.testid);
const revisarTabla = (oneRM, rpes) => { for (const n of REPS) for (const c of rpes) expect(celda(n, c).textContent, `${n}@${c}`).toBe(a25(calcWorkWeight(oneRM, n, c))); };

beforeEach(() => { useCalculatorStore.setState(calculatorInitial()); useDesignStore.setState({ newDesign: true }); });
afterEach(() => { cleanup(); vi.useRealTimers(); delete window.CloseWatcher; useDesignStore.setState({ newDesign: false }); });

describe('la tabla', () => {
  it('140 × 3 @8 = 160; cada celda es calcWorkWeight a 2,5, y la serie escrita va en blanco', () => {
    poner('140', '3', '8'); mount();
    expect(uno()).toBe('160');
    expect(screen.getByTestId('rotulo-1rm').textContent).toBe('1RM estimado, kg');
    expect(screen.getAllByTestId('fila-reps')).toHaveLength(8);
    revisarTabla(estimate1RM(140, 3, 8), [7, 8, 9]);
    expect(marcadas()).toEqual(['celda-3-8']);
  });
  it('tocar el encabezado alterna con los RPE medios', () => {
    poner('140', '3', '8.5'); mount();
    expect(marcadas()).toEqual([]); // @8,5 no está a la vista
    fireEvent.click(screen.getByTestId('encabezado'));
    expect(screen.getByTestId('encabezado').textContent).toBe('@7,5@8,5@9,5');
    revisarTabla(estimate1RM(140, 3, 8.5), [7.5, 8.5, 9.5]);
    expect(marcadas()).toEqual(['celda-3-8.5']);
    fireEvent.click(screen.getByTestId('encabezado'));
    expect(screen.getByTestId('encabezado').textContent).toBe('@7@8@9');
  });
  it('sin RPE: Epley y el aviso', () => {
    poner('100', '5', ''); mount();
    expect(uno()).toBe(String(Math.round(100 * (1 + 5 / 30))));
    expect(screen.getByText('Sin RPE: como al fallo')).toBeTruthy();
    expect(marcadas()).toEqual([]);
  });
  it('RPE escrito menor que 6: su aviso, con el mismo cálculo', () => {
    poner('100', '5', '5'); mount();
    expect(screen.getByText('RPE menor que 6: como al fallo')).toBeTruthy();
    expect(screen.queryByText('Sin RPE: como al fallo')).toBeNull();
    expect(uno()).toBe(String(Math.round(estimate1RM(100, 5, null))));
    cleanup(); poner('100', '5', '6'); mount();
    expect(screen.queryByText(/como al fallo/)).toBeNull();
  });
  it('sin kg o sin reps: «—» en el número y en la tabla, y nada se toca', () => {
    for (const [kg, reps] of [['', '5'], ['100', '']]) {
      poner(kg, reps, '8'); mount();
      expect(uno()).toBe('—');
      expect(celda(1, 7).textContent).toBe('—');
      expect(celda(10, 9).tagName).toBe('SPAN');
      cleanup();
    }
  });
});

describe('escribir', () => {
  it('el teclado reemplaza la tabla; el primer dígito reemplaza; quedan el 1RM y cinco cargas', () => {
    poner('140', '3', '8'); mount();
    fireEvent.click(screen.getByTestId('campo-kg'));
    expect(screen.queryByTestId('tabla')).toBeNull();
    escribe('145');
    expect(uno()).toBe(String(Math.round(145 / 0.875)));
    expect(cinco()).toEqual(tableReps('3').map((n) => `${n} @8${a25(calcWorkWeight(145 / 0.875, n, 8))}`));
    fireEvent.click(screen.getByTestId('campo-reps')); escribe('8');
    expect(cinco().map((t) => t.split(' ')[0])).toEqual(tableReps('8').map(String));
    fireEvent.click(screen.getByTestId('campo-reps')); escribe(',5'); // las reps no llevan coma
    expect(screen.getByTestId('campo-reps').textContent).toBe('Reps5');
    tap('LISTO');
    expect(screen.getByTestId('tabla')).toBeTruthy();
    expect(useCalculatorStore.getState().fuerza).toEqual({ kg: '145', reps: '5', rpe: '8' });
  });
  it('RPE 7,5 se usa tal cual; sin RPE, menor que 6 o mayor que 10, las cinco van a @8', () => {
    poner('140', '3', ''); mount();
    fireEvent.click(screen.getByTestId('campo-rpe'));
    expect(cinco()[0]).toContain('1 @8');
    escribe('7,5'); expect(cinco()[0]).toContain('1 @7,5');
    for (const v of ['5', '11']) { fireEvent.click(screen.getByTestId('campo-rpe')); escribe(v); expect(cinco()[0]).toContain('1 @8'); }
  });
  it('lo escrito sigue al cambiar de pestaña y no se guarda nada', async () => {
    await db.open();
    const todo = async () => JSON.stringify(await Promise.all(db.tables.map((t) => t.toArray())));
    const antes = await todo(); const set = vi.fn(); localStorage.setItem = set;
    poner('', '', ''); mount();
    fireEvent.click(screen.getByTestId('campo-kg')); escribe('90'); tap('LISTO');
    fireEvent.click(screen.getByRole('tab', { name: 'Sumar' })); fireEvent.click(screen.getByRole('tab', { name: 'Fuerza' }));
    expect(screen.getByTestId('campo-kg').textContent).toBe('Kg90');
    expect(set).not.toHaveBeenCalled(); expect(await todo()).toBe(antes);
  });
});

describe('tocar una carga', () => {
  it('abre Cargar con ese peso, desde la tabla y desde las cinco', () => {
    poner('140', '3', '8'); mount();
    fireEvent.click(celda(1, 9));
    expect(screen.getByRole('tab', { name: 'Cargar' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('peso-objetivo').textContent).toBe('152,5');
    fireEvent.click(screen.getByRole('tab', { name: 'Fuerza' }));
    fireEvent.click(screen.getByTestId('campo-kg'));
    fireEvent.click(screen.getAllByTestId('una-de-cinco')[0]);
    expect(screen.getByTestId('peso-objetivo').textContent).toBe('147,5');
  });
});

const HISTORIA = [{ completedAt: new Date(Date.now() - 86400000).toISOString(), exercises: [{ name: 'Sentadilla', equipment: 'barbell', sets: [{ weight: '140', reps: '3', rpe: '8' }] }, { name: 'Remo', equipment: 'landmine', sets: [{ weight: '60', reps: '8', rpe: '8' }] }] }];
const sobre = (implemento, name = 'Sentadilla', onClose = vi.fn()) => render(h(CalculadoraSobre, { history: HISTORIA, barUnit: 'kg', ejercicio: { name, equipment: null, implemento }, onClose }));

describe('desde Progreso', () => {
  it('trae la mejor serie, con nombre e implemento, y no pisa la pestaña', () => {
    poner('90', '5', '7'); sobre('barbell');
    expect(screen.getByRole('heading', { name: 'Sentadilla' })).toBeTruthy();
    expect(screen.getByTestId('rotulo-1rm').textContent).toBe('1RM estimado, kg · Barra');
    expect(uno()).toBe('160');
    expect(screen.queryByRole('tablist')).toBeNull();
    fireEvent.click(screen.getByTestId('campo-kg')); escribe('100'); tap('LISTO');
    expect(useCalculatorStore.getState().fuerza).toEqual({ kg: '90', reps: '5', rpe: '7' });
  });
  it('Cargar encima parte con la barra de Equipo, y lo que se cambie ahí no pasa a la pestaña', async () => {
    useCalculatorStore.getState().usar({ barra: { valor: '57', unit: 'kg' } });
    sobre('barbell'); fireEvent.click(celda(1, 9));
    await screen.findByTestId('peso-objetivo');
    expect(screen.getByTestId('barra-peso').textContent).toBe('Barra 20 ▾');
    fireEvent.click(screen.getByTestId('barra-peso'));
    fireEvent.click(screen.getAllByTestId('barra-rapida')[1]); tap('LISTO');
    expect(screen.getByTestId('barra-peso').textContent).toBe('Barra 15 ▾');
    expect(useCalculatorStore.getState().barra).toEqual({ valor: '57', unit: 'kg' });
  });
  it('las cargas se tocan solo con barra y smith', () => {
    for (const [imp, se] of [['barbell', true], ['smith', true], ['landmine', false], ['dumbbell', false], [null, false]]) {
      sobre(imp);
      expect(celda(1, 9).tagName, String(imp)).toBe(se ? 'BUTTON' : 'SPAN');
      cleanup();
    }
  });
  it('tocar una carga abre Cargar encima, sin pestañas ni «Discos»; «atrás»: teclado, Cargar, Fuerza', async () => {
    let watcher = null;
    window.CloseWatcher = class { constructor() { watcher = this; } destroy() { watcher = null; } };
    const cerrar = vi.fn();
    sobre('barbell', 'Sentadilla', cerrar);
    const atras = async () => { await act(() => new Promise((r) => setTimeout(r, 5))); act(() => { watcher.onclose(); }); };
    fireEvent.click(celda(1, 9));
    const encima = await screen.findByTestId('peso-objetivo');
    expect(encima.textContent).toBe('152,5');
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Discos/ })).toBeNull();
    fireEvent.click(screen.getByTestId('barra-peso'));
    await atras(); // la barra
    expect(screen.queryByTestId('numero-barra')).toBeNull(); expect(screen.getByTestId('cargar-encima')).toBeTruthy();
    await atras(); // Cargar
    expect(screen.queryByTestId('cargar-encima')).toBeNull();
    fireEvent.click(screen.getByTestId('campo-reps'));
    await atras(); // el teclado de Fuerza
    expect(screen.getByTestId('tabla')).toBeTruthy(); expect(cerrar).not.toHaveBeenCalled();
    await atras(); // Fuerza
    expect(cerrar).toHaveBeenCalledTimes(1);
  });
});
