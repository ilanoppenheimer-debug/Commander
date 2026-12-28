// @vitest-environment jsdom
// La mejor serie de «Última sesión» (CONTEXTO) y de la hoja «Antes de guardar».
import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { bestSet } from '../src/utils/bestSet.js';
import { db } from '../src/db/database.js';
import { generateCoachContext } from '../src/utils/routineImport/contextGenerator.js';

const s = (id, weight, reps, extra = {}) => ({ id, weight, reps, completed: true, type: 'normal', ...extra });
const t = (id, seconds, weight = '', extra = {}) => s(id, weight, '', { seconds, ...extra });
const pick = (sets, name = 'Ejercicio X') => bestSet({ name, sets })?.id ?? null;

describe('bestSet', () => {
  it('con peso: más peso; empate, más reps; empate, la última', () => {
    expect(pick([s('a', '', '12'), s('b', '10', '5'), s('c', '10', '8')])).toBe('c');
    expect(pick([s('a', '100', '8'), s('b', '100', '3')])).toBe('a');
    expect(pick([s('a', '100', '5'), s('b', '100', '5')])).toBe('b');
    expect(pick([s('a', '90', '10'), s('b', '100', '1')])).toBe('b');
  });
  it('sin peso: más reps; empate, la última', () => {
    expect(pick([s('a', '', '20'), s('b', '0', '15')])).toBe('a');
    expect(pick([s('a', '', '15'), s('b', '', '15')])).toBe('b');
  });
  it('tiempo: la de más segundos aunque otra lleve más peso; empate, la última', () => {
    expect(pick([t('a', 35), t('b', 30, '40')], 'Plancha')).toBe('a');
    expect(pick([t('a', 35), t('b', 30, '40')])).toBe('a'); // sin metadata: solo hay segundos
    expect(pick([t('a', 45), t('b', 45)], 'Plancha')).toBe('b');
    expect(pick([s('a', '', '5'), t('b', 40), t('c', 20)], 'Plancha')).toBe('b'); // declarado de tiempo aunque traiga una fila con reps
    expect(pick([s('a', '50', '5'), t('b', 40)])).toBe('a'); // no declarado y con reps: es de reps
  });
  it('warmup y drop solo si no hay otras', () => {
    expect(pick([s('w', '120', '5', { type: 'warmup' }), s('d', '110', '5', { type: 'drop' }), s('n', '80', '5')])).toBe('n');
    expect(pick([s('w', '40', '5', { type: 'warmup' }), s('d', '60', '5', { type: 'drop' })])).toBe('d');
  });
  it('solo completadas y con datos; una con solo peso no le gana a una con reps', () => {
    expect(pick([s('a', '200', '5', { completed: false }), s('b', '100', '5')])).toBe('b');
    expect(pick([s('a', '120', ''), s('b', '100', '5')])).toBe('b');
    expect(pick([s('a', '120', '')])).toBe('a');
    expect(pick([s('a', '', ''), s('b', '100', '5', { completed: false })])).toBeNull();
    expect(bestSet({ name: 'X' })).toBeNull(); expect(bestSet(null)).toBeNull();
  });
});

describe('CONTEXTO · Última sesión', () => {
  it('lista los de peso corporal sin lastre; «sin datos» queda solo para los que no tienen', async () => {
    await db.history.add({ historyId: 'h', name: 'T', completedAt: '2026-12-22T12:00:00Z', exercises: [
      { name: 'Dominadas', equipment: 'bodyweight', sets: [s('a', '', '12'), s('b', '10', '5'), s('c', '10', '8')] },
      { name: 'Push-Ups', equipment: 'bodyweight', sets: [s('d', '', '20'), s('e', '', '15')] },
      { name: 'Plancha', sets: [t('f', 35), t('g', 30, '40')] },
      { name: 'Vacío', sets: [s('h', '', '')] },
    ] });
    const texto = (await generateCoachContext()).split('## Top')[0].split('## Últimos')[0];
    expect(texto).toContain('Ejercicios: 3 (1 sin datos, omitido)');
    expect(texto).toContain('  - Dominadas: [peso corporal] 10 kg × 8\n  - Push-Ups: [peso corporal] PC × 20\n  - Plancha: 35 s\n');
    expect(texto).not.toContain('Vacío');
  });
});
