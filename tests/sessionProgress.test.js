import { describe, it, expect } from 'vitest';
import { firstPendingSetIndex, isExercisePending, progressCounts, currentExerciseId, summarySetIndex, groupMembers, groupTurn, groupRoundInfo, turnAfterCompleting } from '../src/utils/sessionProgress';

const S = (completed = false) => ({ completed });
const ex = (id, sets, extra = {}) => ({ id, name: id, sets: sets.map((c) => (c === null ? null : S(c))), ...extra });

describe('serie actual y ejercicio pendiente', () => {
  it('la serie actual es la primera pendiente; -1 si todas están hechas o no hay series', () => {
    expect(firstPendingSetIndex(ex('a', [true, false, false]))).toBe(1);
    expect(firstPendingSetIndex(ex('a', [true, true]))).toBe(-1);
    expect(firstPendingSetIndex(ex('a', []))).toBe(-1);
    expect(firstPendingSetIndex({ id: 'x' })).toBe(-1);
  });
  it('una serie nula se ignora (el índice sigue siendo el de la lista)', () => {
    expect(firstPendingSetIndex(ex('a', [true, null, false]))).toBe(2);
  });
  it('un ejercicio finalizado con series sin hacer NO está pendiente', () => {
    expect(isExercisePending(ex('a', [true, false]))).toBe(true);
    expect(isExercisePending(ex('a', [true, false], { finishedAt: '2026-12-14T15:10:00Z' }))).toBe(false);
  });
});

describe('progreso', () => {
  it('series hechas / totales de toda la sesión', () => {
    expect(progressCounts([ex('a', [true, false]), ex('b', [true, true, null])])).toEqual({ done: 3, total: 4 });
    expect(progressCounts([])).toEqual({ done: 0, total: 0 });
    expect(progressCounts(undefined)).toEqual({ done: 0, total: 0 });
  });
});

describe('ejercicio en curso', () => {
  it('suelto: el primero con series pendientes, en el orden de la sesión', () => {
    expect(currentExerciseId([ex('a', [true, true]), ex('b', [true, false]), ex('c', [false])])).toBe('b');
  });
  it('todas hechas → null (sesión completa)', () => {
    expect(currentExerciseId([ex('a', [true]), ex('b', [true, true])])).toBeNull();
    expect(currentExerciseId([])).toBeNull();
  });
  it('un ejercicio finalizado con pendientes se salta', () => {
    expect(currentExerciseId([ex('a', [false], { finishedAt: 'x' }), ex('b', [false])])).toBe('b');
  });
  it('ejercicio sin series: no es el de en curso', () => {
    expect(currentExerciseId([ex('a', []), ex('b', [false])])).toBe('b');
  });
  it('ejercicio agregado al final: pasa a ser el de en curso solo cuando lo anterior está hecho', () => {
    const base = [ex('a', [true, true])];
    expect(currentExerciseId(base)).toBeNull();
    expect(currentExerciseId([...base, ex('nuevo', [false])])).toBe('nuevo');
    expect(currentExerciseId([ex('a', [true, false]), ex('nuevo', [false])])).toBe('a');
  });
  it('serie borrada: la actual se recalcula (borrar la pendiente actual pasa a la siguiente; borrar la última pendiente cierra el ejercicio)', () => {
    expect(currentExerciseId([ex('a', [true, false]), ex('b', [false])])).toBe('a');
    expect(currentExerciseId([ex('a', [true]), ex('b', [false])])).toBe('b'); // se borró la única pendiente de a
    expect(firstPendingSetIndex(ex('a', [true, false, false]))).toBe(1);
    expect(firstPendingSetIndex(ex('a', [true, false]))).toBe(1); // se borró la tercera: sigue la segunda
  });
});

describe('superset a medio hacer', () => {
  const grupo = (a, b, c) => [ex('A', a, { supersetId: 'g' }), ex('B', b, { supersetId: 'g' }), ex('C', c, { supersetId: 'g' }), ex('P', [false])];
  it('empieza por A; tras A toca B; tras B toca C; tras C vuelve a A (ronda siguiente)', () => {
    expect(currentExerciseId(grupo([false, false], [false, false], [false, false]))).toBe('A');
    expect(currentExerciseId(grupo([true, false], [false, false], [false, false]))).toBe('B');
    expect(currentExerciseId(grupo([true, false], [true, false], [false, false]))).toBe('C');
    expect(currentExerciseId(grupo([true, false], [true, false], [true, false]))).toBe('A');
  });
  it('un miembro con menos series se salta las rondas que no tiene', () => {
    expect(currentExerciseId(grupo([true, false], [true], [true, false]))).toBe('A');
    expect(currentExerciseId(grupo([true, true], [true], [true, false]))).toBe('C');
  });
  it('un miembro finalizado se salta; si todo el grupo termina, sigue el ejercicio de después', () => {
    const g = grupo([true, false], [false, false], [true, false]);
    g[1].finishedAt = 'x';
    expect(currentExerciseId(g)).toBe('A');
    g[0].finishedAt = 'x'; g[2].finishedAt = 'x';
    expect(currentExerciseId(g)).toBe('P');
  });
  it('serie borrada dentro del superset: la ronda se recalcula', () => {
    expect(currentExerciseId(grupo([true], [false, false], [false, false]))).toBe('B'); // A perdió su 2.ª serie
  });
  it('dos grupos: se atiende el primero hasta terminar', () => {
    const l = [ex('A', [true], { supersetId: 'g1' }), ex('B', [true], { supersetId: 'g1' }), ex('X', [false], { supersetId: 'g2' }), ex('Y', [false], { supersetId: 'g2' })];
    expect(currentExerciseId(l)).toBe('X');
  });
});

describe('resumen de la fila plegada', () => {
  it('la serie que sigue; si todas están hechas, la última; -1 sin series', () => {
    expect(summarySetIndex(ex('a', [true, false, false]))).toBe(1);
    expect(summarySetIndex(ex('a', [true, true]))).toBe(1);
    expect(summarySetIndex(ex('a', []))).toBe(-1);
  });
});

describe('tarjeta de superset: turno, ronda y quién sigue', () => {
  const g = (a, b, c) => [ex('A', a, { supersetId: 'g' }), ex('B', b, { supersetId: 'g' }), ex('C', c, { supersetId: 'g' })];
  it('miembros del grupo en el orden de la lista; sin supersetId no hay grupo', () => {
    const l = [ex('X', [false]), ...g([false], [false], [false])];
    expect(groupMembers(l, 'g').map((e) => e.id)).toEqual(['A', 'B', 'C']); expect(groupMembers(l, null)).toEqual([]);
  });
  it('turno: A, B, C y vuelve a A; null si no queda nada', () => {
    expect(groupTurn(g([false, false], [false, false], [false, false])).id).toBe('A');
    expect(groupTurn(g([true, false], [false, false], [false, false])).id).toBe('B');
    expect(groupTurn(g([true, false], [true, false], [true, false])).id).toBe('A');
    expect(groupTurn(g([true], [true], [true]))).toBeNull();
  });
  it('ronda N de M: M = el mayor número de series; N = la ronda de la serie que toca (la última al terminar)', () => {
    expect(groupRoundInfo(g([false, false, false], [false, false, false], [false, false, false]))).toEqual({ round: 1, rounds: 3 });
    expect(groupRoundInfo(g([true, false, false], [true, false, false], [false, false, false]))).toEqual({ round: 1, rounds: 3 });
    expect(groupRoundInfo(g([true, false, false], [true, false, false], [true, false, false]))).toEqual({ round: 2, rounds: 3 });
    expect(groupRoundInfo(g([true, true], [true, true], [true, true]))).toEqual({ round: 2, rounds: 2 });
    expect(groupRoundInfo(g([true, false], [true], [true, false]))).toEqual({ round: 2, rounds: 2 }); // B con menos series
  });
  it('quién sigue tras marcar la serie actual: B tras A; A (ronda siguiente) tras C; ninguno si con esa serie termina el grupo', () => {
    const m = g([false, false], [false, false], [false, false]);
    expect(turnAfterCompleting(m, 'A', 0).id).toBe('B');
    expect(turnAfterCompleting(g([true, false], [true, false], [false, false]), 'C', 0).id).toBe('A');
    expect(turnAfterCompleting(g([true], [true], [false]), 'C', 0)).toBeNull();
  });
});
