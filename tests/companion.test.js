// @vitest-environment jsdom
// Zona 6 · H1: FC o dificultad la dice lo guardado en la serie, no la configuración actual del ejercicio; en cada lector.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { companionKind, isValidHr } from '../src/utils/companion.js';
import { formatSetSummary } from '../src/utils/formatters.js';
import { formatPlainSet, buildExerciseShareText } from '../src/utils/exerciseHistoryLines.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { generateBlockReport } from '../src/utils/blockReport.js';
import { generateCoachContext } from '../src/utils/routineImport/contextGenerator.js';
import { saveExerciseMeta } from '../src/constants/exerciseMetadata.js';
import { db } from '../src/db/database.js';
import { TimedSetListNew } from '../src/components/session-new/TimedSetListNew.jsx';
import { TimedSetRow } from '../src/components/session/TimedSetRow.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import SessionDetailModal from '../src/components/history/SessionDetailModal.jsx';

const serie = (v, extra = {}) => ({ type: 'normal', seconds: 45, companionValue: v, completed: true, ...extra });
const CONFIGS = ['difficulty', 'hr', undefined];

describe('qué es cada valor', () => {
  it.each([
    ['1', 'difficulty'], ['2', 'difficulty'], [3, 'difficulty'], ['30', 'hr'], [142, 'hr'], ['250', 'hr'], ['', null], [null, null], [undefined, null],
  ])('%o → %s con cualquier configuración', (v, kind) => { for (const c of CONFIGS) expect(companionKind(v, c)).toBe(kind); });
  it.each(['0', '4', '29', '251', '2.5', 'x'])('%s → lo que diga la configuración', (v) => {
    expect(companionKind(v, 'hr')).toBe('hr'); expect(companionKind(v, 'difficulty')).toBe('difficulty'); expect(companionKind(v, undefined)).toBeNull();
  });
  it('la FC que se acepta: 30 a 250', () => {
    expect([29, 30, 250, 251, 2].map(isValidHr)).toEqual([false, true, true, false, false]);
  });
  it('en el texto de una serie', () => {
    expect(formatSetSummary(serie('2'), 'kg', 'hr')).toBe('45 s · Media');
    expect(formatSetSummary(serie('142'), 'kg', 'difficulty')).toBe('45 s · 142 bpm');
    expect(formatSetSummary(serie('142'), 'kg')).toBe('45 s · 142 bpm');
    expect(formatSetSummary(serie('4'), 'kg', 'difficulty')).toBe('45 s');
    expect(formatSetSummary(serie('142'), 'kg', false)).toBe('45 s');
    expect(formatPlainSet(serie('2'))).toBe('45 s'); // como antes: esa línea no lleva compañero
  });
});

const PLANCHA = 'Plancha Zz'; const BICI = 'Bicicleta Zz';
const sesion = {
  historyId: 'h1', name: 'CORE', completedAt: new Date(Date.now() - 86400000).toISOString(), blockIds: ['b1'],
  exercises: [
    { id: 'p', name: PLANCHA, tag: 'main_lift', sets: [serie('2')] }, // configurada hoy como FC: se leía «2 bpm»
    { id: 'b', name: BICI, tag: 'main_lift', sets: [serie('142', { seconds: 600 })] }, // configurada hoy como dificultad: los bpm desaparecían
  ],
};
const bloque = { id: 'b1', name: '1A', status: 'active', startedAt: new Date(Date.now() - 30 * 86400000).toISOString(), appliesTo: ['main_lift'] };

beforeEach(async () => {
  localStorage.clear?.();
  await Promise.all(db.tables.map((t) => t.clear()));
  saveExerciseMeta(PLANCHA, { measurement: 'time', companion: 'hr' });
  saveExerciseMeta(BICI, { measurement: 'time', companion: 'difficulty' });
});
afterEach(() => cleanup());

const bien = (texto) => {
  expect(texto).toContain('Media'); expect(texto).toContain('142 bpm');
  expect(texto).not.toMatch(/\b2 bpm/);
};

describe('cada lector de textos', () => {
  it('reporte de sesión', () => bien(generateSessionReport(sesion)));
  it('reporte de bloque', () => bien(generateBlockReport(bloque, [sesion])));
  it('contexto', async () => { await db.history.add(structuredClone(sesion)); bien(await generateCoachContext()); });
  it('historial por ejercicio', () => bien(`${buildExerciseShareText(PLANCHA, [sesion])}\n${buildExerciseShareText(BICI, [sesion])}`));
});

describe('en pantalla', () => {
  it('detalle: cada ejercicio dice lo guardado, también en el encabezado', () => {
    render(h(SessionDetailModal, { session: sesion, onClose: () => {} }));
    const texto = document.body.textContent;
    bien(texto);
    expect(texto).toContain('Tiempo · Dificultad'); expect(texto).toContain('Tiempo · FC');
  });
  it('detalle: con los dos tipos en un ejercicio, el encabezado dice solo «Tiempo»', () => {
    render(h(SessionDetailModal, { session: { ...sesion, exercises: [{ id: 'p', name: PLANCHA, sets: [serie('2'), serie('130')] }] }, onClose: () => {} }));
    const th = [...document.querySelectorAll('th')].map((e) => e.textContent);
    expect(th).toContain('Tiempo'); expect(document.body.textContent).toContain('130 bpm');
  });

  const lista = (v, companion) => render(h(TimedSetListNew, { exercise: { id: 'e', name: 'x', sets: [serie(v)] }, currentIndex: 2, companion, actions: {} }));
  it('lista nueva: dificultad guardada con el ejercicio en FC', () => {
    lista('2', 'hr');
    expect(screen.getByLabelText('Dificultad 2')).toBeTruthy(); expect(document.querySelector('svg.lucide-heart')).toBeNull();
  });
  it('lista nueva: FC guardada con el ejercicio en dificultad', () => {
    lista('142', 'difficulty');
    expect(document.body.textContent).toContain('142'); expect(screen.queryByLabelText(/^Dificultad/)).toBeNull();
  });

  const fila = (set, companion, onUpdateField = () => {}) => render(h(ConfirmProvider, null, h(TimedSetRow, {
    set, setIndex: 1, exerciseId: 'e', companion, onUpdateField, onToggleCompleted: () => {}, onCycleType: () => {}, onRemove: () => {}, onDelete: () => {}, getHistorySeconds: () => 0,
  })));
  const celda = () => screen.getByLabelText('Compañero (dificultad / FC)');
  it('vista actual, serie hecha: muestra lo guardado', () => {
    fila(serie('142'), 'difficulty');
    expect(celda().textContent).toBe('142 bpm');
    cleanup(); fila(serie('2'), 'hr');
    expect(screen.getByLabelText('Dificultad 2').className).not.toContain('bg-transparent');
    cleanup(); fila(serie('2'), undefined);
    expect(screen.getByLabelText('Dificultad 2')).toBeTruthy();
  });
  it('vista actual, serie por hacer: ofrece lo configurado', () => {
    fila(serie('142', { completed: false }), 'difficulty');
    expect(screen.getByLabelText('Dificultad 1')).toBeTruthy();
  });
  it('vista actual: la FC fuera de 30–250 no se guarda y se avisa', () => {
    vi.useFakeTimers();
    const guardar = vi.fn();
    fila(serie('', { completed: false }), 'hr', guardar);
    const escribir = (v) => {
      fireEvent.click(celda());
      const input = celda().querySelector('input');
      fireEvent.change(input, { target: { value: v } }); fireEvent.blur(input);
    };
    escribir('2'); expect(guardar).not.toHaveBeenCalled(); expect(screen.getByRole('alert').textContent).toBe('30–250');
    act(() => { vi.advanceTimersByTime(3000); }); expect(screen.queryByRole('alert')).toBeNull();
    escribir('251'); expect(guardar).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(3000); });
    escribir('30'); expect(guardar).toHaveBeenCalledWith('companionValue', '30');
    vi.useRealTimers();
  });
});
