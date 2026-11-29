import { describe, it, expect } from 'vitest';
import { daysLeft, isExpired, planRoutineRestore, restoredArchivedMessage, TRASH_DAYS } from '../src/utils/trash.js';

const NOW = Date.parse('2026-11-29T12:00:00Z');
const ago = (d, extraMs = 0) => new Date(NOW - d * 86400000 - extraMs).toISOString();

describe('daysLeft / isExpired', () => {
  it('30 días de plazo: recién borrada → 30; a los 10 días → 20; vencida → 0', () => {
    expect(TRASH_DAYS).toBe(30);
    expect(daysLeft(ago(0), NOW)).toBe(30);
    expect(daysLeft(ago(10), NOW)).toBe(20);
    expect(daysLeft(ago(29, 3600000), NOW)).toBe(1);   // 29 días y 1 h: queda menos de un día → 1
    expect(daysLeft(ago(30), NOW)).toBe(0);
    expect(daysLeft(ago(45), NOW)).toBe(0);
  });
  it('vence a los 30 días justos; antes no', () => {
    expect(isExpired({ deletedAt: ago(30) }, NOW)).toBe(true);
    expect(isExpired({ deletedAt: ago(30, -1000) }, NOW)).toBe(false); // 1 s antes de cumplirse
    expect(isExpired({ deletedAt: ago(29) }, NOW)).toBe(false);
    expect(isExpired({ deletedAt: ago(90) }, NOW)).toBe(true);
  });
  it('fecha en el futuro (reloj raro) o ilegible: nunca vence', () => {
    expect(isExpired({ deletedAt: new Date(NOW + 5 * 86400000).toISOString() }, NOW)).toBe(false);
    expect(isExpired({ deletedAt: 'basura' }, NOW)).toBe(false);
    expect(isExpired({}, NOW)).toBe(false);
    expect(daysLeft('basura', NOW)).toBe(30);
  });
});

describe('planRoutineRestore', () => {
  const row = (extra = {}) => ({ _id: 7, id: 'r', routineId: 'r', name: 'PULL', exercises: [], ...extra });
  const closed = { id: 'b1', status: 'completed' };

  it('sin conflictos vuelve ACTIVA', () => {
    const r = planRoutineRestore(row(), { routines: [], blocks: [] });
    expect(r.archivedReason).toBeNull();
    expect(r.row.archived).toBeFalsy();
    expect(r.row).toEqual(row()); // idéntica a la original
  });
  it('su bloque ya está cerrado (completed o archived) → vuelve archivada: "su bloque ya está cerrado"', () => {
    for (const status of ['completed', 'archived']) {
      const r = planRoutineRestore(row({ blockId: 'b1' }), { routines: [], blocks: [{ id: 'b1', status }] });
      expect(r.archivedReason).toBe('block-closed');
      expect(r.row.archived).toBe(true);
    }
    expect(restoredArchivedMessage('block-closed')).toBe('Volvió archivada: su bloque ya está cerrado');
  });
  it('su bloque sigue activo, pausado, en borrador o ya no existe → no cuenta como cerrado', () => {
    for (const blocks of [[{ id: 'b1', status: 'active' }], [{ id: 'b1', status: 'paused' }], [{ id: 'b1', status: 'draft' }], []]) {
      expect(planRoutineRestore(row({ blockId: 'b1' }), { routines: [], blocks }).archivedReason).toBeNull();
    }
  });
  it('nombre repetido con una activa (normalizado) → vuelve archivada: "ya hay una activa con ese nombre"', () => {
    const r = planRoutineRestore(row({ name: 'Piernás  A' }), { routines: [{ _id: 1, id: 'x', name: 'piernas a' }], blocks: [] });
    expect(r.archivedReason).toBe('name-conflict');
    expect(r.row.archived).toBe(true);
    expect(restoredArchivedMessage('name-conflict')).toBe('Volvió archivada: ya hay una activa con ese nombre');
  });
  it('una archivada con el mismo nombre NO cuenta como conflicto', () => {
    expect(planRoutineRestore(row(), { routines: [{ _id: 1, id: 'x', name: 'PULL', archived: true }], blocks: [] }).archivedReason).toBeNull();
  });
  it('si pasan las dos cosas, el aviso es el del bloque cerrado (no el del nombre)', () => {
    const r = planRoutineRestore(row({ blockId: 'b1' }), { routines: [{ _id: 1, id: 'x', name: 'PULL' }], blocks: [closed] });
    expect(r.archivedReason).toBe('block-closed');
  });
  it('si ya estaba archivada al borrarla, vuelve archivada y sin aviso', () => {
    const r = planRoutineRestore(row({ archived: true, blockId: 'b1' }), { routines: [{ _id: 1, id: 'x', name: 'PULL' }], blocks: [closed] });
    expect(r.archivedReason).toBeNull();
    expect(r.row.archived).toBe(true);
  });
  it('no muta la fila original', () => {
    const original = row({ blockId: 'b1' });
    const copia = JSON.parse(JSON.stringify(original));
    planRoutineRestore(original, { routines: [], blocks: [closed] });
    expect(original).toEqual(copia);
  });
});
