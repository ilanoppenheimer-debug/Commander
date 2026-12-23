// @vitest-environment jsdom
// Cierre automático del ejercicio (vista nueva): finishedAt al marcar la última serie, y sus reaperturas.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, within, fireEvent } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { closeLastExercise } from '../src/utils/closeLastExercise.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '50', reps: '5', rpe: '8', completed: false, ...extra });
const ex = (id, name, n, extra = {}) => ({ id, name, equipment: 'barbell', restSeconds: 60, sets: Array.from({ length: n }, (_, i) => st(`${id}-${i}`)), ...extra });
let a;
const start = async (exercises, view = 'new') => { a = await boot({ routine: { name: 'T', exercises }, view }); };
const session = () => a.store();
const fin = () => session().exercises.map((e) => e.finishedAt ?? null);
const at = (i) => fin()[i];
const hecha = async () => { await a.clickRole(/^HECHA/); };
const wait = (s) => a.wait(s * 1000);
const minutes = (m) => vi.setSystemTime(new Date(Date.now() + m * 60000));
const uncheck = (i = 0) => a.click(screen.getAllByLabelText('Desmarcar')[i]);
const open = async (name) => { const row = screen.queryByRole('button', { name: new RegExp(name) }); if (row) await a.click(row); }; // si ya está abierta no hay fila que tocar

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
afterAll(() => vi.useRealTimers());
afterEach(async () => {
  a?.stop(); a = null;
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

describe('ejercicio suelto', () => {
  it('cierra al marcar la última serie, con la hora de ese momento, y no antes', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 1)]);
    await hecha(); expect(fin()).toEqual([null, null]);
    minutes(3); const now = new Date().toISOString().slice(0, 16);
    await hecha(); expect(at(0).slice(0, 16)).toBe(now); expect(at(1)).toBeNull();
  });

  it('nunca pisa una hora que ya existe (cerrado antes con «Finalizar ejercicio»)', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 1)]);
    await hecha(); await a.clickRole('Finalizar ejercicio'); const manual = at(0);
    expect(manual).toBeTruthy(); minutes(5);
    await open('Sentadilla'); await hecha(); expect(at(0)).toBe(manual);
  });

  it('«+ Serie» lo reabre y al completarla se vuelve a cerrar con la hora nueva', async () => {
    await start([ex('e1', 'Sentadilla', 1), ex('e2', 'Remo', 1)]);
    await hecha(); const first = at(0);
    await open('Sentadilla'); await a.clickRole('+ Serie'); expect(at(0)).toBeNull();
    minutes(2); await a.click(screen.getAllByLabelText('Editar serie 2')[0]); await a.wait(20);
    fireEvent.keyDown(window, { key: '5' }); fireEvent.keyDown(window, { key: 'Escape' }); await a.wait(320);
    await hecha(); expect(at(0)).toBeTruthy(); expect(at(0)).not.toBe(first);
  });

  it('desmarcar reabre; volver a marcar sin nada hecho más abajo cierra con la hora nueva', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 1)]);
    await hecha(); await hecha(); const first = at(0);
    await open('Sentadilla'); await uncheck(1); expect(at(0)).toBeNull();
    minutes(4); await hecha(); expect(at(0)).toBeTruthy(); expect(at(0)).not.toBe(first);
  });

  it('es una corrección: con series hechas más abajo, recupera la hora anterior (también desmarcando dos)', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 2)]);
    await hecha(); await hecha(); const first = at(0);
    await hecha(); // una serie de Remo
    minutes(6); await open('Sentadilla'); await uncheck(0); await uncheck(0); expect(at(0)).toBeNull();
    await open('Sentadilla'); await hecha(); expect(at(0)).toBeNull(); // queda una pendiente
    await open('Sentadilla'); await hecha(); expect(at(0)).toBe(first);
  });

  it('reabrir a mano con «Finalizado» manda: la hora recordada se olvida', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 2)]);
    await hecha(); await hecha(); const first = at(0);
    await open('Sentadilla'); await uncheck(1); await hecha(); // queda memoria de la primera hora
    await hecha(); // Remo
    minutes(5); await open('Sentadilla'); await a.clickRole('Finalizado'); expect(at(0)).toBeNull();
    await open('Sentadilla'); await uncheck(1); await open('Sentadilla'); await hecha();
    expect(at(0)).toBeTruthy(); expect(at(0)).not.toBe(first);
  });

  it('cerrado antes con series pendientes: desmarcar y volver a marcar (con trabajo más abajo) devuelve su hora', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 1)]);
    await hecha(); await a.clickRole('Finalizar ejercicio'); const manual = at(0);
    await hecha(); // Remo
    minutes(6); await open('Sentadilla'); await uncheck(0); expect(at(0)).toBeNull();
    await open('Sentadilla'); await hecha(); expect(at(0)).toBe(manual);
  });

  it('borrar la última pendiente con las demás hechas lo cierra; Deshacer vuelve a como estaba', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 1)]);
    await hecha(); minutes(2);
    await a.click(screen.getAllByLabelText('Borrar serie')[1]); await a.settle();
    expect(at(0)).toBeTruthy();
    await a.undo(); expect(at(0)).toBeNull(); expect(session().exercises[0].sets).toHaveLength(2);
  });

  it('sin ninguna serie hecha no cierra; borrar una hecha de uno cerrado no toca la hora', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 1)]);
    await a.click(screen.getAllByLabelText('Borrar serie')[1]); await a.settle();
    await a.click(screen.getAllByLabelText('Borrar serie')[0]); await a.settle();
    expect(fin()).toEqual([null, null]);
    a.stop(); await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 1)]);
    await hecha(); await hecha(); const first = at(0); minutes(3);
    await open('Sentadilla'); await a.click(screen.getAllByLabelText('Borrar serie')[0]); await a.settle();
    expect(at(0)).toBe(first);
  });

  it('serie de tiempo: igual (iniciar, detener y HECHA)', async () => {
    const { setMeasurement } = await import('../src/constants/exerciseMetadata.js');
    const plank = { id: 'p', name: 'Plancha X', equipment: 'bodyweight', sets: [{ id: 'p-0', type: 'normal', seconds: '', companionValue: '', completed: false }] };
    a = await boot({ routine: { name: 'T', exercises: [plank, ex('e2', 'Remo', 1)] }, view: 'new', before: () => setMeasurement('Plancha X', 'time') });
    await a.click(screen.getByLabelText('Iniciar timer')); minutes(1); await a.wait(400);
    await a.click(screen.getByLabelText('Detener timer')); await a.wait(100);
    await a.clickRole('HECHA');
    expect(session().exercises[0].sets[0]).toMatchObject({ completed: true }); expect(at(0)).toBeTruthy(); expect(at(1)).toBeNull();
  });

  it('en la base queda todo junto: valor escrito por HECHA, completed y finishedAt', async () => {
    await start([ex('e1', 'Sentadilla', 1), ex('e2', 'Remo', 1)]);
    const repo = await import('../src/db/repository.js');
    const writes = []; const spy = vi.spyOn(repo, 'setSetting');
    spy.mockImplementation(async (k, v) => { if (k === 'activeSession') writes.push(JSON.parse(JSON.stringify(v))); });
    await hecha(); await new Promise((r) => setTimeout(r, 600));
    spy.mockRestore();
    expect(writes).toHaveLength(1);
    expect(writes[0].exercises[0].sets[0]).toMatchObject({ weight: '50', completed: true }); expect(writes[0].exercises[0].finishedAt).toBeTruthy();
  });
});

describe('superset', () => {
  const group = () => [ex('a', 'Katana', 3, { supersetId: 'g' }), ex('b', 'Bayesiano', 1, { supersetId: 'g' }), ex('c', 'Remo', 1)];
  it('con distinta cantidad de series: ninguno cierra hasta que no quede nada; entonces todos con la misma hora', async () => {
    await start(group());
    await hecha(); await hecha(); await hecha(); expect(fin()).toEqual([null, null, null]); // B ya terminó, A no
    await hecha(); expect(at(0)).toBeTruthy(); expect(at(1)).toBe(at(0)); expect(at(2)).toBeNull();
  });
  it('«+ Serie» reabre a todos y completarla los cierra; desmarcar también, y como corrección recuperan su hora', async () => {
    await start(group());
    for (let i = 0; i < 4; i++) await hecha();
    const first = at(0);
    await open('Katana'); await a.clickRole(/^Series de Bayesiano/); await a.clickRole('+ Serie');
    expect(fin()).toEqual([null, null, null]);
    a.stop(); await start(group()); minutes(1);
    for (let i = 0; i < 4; i++) await hecha();
    const closed = at(0); expect(closed).not.toBe(first);
    await hecha(); // Remo, más abajo
    minutes(5); await open('Katana'); await a.click(screen.getAllByLabelText('Desmarcar').at(-1)); expect(fin().slice(0, 2)).toEqual([null, null]);
    await hecha(); expect(fin().slice(0, 2)).toEqual([closed, closed]);
  });
});

describe('de punta a punta', () => {
  it('tres ejercicios solo con HECHA: el reporte trae el «Tiempo» de los tres', async () => {
    await start([ex('e1', 'Sentadilla', 2), ex('e2', 'Remo', 2), ex('e3', 'Curl', 1)]);
    for (let i = 0; i < 5; i++) { minutes(3); await hecha(); }
    const completedAt = new Date().toISOString();
    const s = session();
    const report = generateSessionReport({ ...s, completedAt, exercises: closeLastExercise(s.exercises, completedAt) }, []);
    expect(report.match(/Tiempo: \d+ min/g)).toHaveLength(3);
  });
  it('la vista actual no cierra sola', async () => {
    await start([ex('e1', 'Sentadilla', 1), ex('e2', 'Remo', 1)], 'old');
    await a.complete('Sentadilla', 0); expect(fin()).toEqual([null, null]);
  });
});
