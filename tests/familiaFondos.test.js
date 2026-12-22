// Fondos y Dominadas Supinas en la tabla de familias, y qué pasa con un ejercicio propio que ya se llamaba así.
// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { getFamilyEntry, isHiddenFromSelector, SELECTOR_TABLE_NAMES, familyGroup } from '../src/constants/exerciseFamilies.js';
import { saveExerciseMeta, getExerciseMeta, resolveFamily, resolveMuscleGroup } from '../src/constants/exerciseMetadata.js';

beforeEach(() => localStorage.clear());

describe('Fondos y Dominadas Supinas', () => {
  it.each([['Fondos', 'Fondos', 'chest'], ['Dominadas Supinas', 'Dominadas', 'back']])('%s: familia %s, en el selector, peso corporal y reps', (name, family, group) => {
    expect(getFamilyEntry(name)).toMatchObject({ family, equipment: ['bodyweight'], measurement: 'reps', inSelector: true });
    expect(SELECTOR_TABLE_NAMES).toContain(name); expect(isHiddenFromSelector(name)).toBe(false); expect(familyGroup(family)).toBe(group);
  });
  it('«Fondos en Paralelas» sigue fuera del selector', () => { expect(isHiddenFromSelector('Fondos en Paralelas')).toBe(true); });
  it('un propio que ya se llamaba así: manda el grupo de la familia, sin borrar ni reescribir sus metadatos', () => {
    saveExerciseMeta('fondos', { muscleGroup: 'arms', equipment: 'machine' });
    const before = localStorage.getItem('ironCmdrExMeta');
    expect(resolveFamily('fondos')).toBe('Fondos'); expect(resolveMuscleGroup('fondos')).toEqual({ group: 'chest', source: 'familia' });
    expect(getExerciseMeta('Fondos')).toMatchObject({ muscleGroup: 'arms', equipment: 'machine' });
    expect(localStorage.getItem('ironCmdrExMeta')).toBe(before);
  });
  it('si el atleta le había puesto otra familia, manda la suya', () => {
    saveExerciseMeta('Fondos', { family: 'Press Militar' });
    expect(resolveMuscleGroup('Fondos').group).toBe('shoulders');
  });
});
