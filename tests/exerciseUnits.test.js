// Orden y grupos por unidad (zona «ordenar», docs/design/sesion-ordenar/PLAN.md): las reglas puras y un fuzz de mover, unir, separar, borrar y deshacer
// sobre el store real. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach } from 'vitest';
import { unitsOf, unitIndexOf, moveUnit, moveInGroup, joinBelow, splitGroup, restoreRemoved, hasUnitBelow } from '../src/utils/exerciseUnits';
import { useSessionStore, cancelPendingSessionPersist } from '../src/stores/sessionStore';

const ex = (id, supersetId = null) => ({ id, name: `Ej ${id}`, supersetId, restSeconds: 90, exerciseNotes: `nota ${id}`, finishedAt: null, coachPlan: [{ reps: '5' }], sets: [{ weight: String(10 + id.length), reps: '5', completed: false }] });
const ids = (l) => l.map((e) => e.id).join(' ');
const shape = (l) => l.map((e) => `${e.id}${e.supersetId ? `:${e.supersetId}` : ''}`).join(' ');

describe('unidades', () => {
  const list = () => [ex('a', 'g'), ex('x'), ex('b', 'g'), ex('y'), ex('z', 'solo')];
  it('un grupo con miembros separados es UNA unidad, en el lugar del primero; un id que quedó solo cuenta como suelto', () => {
    expect(unitsOf(list()).map((u) => u.members.map((m) => m.id).join('+'))).toEqual(['a+b', 'x', 'y', 'z']);
    expect(unitsOf(list())[3].supersetId).toBeNull();
  });
  it('sin movimiento no cambia nada (ni se juntan); al mover, quedan juntos y ningún ejercicio cambia de contenido', () => {
    const l = list();
    expect(moveUnit(l, 'x', 1)).toBe(l);
    const m = moveUnit(l, 'y', 0);
    expect(ids(m)).toBe('y a b x z');
    for (const e of m) expect(l.includes(e)).toBe(true);
  });
  it('un suelto salta el grupo entero; el miembro se mueve solo dentro del grupo', () => {
    const l = [ex('x'), ex('a', 'g'), ex('b', 'g'), ex('y')];
    expect(ids(moveUnit(l, 'x', 1))).toBe('a b x y');
    expect(ids(moveInGroup(l, 'a', 1))).toBe('x b a y');
    expect(moveInGroup(l, 'a', -1)).toBe(l);
    expect(moveInGroup(l, 'x', 1)).toBe(l);
  });
  it('unir: un suelto con un dueto queda trío (nadie huérfano); dos grupos, queda el id del de arriba', () => {
    expect(shape(joinBelow([ex('x'), ex('a', 'g'), ex('b', 'g')], 'x', 'n'))).toBe('x:g a:g b:g');
    expect(shape(joinBelow([ex('a', 'g'), ex('b', 'g'), ex('c', 'h'), ex('d', 'h')], 'b', 'n'))).toBe('a:g b:g c:g d:g');
    expect(shape(joinBelow([ex('x'), ex('y')], 'x', 'n'))).toBe('x:n y:n');
    const l = [ex('x'), ex('y')];
    expect(joinBelow(l, 'y', 'n')).toBe(l);
    expect(hasUnitBelow(l, 'y')).toBe(false);
  });
  it('separar suelta el grupo entero', () => {
    expect(shape(splitGroup([ex('a', 'g'), ex('x'), ex('b', 'g'), ex('c', 'g')], 'b'))).toBe('a b c x');
  });
  it('volver un borrado: el miembro a su grupo aunque se haya movido; el suelto nunca en medio de uno', () => {
    const b = ex('b', 'g');
    const moved = [ex('x'), ex('a', 'g'), ex('c', 'g')];
    expect(shape(restoreRemoved(moved, b, { index: 0, mates: ['a', 'c'], before: 1 }))).toBe('x a:g b:g c:g');
    expect(shape(restoreRemoved([ex('a'), ex('c')], b, { index: 1, mates: ['a', 'c'], before: 1 }))).toBe('a b c'); // separados por el atleta
    expect(shape(restoreRemoved([ex('a', 'h'), ex('d', 'h')], b, { index: 1, mates: ['a'], before: 1 }))).toBe('a:h b:h d:h'); // unido a otro
    expect(shape(restoreRemoved([ex('a', 'g'), ex('c', 'g'), ex('y')], ex('z'), { index: 1 }))).toBe('a:g c:g z y');
  });
});

// Azar con semilla: si falla, el mensaje trae la semilla y el paso.
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const content = (e) => JSON.stringify({ ...e, supersetId: undefined, finishedAt: undefined });
const randomSession = (r) => {
  const out = []; let n = 0; let g = 0;
  const units = 2 + Math.floor(r() * 5);
  for (let u = 0; u < units; u++) {
    const size = r() < 0.55 ? 1 : r() < 0.7 ? 2 : 3;
    const ss = size > 1 ? `g${g++}` : null;
    for (let k = 0; k < size; k++) out.push(ex(`e${n++}`, ss));
  }
  if (r() < 0.3 && out.length > 3) { const [moved] = out.splice(0, 1); out.push(moved); } // miembros separados, como puede venir hoy
  return out;
};
const contiguous = (l) => unitsOf(l).filter((u) => u.supersetId).every((u) => { const p = u.members.map((m) => l.indexOf(m)); return Math.max(...p) - Math.min(...p) === p.length - 1; });
const groups = (l) => unitsOf(l).filter((u) => u.supersetId).map((u) => u.members.map((m) => m.id).sort().join('+')).sort().join(' | ');

describe('fuzz: mover, unir, separar, borrar y deshacer', () => {
  afterEach(() => { cancelPendingSessionPersist(); useSessionStore.setState({ session: null, lastDeleted: null, closeMemory: {} }); });
  it('400 sesiones al azar, 30 pasos cada una', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const r = rng(seed);
      const pick = (l) => l[Math.floor(r() * l.length)];
      const start = randomSession(r);
      useSessionStore.setState({ session: { id: 's', exercises: start, phaseEnabledExIds: start.map((e) => e.id) }, lastDeleted: null, closeMemory: {} });
      const original = new Map(start.map((e) => [e.id, content(e)]));
      const get = () => useSessionStore.getState();
      const list = () => get().session.exercises;
      let moved = false;
      for (let step = 0; step < 30; step++) {
        const where = `semilla ${seed}, paso ${step}`;
        const before = list();
        const id = pick(before)?.id;
        const kind = pick(['unit', 'unit', 'member', 'join', 'split', 'delete']);
        if (kind === 'unit') get().moveUnit(id, Math.floor(r() * unitsOf(before).length));
        if (kind === 'member') get().moveInGroup(id, r() < 0.5 ? -1 : 1);
        if (kind === 'join') get().joinBelow(id);
        if (kind === 'split') get().splitGroup(id);
        if (kind === 'delete' && before.length > 1) {
          const gone = get().removeExercise(id, { autoClose: true });
          if (r() < 0.5) get().moveUnit(pick(list()).id, Math.floor(r() * unitsOf(list()).length)); // reordenar antes de «Deshacer»
          const mid = list();
          get().undoLastDelete(gone.token);
          expect(list().length, where).toBe(before.length);
          const back = list().find((e) => e.id === id);
          const mate = before.find((e) => e.id !== id && e.supersetId && e.supersetId === gone.exercise.supersetId);
          if (mate) expect(back.supersetId, `${where}: vuelve a su grupo`).toBe(list().find((e) => e.id === mate.id).supersetId);
          // lo demás no se movió entre sí
          expect(ids(list().filter((e) => e.id !== id)), where).toBe(ids(mid));
        }
        const after = list();
        expect([...after.map((e) => e.id)].sort(), where).toEqual([...original.keys()].sort());
        for (const e of after) expect(content(e), where).toBe(original.get(e.id));
        if (after !== before && kind !== 'delete') {
          moved = true;
          if (kind === 'unit' || kind === 'member') expect(groups(after), `${where}: mismos grupos`).toBe(groups(before));
          expect(contiguous(after), `${where}: ${shape(before)} → ${shape(after)}`).toBe(true);
        }
        if (moved && kind !== 'delete') expect(contiguous(after), where).toBe(true);
        for (const u of unitsOf(after)) expect(unitIndexOf(unitsOf(after), u.members[0].id), where).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
