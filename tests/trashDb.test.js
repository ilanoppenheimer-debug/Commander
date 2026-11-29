// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { db } from '../src/db/database.js';
import { trashSession, trashRoutine, getTrash, restoreTrashItem, deleteTrashItem, emptyTrash, purgeExpiredTrash } from '../src/db/trash.js';
import { createBackup, restoreFromBackup } from '../src/services/backupService.js';
import { clearAllData } from '../src/db/repository.js';
import { importToDexie } from '../src/services/strongImporter/importer.js';
import { renameExercise } from '../src/utils/exerciseRename.js';

const ctl = vi.hoisted(() => ({ failBackup: false, tags: [] }));
vi.mock('../src/services/backupService.js', async (orig) => {
  const m = await orig();
  return { ...m, createAutoBackup: (t) => { ctl.tags.push(t); return ctl.failBackup ? Promise.resolve({ success: false, error: 'boom' }) : m.createAutoBackup(t); } };
});
vi.mock('../src/services/googleDriveService.js', async (orig) => {
  const m = await orig();
  return { ...m, isSignedIn: async () => true, performDriveBackup: async () => {} };
});

const ex = [{ id: 'e', name: 'Sentadilla', sets: [] }];
const ago = (d) => new Date(Date.now() - d * 86400000).toISOString();
const clear = () => Promise.all([db.history.clear(), db.routines.clear(), db.trash.clear(), db.blocks.clear(), db.backups.clear(), db.customExercises.clear(), db.settings.clear()]);
beforeEach(async () => { ctl.failBackup = false; ctl.tags.length = 0; await clear(); });

describe('borrar actúa por FILA (_id)', () => {
  it('trashSession: dos filas con el mismo historyId → solo se va la elegida', async () => {
    const [a, b] = [await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01', exercises: ex }), await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01', exercises: ex })];
    expect(await trashSession(b)).toBe(true);
    expect((await db.history.toArray()).map((r) => r._id)).toEqual([a]);
    const t = await getTrash();
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ kind: 'session', name: 'S' });
    expect(t[0].data._id).toBe(b);
    expect(Date.parse(t[0].deletedAt)).toBeGreaterThan(Date.now() - 5000);
  });
  it('trashRoutine: dos filas con el mismo routineId → solo se va la elegida (antes se iban las dos)', async () => {
    const a = await db.routines.add({ routineId: 'r', id: 'r', name: 'LEGS', exercises: ex });
    const b = await db.routines.add({ routineId: 'r', id: 'r', name: 'LEGS', exercises: ex });
    await trashRoutine(a);
    expect((await db.routines.toArray()).map((r) => r._id)).toEqual([b]);
    expect((await getTrash())[0].kind).toBe('routine');
  });
  it('una fila inexistente no hace nada', async () => {
    expect(await trashSession(999)).toBe(false);
    expect(await db.trash.count()).toBe(0);
  });
});

describe('restaurar', () => {
  it('sesión: vuelve con su _id original; si el _id está ocupado entra como fila nueva', async () => {
    const id = await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01', exercises: ex });
    await trashSession(id);
    const [item] = await getTrash();
    expect(await restoreTrashItem(item.id)).toMatchObject({ ok: true, kind: 'session', archivedReason: null });
    expect((await db.history.toArray()).map((r) => r._id)).toEqual([id]);
    expect(await db.trash.count()).toBe(0);

    await trashSession(id);
    const otra = await db.history.add({ historyId: 'z', name: 'Z', completedAt: '2026-11-02', exercises: ex }); // toma otro _id
    await db.history.put({ _id: id, historyId: 'ocupa', name: 'OCUPA', completedAt: '2026-11-03', exercises: ex }); // ocupa el _id original
    await restoreTrashItem((await getTrash())[0].id);
    const rows = await db.history.toArray();
    expect(rows).toHaveLength(3);
    expect(rows.filter((r) => r.historyId === 'h')).toHaveLength(1);
    expect(otra).toBeTruthy();
  });
  it('plantilla: vuelve ACTIVA, archivada por nombre repetido o archivada por bloque cerrado (con la razón)', async () => {
    const id = await db.routines.add({ routineId: 'r', id: 'r', name: 'LEGS', exercises: ex, blockId: 'b1' });
    await db.blocks.put({ id: 'b1', status: 'active' });
    await trashRoutine(id);
    let r = await restoreTrashItem((await getTrash())[0].id);
    expect(r).toMatchObject({ ok: true, archivedReason: null });
    expect((await db.routines.get(id)).archived).toBeFalsy();

    await trashRoutine(id);
    await db.routines.add({ routineId: 'otra', id: 'otra', name: 'legs', exercises: ex });
    r = await restoreTrashItem((await getTrash())[0].id);
    expect(r.archivedReason).toBe('name-conflict');
    expect((await db.routines.get(id)).archived).toBe(true);

    await db.routines.clear();
    await db.routines.put({ _id: id, routineId: 'r', id: 'r', name: 'LEGS', exercises: ex, blockId: 'b1' });
    await trashRoutine(id);
    await db.blocks.put({ id: 'b1', status: 'completed' });
    r = await restoreTrashItem((await getTrash())[0].id);
    expect(r.archivedReason).toBe('block-closed');
    expect((await db.routines.get(id)).archived).toBe(true);
  });
  it('ítem inexistente → ok:false', async () => {
    expect((await restoreTrashItem(123)).ok).toBe(false);
  });
});

describe('eliminar ahora / vaciar', () => {
  it('deleteTrashItem borra solo ese; emptyTrash vacía y cuenta', async () => {
    for (const n of ['A', 'B', 'C']) await trashSession(await db.history.add({ historyId: n, name: n, completedAt: '2026-11-01', exercises: ex }));
    const [first] = await getTrash();
    await deleteTrashItem(first.id);
    expect(await db.trash.count()).toBe(2);
    expect(await emptyTrash()).toBe(2);
    expect(await db.trash.count()).toBe(0);
  });
});

describe('purga a los 30 días', () => {
  const put = (days, name) => db.trash.add({ kind: 'session', deletedAt: ago(days), name, data: { _id: 1, historyId: name, name, exercises: [] } });

  it('elimina solo lo vencido, con backup previo "pre-trash-purge"', async () => {
    await put(31, 'vieja'); await put(30.01, 'justa'); await put(29, 'reciente'); await put(0, 'hoy');
    const r = await purgeExpiredTrash();
    expect(r.purged).toBe(2);
    expect((await db.trash.toArray()).map((t) => t.name).sort()).toEqual(['hoy', 'reciente']);
    expect(ctl.tags).toEqual(['pre-trash-purge']);
    expect((await db.backups.toArray()).some((b) => b.trigger === 'pre-trash-purge')).toBe(true);
  });
  it('sin nada vencido no hace backup ni borra', async () => {
    await put(5, 'a');
    expect(await purgeExpiredTrash()).toEqual({ purged: 0 });
    expect(ctl.tags).toEqual([]);
    expect(await db.trash.count()).toBe(1);
  });
  it('si el backup falla, NO elimina nada (reintenta en la próxima apertura)', async () => {
    await put(40, 'vieja');
    ctl.failBackup = true;
    expect(await purgeExpiredTrash()).toEqual({ purged: 0, skipped: 'backup-failed' });
    expect(await db.trash.count()).toBe(1);
  });
  it('una fecha de borrado en el futuro (cerca o muy lejos) no se purga', async () => {
    await put(-3, 'futura'); await put(-40, 'muy futura');
    expect((await purgeExpiredTrash()).purged).toBe(0);
    expect(await db.trash.count()).toBe(2);
  });
});

describe('backup, restore y borrado total', () => {
  it('createBackup incluye la papelera; restaurar un backup CON papelera la reemplaza', async () => {
    await trashSession(await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01', exercises: ex }));
    const backup = await createBackup();
    expect(backup.counts.trash).toBe(1);
    expect(backup.data.trash).toHaveLength(1);
    await db.trash.clear();
    await db.trash.add({ kind: 'session', deletedAt: ago(1), name: 'otra', data: {} });
    await restoreFromBackup(backup);
    const t = await db.trash.toArray();
    expect(t).toHaveLength(1);
    expect(t[0].name).toBe('S');
  });
  it('un backup VIEJO (sin papelera) deja la papelera actual intacta', async () => {
    await db.trash.add({ kind: 'session', deletedAt: ago(1), name: 'queda', data: {} });
    const backup = await createBackup();
    delete backup.data.trash; delete backup.counts.trash; delete backup.checksum;
    await restoreFromBackup(backup);
    expect((await db.trash.toArray()).map((t) => t.name)).toEqual(['queda']);
  });
  it('clearAllData también vacía la papelera', async () => {
    await db.trash.add({ kind: 'session', deletedAt: ago(1), name: 'x', data: {} });
    await clearAllData();
    expect(await db.trash.count()).toBe(0);
  });
});

describe('integraciones', () => {
  it('importador de Strong: una sesión de Strong en la papelera cuenta como duplicada (no se reimporta)', async () => {
    await db.trash.add({ kind: 'session', deletedAt: ago(1), name: 'Strong', data: { _id: 1, historyId: 'strong-import-1', name: 'Strong', exercises: [] } });
    const r = await importToDexie([{ historyId: 'strong-import-1', name: 'Strong', completedAt: '2026-01-01', exercises: [] }, { historyId: 'strong-import-2', name: 'Otra', completedAt: '2026-01-02', exercises: [] }], [], { skipDuplicates: true });
    expect((await db.history.toArray()).map((s) => s.historyId)).toEqual(['strong-import-2']);
    expect(r.sessionsSkipped ?? 1).toBe(1);
  });
  it('renombrar un ejercicio propio también lo renombra dentro de la papelera (al restaurar no vuelve con el nombre viejo)', async () => {
    await db.customExercises.add({ name: 'Mi Ejercicio' });
    await db.trash.add({ kind: 'session', deletedAt: ago(1), name: 'S', data: { _id: 1, historyId: 'h', exercises: [{ name: 'Mi Ejercicio', sets: [] }, { name: 'Otro', sets: [] }] } });
    const r = await renameExercise('Mi Ejercicio', 'Nombre Nuevo');
    expect(r.ok).toBe(true);
    expect((await db.trash.toArray())[0].data.exercises.map((e) => e.name)).toEqual(['Nombre Nuevo', 'Otro']);
  });
});
