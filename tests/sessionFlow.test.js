// Flujo puro de la sesión activa: qué sigue tras el descanso, quién cierra un superset, disposición del grupo y objetivo de tiempo común.
import { describe, it, expect } from 'vitest';
import { describeNextSet, isLastInSupersetGroup, supersetGroupInfo, getConsistentTargetSeconds } from '../src/utils/sessionFlow.js';

const set = (completed = false, extra = {}) => ({ completed, ...extra });
const ex = (id, name, sets, extra = {}) => ({ id, name, sets, ...extra });

describe('describeNextSet', () => {
  const loose = [ex('a', 'Sentadilla', [set(), set(), set()]), ex('b', 'Press Banca', [set(), set()])];
  it('la serie siguiente del mismo ejercicio', () => { expect(describeNextSet(loose[0], 0, loose)).toBe('Sentadilla · serie 2'); });
  it('tras la última serie, la primera del ejercicio siguiente', () => { expect(describeNextSet(loose[0], 2, loose)).toBe('Press Banca · serie 1'); });
  it('tras la última serie del último ejercicio, nada', () => { expect(describeNextSet(loose[1], 1, loose)).toBeNull(); });
  it('tolera listas o series que no son arreglos', () => {
    expect(describeNextSet({ id: 'a', name: 'A' }, 0, null)).toBeNull();
    expect(describeNextSet({ id: 'a', name: 'A', sets: [set(), set()] }, 0, undefined)).toBe('A · serie 2');
  });
  const group = () => [
    ex('k', 'Katana', [set(), set(), set()], { supersetId: 's' }), ex('b', 'Bayesiano', [set(), set(), set()], { supersetId: 's' }), ex('l', 'Laterales', [set(), set()], { supersetId: 's' }),
    ex('p', 'Plancha', [set()]),
  ];
  it('en superset, lo que sigue es el PRIMER miembro con una serie sin hacer en la ronda siguiente', () => {
    const g = group(); expect(describeNextSet(g[2], 0, g)).toBe('Katana · serie 2');
  });
  it('salta a los miembros que ya hicieron esa ronda', () => {
    const g = group(); g[0].sets[1].completed = true; expect(describeNextSet(g[2], 0, g)).toBe('Bayesiano · serie 2');
  });
  it('un miembro más corto (Laterales tiene 2 series) simplemente no aparece en la ronda 3', () => {
    const g = group(); expect(describeNextSet(g[2], 1, g)).toBe('Katana · serie 3');
  });
  it('si en la ronda siguiente todos los que la tienen ya la hicieron, sigue el ejercicio que viene después del grupo', () => {
    const g = group(); g[0].sets[2].completed = true; g[1].sets[2].completed = true; expect(describeNextSet(g[2], 1, g)).toBe('Plancha · serie 1');
  });
  it('al terminar todas las rondas, la primera serie del ejercicio que sigue al grupo', () => {
    const g = group(); g.forEach((e) => e.sets.forEach((s) => { s.completed = true; })); expect(describeNextSet(g[2], 2, g)).toBe('Plancha · serie 1');
  });
});

describe('isLastInSupersetGroup', () => {
  const list = [ex('a', 'A', [], { supersetId: 's' }), ex('b', 'B', [], { supersetId: 's' }), ex('c', 'C', [], { supersetId: 't' }), ex('d', 'D', [])];
  it('el último miembro del grupo sí; los demás no', () => {
    expect(isLastInSupersetGroup(list[1], list)).toBe(true);
    expect(isLastInSupersetGroup(list[0], list)).toBe(false);
  });
  it('un ejercicio suelto o un grupo de uno cuentan como último', () => {
    expect(isLastInSupersetGroup(list[3], list)).toBe(true);
    expect(isLastInSupersetGroup(list[2], list)).toBe(true);
    expect(isLastInSupersetGroup(null, list)).toBe(true);
  });
});

describe('supersetGroupInfo', () => {
  const list = [
    ex('a', 'A', [], { supersetId: 's', finishedAt: '2026-12-14T15:10:00Z' }), ex('b', 'B', [], { supersetId: 's', finishedAt: '2026-12-14T15:20:00Z' }), ex('c', 'C', [], { supersetId: 's' }),
    ex('d', 'D', []),
  ];
  it('suelto: sin grupo', () => {
    expect(supersetGroupInfo(list, 3)).toEqual({ isSupersetTop: false, isSupersetBottom: false, isInSuperset: false, groupSize: 0, groupPos: 0, isGroupFirst: false, isGroupLast: false, groupAllFinished: false, groupLatestFinishedAt: null });
  });
  it('primero, del medio y último de un grupo de 3', () => {
    expect(supersetGroupInfo(list, 0)).toMatchObject({ isSupersetTop: true, isSupersetBottom: false, isInSuperset: true, groupSize: 3, groupPos: 1, isGroupFirst: true, isGroupLast: false });
    expect(supersetGroupInfo(list, 1)).toMatchObject({ isSupersetTop: true, isSupersetBottom: true, groupPos: 2, isGroupFirst: false, isGroupLast: false });
    expect(supersetGroupInfo(list, 2)).toMatchObject({ isSupersetTop: false, isSupersetBottom: true, groupPos: 3, isGroupFirst: false, isGroupLast: true });
  });
  it('terminado solo cuando TODOS terminaron; la hora más reciente del grupo', () => {
    expect(supersetGroupInfo(list, 0)).toMatchObject({ groupAllFinished: false, groupLatestFinishedAt: '2026-12-14T15:20:00Z' });
    const done = list.map((e) => ({ ...e, finishedAt: e.finishedAt ?? '2026-12-14T15:30:00Z' }));
    expect(supersetGroupInfo(done, 0)).toMatchObject({ groupAllFinished: true, groupLatestFinishedAt: '2026-12-14T15:30:00Z' });
  });
  it('una posición sin ejercicio da null; listas raras no rompen', () => {
    expect(supersetGroupInfo(list, 9)).toBeNull(); expect(supersetGroupInfo(null, 0)).toBeNull(); expect(supersetGroupInfo([null], 0)).toBeNull();
  });
});

describe('getConsistentTargetSeconds', () => {
  it('un número cuando todas las series que traen objetivo coinciden (las agregadas a mano no cuentan)', () => {
    expect(getConsistentTargetSeconds([{ targetSeconds: 36 }, { targetSeconds: 36 }, {}])).toBe(36);
  });
  it('null si difieren, si ninguna lo trae o si no es una lista', () => {
    expect(getConsistentTargetSeconds([{ targetSeconds: 30 }, { targetSeconds: 40 }])).toBeNull();
    expect(getConsistentTargetSeconds([{}, null])).toBeNull();
    expect(getConsistentTargetSeconds(undefined)).toBeNull();
  });
});
