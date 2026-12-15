// Placeholders de la sesión activa (lo que se ve en gris): puro, sin store. El golden de la sesión activa cubre el conjunto por la UI; aquí, las reglas.
import { describe, it, expect, beforeEach } from 'vitest';
import { recalculatePlaceholdersForExercise } from '../src/utils/sessionPlaceholders.js';
import { saveExerciseMeta } from '../src/constants/exerciseMetadata.js';
import { session, st } from './fixtures/builders.js';

const BLOCK = { id: 'b1', name: 'Bloque 3A', status: 'active', appliesTo: ['main_lift'], color: '#a855f7', params: { backoffPctOfTop: 0.9 } };
const set = (type, weight = '', reps = '', extra = {}) => ({ id: `${type}-${weight}-${reps}`, type, weight, reps, rpe: '', completed: false, ...extra });
const phs = (ex) => ex.sets.map((s) => s.placeholder);

beforeEach(() => { saveExerciseMeta('Press Banca', { defaultTag: 'main_lift' }); });

describe('recalculatePlaceholdersForExercise', () => {
  it('sin series o sin ejercicio devuelve lo mismo', () => {
    expect(recalculatePlaceholdersForExercise(null, [], [])).toBeNull();
    const vacio = { id: 'e', name: 'Dominadas', sets: [] };
    expect(recalculatePlaceholdersForExercise(vacio, [], [])).toBe(vacio);
  });

  it('si nada cambia devuelve la MISMA referencia (no se re-renderiza)', () => {
    const ex = { id: 'e', name: 'Dominadas', equipment: 'bodyweight', sets: [set('normal', '10', '5'), set('normal', '10', '5')] };
    expect(recalculatePlaceholdersForExercise(ex, [], [])).toBe(ex);
  });

  it('serie normal vacía: hereda peso, reps y RPE de la última serie con datos escritos', () => {
    const ex = { id: 'e', name: 'Dominadas', equipment: 'bodyweight', sets: [set('normal', '10', '5', { rpe: '7' }), set('normal'), set('normal')] };
    const out = recalculatePlaceholdersForExercise(ex, [], []);
    expect(phs(out)[0]).toBeUndefined();
    expect(phs(out)[1]).toEqual({ weight: '10', reps: '5', rpe: '7' });
    expect(phs(out)[2]).toEqual({ weight: '10', reps: '5', rpe: '7' });
  });

  it('AMRAP solo hereda el peso (reps y RPE son el punto de la serie)', () => {
    const ex = { id: 'e', name: 'Dominadas', equipment: 'bodyweight', sets: [set('normal', '10', '5'), set('amrap')] };
    expect(phs(recalculatePlaceholdersForExercise(ex, [], []))[1]).toEqual({ weight: '10' });
  });

  it('el RPE planificado manda sobre lo calculado, salvo que haya un RPE real o sea AMRAP', () => {
    const ex = { id: 'e', name: 'Dominadas', equipment: 'bodyweight', sets: [set('normal', '', '', { plannedRpe: '7.5' }), set('normal', '', '', { plannedRpe: '8', rpe: '9' }), set('amrap', '', '', { plannedRpe: '8' })] };
    const out = recalculatePlaceholdersForExercise(ex, [], []);
    expect(phs(out)[0]).toEqual({ rpe: '7.5' });
    expect(phs(out)[1]).toBeUndefined();
    expect(phs(out)[2]).toBeUndefined();
  });

  it('la primera serie parte del top histórico del ejercicio cuando no hay bloque', () => {
    const hist = [session('2026-12-07T15:00:00Z', [{ id: 'x', name: 'Dominadas', equipment: 'bodyweight', sets: [st(10, 6, 8)] }])];
    const ex = { id: 'e', name: 'Dominadas', equipment: 'bodyweight', sets: [set('normal'), set('normal')] };
    const out = recalculatePlaceholdersForExercise(ex, hist, []);
    expect(phs(out)[0]).toBeTruthy();
    expect(phs(out)[1]).toBeUndefined();
  });

  describe('con un bloque activo: back-off derivado del top', () => {
    const ex = (topWeight, backWeight = '') => ({ id: 'e', name: 'Press Banca', equipment: 'barbell', sets: [set('top', topWeight, '3'), set('back', backWeight, '5')] });
    it('el back-off sin peso sigue al top real (90 %) y queda marcado como derivado', () => {
      const out = recalculatePlaceholdersForExercise(ex('100'), [], [BLOCK]);
      expect(phs(out)[1]).toMatchObject({ weight: '90', weightDerived: true });
    });
    it('si el top cambia, el derivado cambia con él', () => {
      expect(phs(recalculatePlaceholdersForExercise(ex('110'), [], [BLOCK]))[1].weight).toBe('100');   // 110 × 0,9 = 99, redondeado a los 2,5 kg de la barra
      expect(phs(recalculatePlaceholdersForExercise(ex('120'), [], [BLOCK]))[1].weight).toBe('107.5'); // 108 → 107,5
    });
    it('con un peso escrito en el back-off ya no hay placeholder', () => {
      expect(phs(recalculatePlaceholdersForExercise(ex('100', '85'), [], [BLOCK]))[1]).toBeUndefined();
    });
    it('sin peso en el top no hay derivado', () => {
      expect(phs(recalculatePlaceholdersForExercise(ex(''), [], [BLOCK]))[1]).toBeUndefined();
    });
    it('un bloque que no aplica al tag del ejercicio no calcula nada', () => {
      expect(phs(recalculatePlaceholdersForExercise(ex('100'), [], [{ ...BLOCK, appliesTo: ['accessory'] }]))[1]).toBeUndefined();
    });
  });

  it('no muta la entrada', () => {
    const ex = { id: 'e', name: 'Dominadas', equipment: 'bodyweight', sets: [set('normal', '10', '5'), set('normal')] };
    const copy = JSON.stringify(ex);
    recalculatePlaceholdersForExercise(ex, [], []);
    expect(JSON.stringify(ex)).toBe(copy);
  });
});
