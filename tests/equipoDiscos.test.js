// @vitest-environment jsdom
// TECLADO.md §4 y §1: sin migración ni escrituras. Con cantidades raras (1, 3, 0, disco ausente), abrir la app, la sesión, la calculadora y Ajustes
// deja el inventario idéntico byte a byte; en «Discos que hay» solo cambia el disco que se toca. Datos inventados.
import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { db } from '../src/db/database.js';
import { useSessionStore } from '../src/stores/sessionStore.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { useCalculatorStore } from '../src/stores/calculatorStore.js';

const RARO = { kg: { 25: 1, 20: 3, 15: 0, 10: 2 }, lb: { 45: 0 } };
const dormir = (ms = 80) => act(() => new Promise((r) => setTimeout(r, ms)));
const guardado = async () => JSON.stringify((await db.settings.get('inventory')).value);
const boton = (name) => screen.getByRole('button', { name });
const tab = (name) => within(screen.getByRole('navigation', { name: 'Secciones' })).getByRole('button', { name });
const teclado = () => within(screen.getByRole('dialog', { name: 'Teclado' }));
const toca = async (el) => { fireEvent.click(el); await dormir(); };
let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
afterEach(() => cleanup());

describe('el inventario guardado', () => {
  it('no cambia al abrir la app, la sesión, la calculadora ni Ajustes; solo al tocar un disco', async () => {
    await db.open();
    await db.settings.bulkPut([{ key: 'newDesign', value: true }, { key: 'inventory', value: RARO }, { key: 'activeTab', value: 'routines' }]);
    const antes = await guardado();
    const set = { id: 's', type: 'normal', weight: '170', reps: '5', rpe: '8', completed: false };
    useSessionStore.getState().startSession({ name: 'Prueba', exercises: [{ id: 'e', name: 'Sentadilla', equipment: 'barbell', sets: [set] }] });
    render(React.createElement(App));
    await dormir(1500);
    expect(useDesignStore.getState().newDesign).toBe(true);

    expect(screen.getAllByTestId('load-barbell').length).toBeGreaterThan(0);
    await toca(screen.getAllByLabelText('Editar serie 1')[0]);
    await toca(teclado().getByRole('button', { name: 'Calculadora' }));
    expect(screen.getByTestId('disc-panel')).toBeTruthy();
    await toca(teclado().getByRole('button', { name: 'Cerrar' }));
    await dormir(400);
    await toca(tab('Calculadora'));
    expect(screen.getByTestId('calculadora-nueva')).toBeTruthy();
    await toca(boton('Discos ▾'));
    await toca(boton('LISTO'));
    await act(async () => { useSessionStore.setState({ session: null }); });
    await toca(tab('Ahora'));
    await dormir(400);
    await toca(boton('Configuración'));
    await toca(boton('Equipo'));
    expect(screen.queryByText('Inventario de discos')).toBeNull();
    expect(screen.queryByText(/discos configurados/)).toBeNull();
    await toca(boton('Discos que hay'));
    expect(screen.getByRole('dialog', { name: 'Discos que hay' })).toBeTruthy();
    expect(await guardado()).toBe(antes);

    await toca(boton(/^Disco de 10 kg/)); // apagar: solo ese disco
    await dormir(400);
    const despues = JSON.parse(await guardado());
    expect(despues.kg[10]).toBe(0);
    // Al tocar un disco se guarda como siempre: lo que había, tal cual, y los de fábrica para lo que faltaba.
    for (const [p, n] of Object.entries(RARO.kg)) expect(despues.kg[p], p).toBe(p === '10' ? 0 : n);
    expect(despues.lb[45]).toBe(0);
    await toca(boton('LISTO'));
    expect(screen.queryByRole('dialog', { name: 'Discos que hay' })).toBeNull();
    expect(boton('Discos que hay')).toBeTruthy(); // Ajustes sigue abierto
    expect(useCalculatorStore.getState().limites.kg).toEqual({});
  }, 30000);
});
