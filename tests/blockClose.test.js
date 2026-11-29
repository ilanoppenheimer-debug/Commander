import { describe, it, expect } from 'vitest';
import { templatesToArchiveOnClose } from '../src/utils/blockClose.js';

// Datos sintéticos. B3 = bloque que se cierra (activo desde el 5-oct).
const B3 = { id: 'b3', status: 'active', startedAt: '2026-10-05' };
const R = (id, extra = {}) => ({ _id: id, id: `r${id}`, routineId: `r${id}`, name: `T${id}`, ...extra });
const ids = (l) => l.map((r) => r._id);

describe('templatesToArchiveOnClose: regla 1 (blockId)', () => {
  it('entran las activas con blockId === bloque; las de otro bloque, no', () => {
    const rows = [R(1, { blockId: 'b3' }), R(2, { blockId: 'otro' }), R(3, { blockId: 'b3', archived: true })];
    expect(ids(templatesToArchiveOnClose(B3, rows, [B3]))).toEqual([1]);
  });
  it('vale aunque haya varios bloques activos (la regla 2 no, la 1 sí)', () => {
    const rows = [R(1, { blockId: 'b3' })];
    expect(ids(templatesToArchiveOnClose(B3, rows, [B3, { id: 'b9', status: 'active' }]))).toEqual([1]);
  });
});

describe('templatesToArchiveOnClose: regla 2 (importadas sin blockId, solo con un único bloque activo)', () => {
  const imp = (id, importedAt, extra = {}) => R(id, { isImported: true, importedAt, ...extra });

  it('importada con importedAt >= startedAt, sin blockId → entra', () => {
    expect(ids(templatesToArchiveOnClose(B3, [imp(1, '2026-10-06T10:00:00Z'), imp(2, '2026-10-05T00:00:00Z')], [B3]))).toEqual([1, 2]);
  });
  it('anterior al inicio del bloque → no entra', () => {
    expect(templatesToArchiveOnClose(B3, [imp(1, '2026-10-04T23:59:59Z')], [B3])).toEqual([]);
  });
  it('no importada (creada a mano / guardada desde una sesión) → no entra', () => {
    expect(templatesToArchiveOnClose(B3, [R(1, { createdAt: '2026-11-01T00:00:00Z' })], [B3])).toEqual([]);
  });
  it('con importedAt pero sin isImported (no es una importación) → no entra', () => {
    expect(templatesToArchiveOnClose(B3, [R(1, { importedAt: '2026-10-06T00:00:00Z' })], [B3])).toEqual([]);
  });
  it('con otro bloque activo, la regla 2 no aplica', () => {
    expect(templatesToArchiveOnClose(B3, [imp(1, '2026-10-06T00:00:00Z')], [B3, { id: 'b9', status: 'active' }])).toEqual([]);
  });
  it('bloques pausados/borrador no cuentan como activos', () => {
    const blocks = [B3, { id: 'p', status: 'paused' }, { id: 'd', status: 'draft' }];
    expect(ids(templatesToArchiveOnClose(B3, [imp(1, '2026-10-06T00:00:00Z')], blocks))).toEqual([1]);
  });
  it('ignoreBlockIds: el bloque nuevo del mismo import no cuenta como activo', () => {
    const nuevo = { id: 'b4', status: 'active' };
    const rows = [imp(1, '2026-10-06T00:00:00Z')];
    expect(templatesToArchiveOnClose(B3, rows, [B3, nuevo])).toEqual([]);
    expect(ids(templatesToArchiveOnClose(B3, rows, [B3, nuevo], { ignoreBlockIds: ['b4'] }))).toEqual([1]);
  });
  it('si el bloque que se cierra no es el activo, la regla 2 no aplica', () => {
    const otro = { id: 'b9', status: 'active' };
    expect(templatesToArchiveOnClose({ ...B3, status: 'paused' }, [imp(1, '2026-10-06T00:00:00Z')], [otro])).toEqual([]);
  });
  it('sin startedAt o importedAt inválido → no entra', () => {
    expect(templatesToArchiveOnClose({ ...B3, startedAt: null }, [imp(1, '2026-10-06T00:00:00Z')], [{ ...B3, startedAt: null }])).toEqual([]);
    expect(templatesToArchiveOnClose(B3, [imp(1, 'basura')], [B3])).toEqual([]);
  });
  it('una importada CON blockId de otro bloque nunca entra por la regla 2', () => {
    expect(templatesToArchiveOnClose(B3, [imp(1, '2026-10-06T00:00:00Z', { blockId: 'otro' })], [B3])).toEqual([]);
  });
});

describe('templatesToArchiveOnClose: entradas raras', () => {
  it('sin bloque o con listas inválidas → []', () => {
    expect(templatesToArchiveOnClose(null, [R(1)], [])).toEqual([]);
    expect(templatesToArchiveOnClose(B3, null, null)).toEqual([]);
  });
  it('devuelve filas (por _id): dos filas gemelas con el mismo routineId salen las dos', () => {
    const rows = [R(1, { blockId: 'b3', routineId: 'x' }), R(2, { blockId: 'b3', routineId: 'x' })];
    expect(ids(templatesToArchiveOnClose(B3, rows, [B3]))).toEqual([1, 2]);
  });
});
