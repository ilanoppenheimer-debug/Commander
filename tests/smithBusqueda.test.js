// @vitest-environment jsdom
// La búsqueda de la calculadora de fuerza filtra por la etiqueta del ejercicio: el nombre viejo («multipower») tiene que seguir encontrando «Smith».
import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Mode1List } from '../src/components/calculator/Mode1List.jsx';

const ex = (equipment) => ({ name: 'RDL', equipment, sets: [{ type: 'top', weight: '100', reps: '5', rpe: '8', completed: true }] });
const day = (n) => new Date(Date.now() - n * 86400000).toISOString();
const history = [{ id: 'h1', completedAt: day(3), exercises: [ex('smith')] }, { id: 'h2', completedAt: day(2), exercises: [ex('barbell')] }];
beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe('Mode1List · «Smith» antes «Multipower»', () => {
  it.each(['smith', 'multipower', 'Multipower'])('buscar «%s» encuentra RDL · smith y no la de barra', (q) => {
    render(React.createElement(Mode1List, { history, barUnit: 'kg', onCalcRequest: () => {} }));
    fireEvent.change(screen.getByPlaceholderText('Buscar ejercicio...'), { target: { value: q } });
    expect(screen.getByText('RDL · smith')).toBeTruthy(); expect(screen.queryByText('RDL · barra')).toBeNull();
  });
});
