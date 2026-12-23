// @vitest-environment jsdom
// RPE 0 (número o texto) = sin anotar: no se escribe en ningún texto ni pantalla. Las series nacen con rpe 0.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { ex, session } from './fixtures/builders.js';
import { formatRpe, formatSetSummary } from '../src/utils/formatters.js';
import { isUnsetRpe } from '../src/utils/rpe.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { generateBlockReport } from '../src/utils/blockReport.js';
import { Mode2Calc } from '../src/components/calculator/Mode2Calc.jsx';
import { Exercise1RMDetail } from '../src/components/calculator/Exercise1RMDetail.jsx';
import ExerciseHistoryModal from '../src/components/modals/ExerciseHistoryModal.jsx';

const mock = vi.hoisted(() => ({ history: [], blocks: [] }));
vi.mock('../src/db/database', () => ({
  db: { history: {
    orderBy: () => ({ reverse: () => ({ toArray: async () => [...mock.history] }) }),
    toArray: async () => [...mock.history],
  } },
}));
vi.mock('../src/db/blocks', () => ({ getActiveBlocks: async () => mock.blocks, getSessionCountsByBlock: async () => new Map() }));

const NOW = '2026-06-15T15:00:00Z';
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW)); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const UNSET = [0, '0', '0.0', '', null, undefined];
const BLOCK = { id: 'b', name: 'Bloque', type: 'intensification', status: 'active', startedAt: '2026-05-01T12:00:00.000Z', appliesTo: ['main_lift'], params: { repsRange: [3, 6], rpeRange: [7, 9] } };
const set = (rpe) => ({ id: 's', type: 'normal', weight: '100', reps: '5', rpe, completed: true });
const hist = (rpe) => [3, 10].map((d) => session(new Date(Date.parse(NOW) - d * 86400000).toISOString(), [ex('Sentadilla', 'barbell', { tag: 'main_lift', sets: [set(rpe)] })], { name: 'PIERNA', historyId: `h${d}`, blockIds: ['b'] }));

describe('texto', () => {
  it('un solo criterio', () => {
    for (const v of UNSET) { expect(isUnsetRpe(v)).toBe(true); expect(formatRpe(v)).toBe('—'); expect(formatSetSummary(set(v))).toBe('100 kg × 5'); }
    for (const v of [8, '8', '6.5']) { expect(isUnsetRpe(v)).toBe(false); expect(formatSetSummary(set(v))).toBe(`100 kg × 5 @ RPE ${v}`); }
  });

  it('reporte de sesión, reporte de bloque y CONTEXTO: con 0 salen igual que vacío', async () => {
    const { generateCoachContext } = await import('../src/utils/routineImport/contextGenerator.js');
    mock.blocks = [BLOCK];
    const out = async (rpe) => { mock.history = hist(rpe); return [generateSessionReport(mock.history[0], { blocks: [BLOCK], allSessions: mock.history }), generateBlockReport(BLOCK, mock.history, [BLOCK]), await generateCoachContext()]; };
    const empty = await out('');
    for (const t of empty) expect(t).toContain('100 kg × 5');
    for (const v of [0, '0']) expect(await out(v)).toEqual(empty);
    expect((await out(8))[0]).toContain('@ RPE 8');
  });
});

describe('pantallas', () => {
  const text = () => document.body.textContent;
  it.each([0, '0'])('Mis 1RM (detalle) e historial del ejercicio no muestran «RPE %j»', (v) => {
    render(React.createElement(Exercise1RMDetail, { exerciseName: 'Sentadilla', history: hist(v), timeframe: { weeks: 12 }, barUnit: 'kg', onBack() {}, onCalcRequest() {} }));
    expect(text()).toContain('100kg × 5'); expect(text()).not.toContain('RPE 0'); cleanup();
    render(React.createElement(ExerciseHistoryModal, { exName: 'Sentadilla', history: hist(v), barUnit: 'kg', onClose() {} }));
    expect(text()).toContain('5 reps'); expect(text()).not.toContain('RPE 0');
  });

  it.each([0, '0'])('calculadora con RPE %j: no lo precarga y avisa Epley; si lo escriben también avisa', (v) => {
    render(React.createElement(Mode2Calc, { history: hist(v), barUnit: 'kg', preselectedExercise: 'Sentadilla' }));
    const rpe = screen.getByPlaceholderText('—');
    expect(rpe.value).toBe(''); expect(text()).toContain('Usando Epley (sin RPE)');
  });

  it('calculadora con un 0 escrito a mano: avisa Epley; con 8 no', async () => {
    const { fireEvent } = await import('@testing-library/react');
    render(React.createElement(Mode2Calc, { history: hist(8), barUnit: 'kg', preselectedExercise: 'Sentadilla' }));
    const rpe = screen.getByPlaceholderText('—');
    expect(rpe.value).toBe('8'); expect(text()).not.toContain('Usando Epley');
    fireEvent.change(rpe, { target: { value: '0' } }); expect(text()).toContain('Usando Epley (sin RPE)');
  });

  it('calculadora eligiendo el ejercicio en la lista: tampoco precarga el 0', async () => {
    const { fireEvent } = await import('@testing-library/react');
    render(React.createElement(Mode2Calc, { history: hist(0), barUnit: 'kg' }));
    fireEvent.focus(screen.getByPlaceholderText('Buscar ejercicio...'));
    fireEvent.mouseDown(screen.getByText('Sentadilla'));
    expect(screen.getByPlaceholderText('100').value).toBe('100');
    expect(screen.getByPlaceholderText('—').value).toBe(''); expect(text()).toContain('Usando Epley (sin RPE)');
  });
});
