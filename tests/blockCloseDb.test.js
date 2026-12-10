import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { db } from '../src/db/database.js';
import { completeBlock, previewBlockClose, previewBlockCloseByCoachId, upsertBlockFromCoach } from '../src/db/blocks.js';
import { convertImportedToRoutine } from '../src/utils/routineImport/converter.js';
import { buildRoutineClone } from '../src/utils/routineNaming.js';

// Cierre de bloque sobre Dexie en memoria. El backup se puede forzar a fallar; sin eso pasa al real.
const ctl = vi.hoisted(() => ({ failBackup: false, failTag: null, calls: [] }));
vi.mock('../src/services/backupService.js', async (orig) => {
  const m = await orig();
  return { ...m, createAutoBackup: (t) => { ctl.calls.push(t); return (ctl.failBackup || ctl.failTag === t) ? Promise.resolve({ success: false, error: 'boom' }) : m.createAutoBackup(t); } };
});

const ex = [{ id: 'e', name: 'Ej', sets: [] }];
const row = (routineId, name, extra = {}) => ({ routineId, id: routineId, name, exercises: ex, createdAt: '2026-10-01T00:00:00Z', ...extra });
const B3 = { id: 'b3', coachId: '3A', name: 'Bloque 3A', status: 'active', startedAt: '2026-10-05', appliesTo: ['main_lift'] };

const seed = async () => {
  await db.blocks.put(B3);
  await db.routines.bulkAdd([
    row('p1', 'PULL', { blockId: 'b3' }),                                                       // regla 1
    row('l1', 'LEGS', { isImported: true, importedAt: '2026-10-09T00:00:00Z' }),                // regla 2
    row('old', 'ANTERIOR', { isImported: true, importedAt: '2026-09-01T00:00:00Z' }),           // anterior al bloque
    row('mine', 'MÍA', { createdAt: '2026-11-01T00:00:00Z' }),                                  // creada a mano
    row('other', 'OTRO', { blockId: 'b2' }),                                                    // de otro bloque
    row('arch', 'YA ARCHIVADA', { blockId: 'b3', archived: true }),
  ]);
};
const state = async () => Object.fromEntries((await db.routines.toArray()).map((r) => [r.routineId, r]));

beforeEach(async () => {
  ctl.failBackup = false; ctl.failTag = null; ctl.calls.length = 0;
  await Promise.all([db.routines.clear(), db.blocks.clear(), db.history.clear(), db.settings.clear()]);
});

describe('completeBlock: cierra y archiva las plantillas del bloque', () => {
  it('archiva solo la lista (blockId + importadas del bloque), con rastro; el resto queda igual', async () => {
    await seed();
    const antes = await state();
    const r = await completeBlock('b3');
    expect(r.status).toBe('completed');
    expect(r.archivedTemplates.map((t) => t.name).sort()).toEqual(['LEGS', 'PULL']);
    const d = await state();
    for (const k of ['p1', 'l1']) {
      expect(d[k].archived).toBe(true);
      expect(d[k].archivedByBlockId).toBe('b3');
      expect(d[k].archivedAt).toBeTruthy();
    }
    for (const k of ['old', 'mine', 'other', 'arch']) expect(d[k]).toEqual(antes[k]);
    expect((await db.blocks.get('b3')).status).toBe('completed');
    expect(ctl.calls).toContain('pre-block-close');
  });

  it('previewBlockClose devuelve exactamente la lista que después se archiva', async () => {
    await seed();
    const { templates } = await previewBlockClose('b3');
    const r = await completeBlock('b3');
    expect(templates.map((t) => t._id).sort()).toEqual(r.archivedTemplates.map((t) => t._id).sort());
  });

  it('backup fallido: aborta sin tocar nada (ni el bloque ni las plantillas)', async () => {
    await seed();
    const antes = await state();
    ctl.failBackup = true;
    await expect(completeBlock('b3')).rejects.toThrow(/Respaldo previo al cierre/);
    expect(await state()).toEqual(antes);
    expect((await db.blocks.get('b3')).status).toBe('active');
  });

  it('archiva por FILA (_id): una fila gemela del mismo routineId que NO es del bloque no se toca', async () => {
    await db.blocks.put(B3);
    await db.routines.bulkAdd([row('dup', 'PULL', { blockId: 'b3' }), row('dup', 'PULL', { blockId: 'otro' })]);
    await completeBlock('b3');
    const rows = (await db.routines.orderBy('_id').toArray());
    expect(rows.map((r) => !!r.archived)).toEqual([true, false]);
  });

  it('bloque inexistente → null; sin plantillas → solo cierra', async () => {
    expect(await completeBlock('nope')).toBeNull();
    await db.blocks.put(B3);
    const r = await completeBlock('b3');
    expect(r.archivedTemplates).toEqual([]);
    expect(r.status).toBe('completed');
  });
});

describe('import con `cierra:` (upsertBlockFromCoach)', () => {
  it('importar 4A que cierra 3A: crea 4A, cierra 3A y archiva las plantillas de 3A (regla 2 vale: 4A no cuenta como activo); lo de 4A no se toca', async () => {
    await seed();
    // una plantilla ya del bloque nuevo (p. ej. importada un instante antes con su blockId)
    const r = await upsertBlockFromCoach({ coachId: '4A', name: 'Bloque 4A', type: 'custom', appliesTo: ['main_lift'], closesCoachId: '3A' });
    expect(r.action).toBe('created');
    expect(r.closed.status).toBe('completed');
    expect(r.archived.map((t) => t.name).sort()).toEqual(['LEGS', 'PULL']);
    const nuevo = r.block;
    await db.routines.add(row('n1', 'NUEVA', { blockId: nuevo.id, isImported: true, importedAt: new Date().toISOString() }));
    expect((await state()).n1.archived).toBeUndefined();
    expect((await db.blocks.get(nuevo.id)).status).toBe('active');
  });

  it('previewBlockCloseByCoachId muestra lo mismo que después archiva (sin tocar nada)', async () => {
    await seed();
    const antes = await state();
    const prev = await previewBlockCloseByCoachId('3A', '4A');
    expect(prev.templates.map((t) => t.name).sort()).toEqual(['LEGS', 'PULL']);
    expect(await state()).toEqual(antes);
    const r = await upsertBlockFromCoach({ coachId: '4A', name: 'Bloque 4A', closesCoachId: '3A' });
    expect(r.archived.map((t) => t._id).sort()).toEqual(prev.templates.map((t) => t._id).sort());
  });

  it('bloque a cerrar ya completado o inexistente: no archiva nada y avisa', async () => {
    await db.blocks.put({ ...B3, status: 'completed' });
    await db.routines.add(row('p1', 'PULL', { blockId: 'b3' }));
    const r = await upsertBlockFromCoach({ coachId: '4A', name: 'x', closesCoachId: '3A' });
    expect(r.archived).toEqual([]);
    expect((await state()).p1.archived).toBeUndefined();
    const r2 = await upsertBlockFromCoach({ coachId: '5A', name: 'y', closesCoachId: 'ZZ' });
    expect(r2.archived).toEqual([]);
    expect(r2.warnings.join(' ')).toMatch(/no encontrado/);
  });

  it('si falla el backup del CIERRE, el import no revienta: el bloque nuevo queda, el viejo sigue activo, no se archiva nada y se avisa', async () => {
    await seed();
    const antes = await state();
    ctl.failTag = 'pre-block-close';
    const r = await upsertBlockFromCoach({ coachId: '4A', name: 'x', closesCoachId: '3A' });
    expect(r.action).toBe('created');
    expect(r.closed).toBeNull();
    expect(r.archived).toEqual([]);
    expect(r.warnings.join(' ')).toMatch(/No se cerró el bloque/);
    expect((await db.blocks.get('b3')).status).toBe('active');
    expect(await state()).toEqual(antes);
  });

  it('si falla el backup PRE-IMPORT no se escribe nada (como antes)', async () => {
    await seed();
    ctl.failTag = 'pre-block-import';
    await expect(upsertBlockFromCoach({ coachId: '4A', name: 'x', closesCoachId: '3A' })).rejects.toThrow(/Respaldo previo a la importación/);
    expect((await db.blocks.get('b3')).status).toBe('active');
    expect(await db.blocks.count()).toBe(1);
  });

  it('bloque cerrado (skipped-closed): no archiva y trae archived: []', async () => {
    await db.blocks.put({ ...B3, status: 'completed' });
    const r = await upsertBlockFromCoach({ coachId: '3A', name: 'x' });
    expect(r.action).toBe('skipped-closed');
    expect(r.archived).toEqual([]);
  });
});

describe('blockId en la plantilla', () => {
  const parsed = { id: 'imp-1', name: 'PULL', exercises: [{ name: 'Remo', sets: [{ weight: '50', reps: '8' }] }] };

  it('el import guarda blockId; sin blockId no deja el campo; replace lo pisa', async () => {
    await convertImportedToRoutine(parsed, {}, {}, 'new', { blockId: 'b3' });
    expect((await state())['imp-1'].blockId).toBe('b3');
    await db.routines.clear();
    await convertImportedToRoutine(parsed, {}, {}, 'new');
    expect('blockId' in (await state())['imp-1']).toBe(false);
    await convertImportedToRoutine(parsed, {}, {}, 'new', { blockId: 'b3' });
    await convertImportedToRoutine({ ...parsed, _replaceTargetId: 'imp-1' }, {}, {}, 'replace', { blockId: 'b4' });
    const rows = await db.routines.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].blockId).toBe('b4');
  });

  it('temporal (empezar ahora): devuelve la plantilla con blockId pero no escribe', async () => {
    const r = await convertImportedToRoutine(parsed, {}, {}, 'temporary', { blockId: 'b3' });
    expect(r.blockId).toBe('b3');
    expect(await db.routines.count()).toBe(0);
  });

  it('clonar hereda blockId y NO hereda el rastro de archivado', () => {
    const c = buildRoutineClone({ _id: 5, routineId: 'a', id: 'a', name: 'PULL', blockId: 'b3', archived: true, archivedByBlockId: 'b3', archivedAt: 'x', exercises: [] }, [], { id: 'n', now: 'ahora' });
    expect(c.blockId).toBe('b3');
    expect('archivedByBlockId' in c).toBe(false);
    expect('archivedAt' in c).toBe(false);
  });
});
