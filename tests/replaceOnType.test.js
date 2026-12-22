// @vitest-environment jsdom
// Zona 2 · G1: el hook anota qué valores del teclado puso la app (sugeridos / derivados) y el atleta no ha escrito: `keypad.replaceOnType`.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup, waitFor } from '@testing-library/react';
import { useActiveSession } from '../src/hooks/useActiveSession.js';
import { useSessionStore, cancelPendingSessionPersist } from '../src/stores/sessionStore.js';
import { isSavableSet, countUnsavedSets } from '../src/utils/sessionCompletion.js';

const HISTORY = [{ historyId: 'h', completedAt: '2026-12-07T15:00:00.000Z', exercises: ['Curl', 'Remo'].map((name) => ({ id: name, name, equipment: 'dumbbell', sets: [{ type: 'normal', weight: '20', reps: '10', rpe: '8', completed: true }] })) }];
const empty = (id) => ({ ...(id ? { id } : {}), type: 'normal', weight: '', reps: '', rpe: '', completed: false });
const ALL = ['weight', 'reps', 'rpe'];
let notify; let h; let rm;

function start({ ids = true, n = 3 } = {}) {
  const sets = () => Array.from({ length: n }, (_, i) => empty(ids ? `s${i}` : null));
  useSessionStore.getState().startSession({ name: 'T', exercises: [{ id: 'a', name: 'Curl', equipment: 'dumbbell', sets: sets() }, { id: 'b', name: 'Remo', equipment: 'dumbbell', sets: sets() }] });
  let action = null;
  notify = { undo: () => action.onClick() };
  h = renderHook(() => useActiveSession({ onFinishMission: () => {}, onDiscardSession: () => {}, history: HISTORY, showNotify: (m, t, o) => { action = o?.action ?? null; } }));
}
const api = () => h.result.current;
const ex = (i = 0) => api().exercisesWithPlaceholders[i];
const raw = (i = 0) => useSessionStore.getState().session.exercises[i].sets;
const open = (set = 0, field = 'weight', e = 0) => act(() => api().keypad.openFor(ex(e).id, set, field, ex(e).sets[set]));
const type = (field, v) => act(() => api().keypad.change(field, v));
const replace = () => [...api().keypad.replaceOnType].sort();
const close = () => act(() => api().keypad.close());

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); });

describe.each([['con id', true], ['sin id (por posición)', false]])('replaceOnType · series %s', (_, ids) => {
  beforeEach(() => start({ ids }));

  it('marca lo sugerido, dura al reabrir y se borra campo a campo al escribir (aunque sea el mismo valor)', () => {
    open(); expect(replace()).toEqual(['reps', 'rpe', 'weight']);
    close(); open(); expect(replace()).toHaveLength(3); // reabrir: siguen siendo de la app
    type('reps', '10'); expect(replace()).toEqual(['rpe', 'weight']);
    close(); open(); expect(replace()).toEqual(['rpe', 'weight']);
  });

  it('si la casilla ya no tiene el valor sugerido (lo cambió otra cosa), la marca no cuenta', () => {
    open(); close(); act(() => useSessionStore.getState().updateSet('a', 0, 'weight', '33'));
    open(); expect(replace()).toEqual(['reps', 'rpe']);
  });

  it('lo que ya venía escrito no se marca', () => {
    act(() => useSessionStore.getState().updateSet('a', 0, 'weight', '22'));
    open(); expect(replace()).not.toContain('weight');
  });

  it('HECHA borra las marcas de esa serie, y desmarcar no las devuelve', () => {
    open(); close(); open(1); close();
    act(() => api().completeSet(ex(), 0)); act(() => api().completeSet(ex(), 0));
    open(); expect(replace()).toEqual([]);
    close(); open(1); expect(replace()).toHaveLength(3); // la otra serie conserva las suyas
  });

  it('borrar una serie anterior y deshacer: la marca sigue a su serie', () => {
    open(); close(); open(2); close(); type0(1); // serie 2 escrita a mano con los mismos valores que el sugerido
    act(() => api().deleteSet(ex(), 0));
    open(1); expect(replace()).toHaveLength(3); // la que era la 3
    close(); open(0); expect(replace()).toEqual([]); // la escrita a mano no hereda marcas
    close(); act(() => notify.undo()); open(2); expect(replace()).toHaveLength(3);
  });

  it('borrar la serie marcada y deshacer: vuelve con su marca', () => {
    open(); close(); open(1); close(); act(() => api().deleteSet(ex(), 1)); act(() => notify.undo());
    open(1); expect(replace()).toHaveLength(3);
  });

  it('agregar una serie: nace sin marca; la nueva recibe la suya al abrirla', () => {
    open(); close(); open(2); close(); act(() => api().addSet('a'));
    open(2); expect(replace()).toHaveLength(3);
    close(); open(3); expect(replace()).toEqual(ALL.filter((f) => raw()[3][f] !== '').sort());
  });

  it('reordenar ejercicios: cada serie conserva lo suyo', () => {
    open(); close(); open(1); close(); act(() => api().moveExercise(0, 1));
    open(1, 'weight', 1); expect(ex(1).id).toBe('a'); expect(replace()).toHaveLength(3);
    close(); open(1, 'weight', 0); expect(ex(0).id).toBe('b'); expect(replace()).toEqual([]); // el otro ejercicio no tiene marcas
  });

  it('sustituir el ejercicio: se olvidan sus marcas, aunque los valores coincidan', () => {
    open(); close();
    act(() => api().exerciseSelector.openToReplace('a')); act(() => api().exerciseSelector.select('Remo Mancuerna', 'dumbbell'));
    for (const f of ALL) act(() => useSessionStore.getState().updateSet('a', 0, f, f === 'weight' ? '20' : f === 'reps' ? '10' : '8'));
    open(); expect(replace()).toEqual([]);
  });

  // La serie 2 recibe a mano exactamente lo mismo que habría sugerido la app.
  function type0(set) {
    open(set); type('weight', '20'); type('reps', '10'); type('rpe', '8'); close();
  }
});

describe('avanzar', () => {
  beforeEach(() => start());
  const next = () => act(() => api().keypad.advanceWithSuggestions());
  const toSecond = () => { open(); next(); next(); next(); };

  it('la serie nueva recibe sugeridos y su marca; dentro de la misma serie no escribe nada', () => {
    open(); next(); expect(api().keypad.activeField).toBe('reps'); expect(raw()[1].weight).toBe('');
    next(); next();
    expect(api().keypad.setIndex).toBe(1); expect(raw()[1]).toMatchObject({ weight: '20', reps: '10', rpe: '8' }); expect(replace()).toHaveLength(3);
  });

  it('«advance» (teclado actual) sigue sin rellenar', () => {
    open(); act(() => api().keypad.advance()); act(() => api().keypad.advance()); act(() => api().keypad.advance());
    expect(api().keypad.setIndex).toBe(1); expect(raw()[1]).toEqual(empty('s1'));
  });

  it('en la última serie cierra, sin escribir en otro ejercicio', () => {
    open(2); next(); next(); next(); expect(api().keypad.open).toBe(false); expect(raw(1)[0]).toEqual(empty('s0'));
  });

  it('rellenada al avanzar y sin HECHA: al finalizar queda igual que una abierta y no marcada', () => {
    toSecond(); close();
    const advanced = raw()[1];
    cleanup(); start(); open(); close(); open(1); close();
    expect(advanced).toEqual(raw()[1]); expect(isSavableSet(advanced)).toBe(false);
    expect(countUnsavedSets(useSessionStore.getState().session.exercises)).toBe(6);
  });
});

describe('peso derivado', () => {
  it('a la vista y sin escribir cuenta como reemplazable; al escribirlo deja de serlo', async () => {
    const { db } = await import('../src/db/database.js');
    const { saveExerciseMeta } = await import('../src/constants/exerciseMetadata.js');
    saveExerciseMeta('Press Banca', { defaultTag: 'main_lift' });
    await db.blocks.clear();
    await db.blocks.add({ id: 'b1', name: 'B', type: 'intensification', status: 'active', appliesTo: ['main_lift'], sessionsTarget: 12, startedAt: '2026-12-01T00:00:00.000Z', params: { backoffPctOfTop: 0.9 } });
    const top = { id: 't', type: 'top', weight: '100', reps: '3', rpe: '8', completed: false };
    useSessionStore.getState().startSession({ name: 'T', exercises: [{ id: 'a', name: 'Press Banca', equipment: 'barbell', tag: 'main_lift', sets: [top, { ...empty('k'), type: 'back' }] }] });
    h = renderHook(() => useActiveSession({ onFinishMission: () => {}, onDiscardSession: () => {}, history: [], showNotify: () => {} }));
    await waitFor(() => expect(ex().sets[1].placeholder?.weightDerived).toBe(true));
    open(1);
    expect(raw()[1].weight).toBe(''); expect(api().keypad.target.set.weight).toBeTruthy(); expect(replace()).toContain('weight');
    type('weight', '85'); expect(replace()).not.toContain('weight');
    type('weight', ''); expect(replace()).not.toContain('weight'); // ya editado: el derivado no vuelve
  });
});
