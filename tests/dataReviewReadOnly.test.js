// @vitest-environment jsdom
// "Revisar datos" no escribe NADA: todas las transacciones de IndexedDB son 'readonly', ningún hook de escritura de Dexie se dispara,
// no se toca localStorage y los datos quedan idénticos. Más una guarda estática: los archivos de la función no importan nada de escritura.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import fs from 'fs';
import path from 'path';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

let db; let reviewData; let DataReviewPanel; let ConfirmProvider;
beforeAll(async () => {
  ({ db } = await import('../src/db/database.js'));
  ({ reviewData } = await import('../src/db/dataReview.js'));
  DataReviewPanel = (await import('../src/components/dataReview/DataReviewPanel.jsx')).default;
  ({ ConfirmProvider } = await import('../src/components/ui/ConfirmDialog.jsx'));
});

const st = (w, r) => ({ type: 'normal', weight: w, reps: r, rpe: '', completed: true });
const ex = (name, equipment, sets) => ({ id: name, name, equipment, sets });
const legs = () => [ex('Sentadilla', 'barbell', [st(100, 5)])];
const seed = async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await db.history.bulkAdd([
    { historyId: 'a', name: 'LEGS', completedAt: '2026-11-27T22:00:00Z', exercises: legs() }, { historyId: 'b', name: 'LEGS', completedAt: '2026-11-27T22:00:05Z', exercises: legs() },
    { historyId: 'c', name: 'Vacía', completedAt: '2026-11-28T22:00:00Z', exercises: [] }, { historyId: 'd', name: 'Rara', completedAt: '2026-11-29T22:00:00Z', blockIds: ['no-existe'], exercises: [ex('Remo con Barra', 'barbell', [st(40, 90)])] },
  ]);
  await db.routines.bulkAdd([{ routineId: 'r1', name: 'PULL', archived: false, exercises: [] }, { routineId: 'r2', name: 'pull', archived: false, exercises: [] }]);
  await db.blocks.add({ id: 'b1', name: 'Borrador', status: 'draft', appliesTo: [] });
  await db.customExercises.add({ name: 'Sin uso' });
  await db.settings.put({ key: 'algo', value: 1 });
};
const dump = async () => JSON.stringify(await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()])));

describe('cero escrituras', () => {
  // Se instrumentan las operaciones de los object stores de IndexedDB (fake-indexeddb): cada una anota la operación y el modo de su
  // transacción. Un control (una escritura de prueba antes de medir) demuestra que la instrumentación ve las escrituras.
  const OPS = ['get', 'getAll', 'getAllKeys', 'getKey', 'openCursor', 'openKeyCursor', 'count', 'put', 'add', 'delete', 'clear'];
  const WRITE_OPS = new Set(['put', 'add', 'delete', 'clear']);
  let ops; let writes; const restore = [];
  const instrument = () => {
    for (const op of OPS) {
      const orig = IDBObjectStore.prototype[op];
      IDBObjectStore.prototype[op] = function wrapped(...a) { ops.push({ op, mode: this.transaction?.mode }); return orig.apply(this, a); };
      restore.push(() => { IDBObjectStore.prototype[op] = orig; });
    }
    for (const t of db.tables) for (const hk of ['creating', 'updating', 'deleting']) { const fn = () => { writes.push(`${t.name}:${hk}`); }; t.hook(hk, fn); restore.push(() => t.hook(hk).unsubscribe(fn)); }
  };
  beforeEach(async () => { await seed(); await db.history.count(); ops = []; writes = []; instrument(); });
  afterEach(() => { restore.splice(0).forEach((f) => f()); cleanup(); vi.restoreAllMocks(); });

  it('control: la instrumentación sí ve una escritura (si no, el resto no probaría nada)', async () => {
    await db.settings.put({ key: 'control', value: 1 });
    expect(ops.some((o) => o.op === 'put' && o.mode === 'readwrite')).toBe(true);
    expect(writes).toContain('settings:creating');
    await db.settings.delete('control');
  });

  it('una revisión completa: solo lecturas en transacciones readonly, ningún hook de escritura, datos idénticos y localStorage intacto', async () => {
    const before = await dump(); const setItem = vi.spyOn(localStorage, 'setItem'); const removeItem = vi.spyOn(localStorage, 'removeItem');
    ops.length = 0; writes.length = 0;
    const r = await reviewData();
    expect(r.total).toBeGreaterThan(3);   // encontró cosas: no es una prueba vacía
    expect(ops.length).toBeGreaterThan(3);
    expect(ops.filter((o) => WRITE_OPS.has(o.op))).toEqual([]);
    expect(new Set(ops.map((o) => o.mode))).toEqual(new Set(['readonly']));
    expect(writes).toEqual([]);
    expect(setItem).not.toHaveBeenCalled(); expect(removeItem).not.toHaveBeenCalled();
    expect(await dump()).toBe(before);
  });

  it('el mismo recorrido por la pantalla (revisar, desplegar, copiar el reporte): cero escrituras', async () => {
    const before = await dump(); const setItem = vi.spyOn(localStorage, 'setItem');
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue() }, configurable: true });
    ops.length = 0; writes.length = 0;
    render(h(ConfirmProvider, null, h(DataReviewPanel, { showNotify: vi.fn(), onGoToHistory: vi.fn() })));
    fireEvent.click(screen.getByRole('button', { name: /Revisar ahora/ }));
    await screen.findByTestId('review-summary');
    for (const b of screen.getAllByRole('button').filter((x) => x.hasAttribute('aria-expanded'))) fireEvent.click(b);
    fireEvent.click(screen.getByRole('button', { name: /Copiar reporte/ }));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalled());
    expect(ops.length).toBeGreaterThan(3);
    expect(ops.filter((o) => WRITE_OPS.has(o.op))).toEqual([]); expect(new Set(ops.map((o) => o.mode))).toEqual(new Set(['readonly']));
    expect(writes).toEqual([]); expect(setItem).not.toHaveBeenCalled();
    expect(await dump()).toBe(before);
  });
});

describe('guarda estática', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
  const files = [...walk('src/utils/dataReview'), ...walk('src/components/dataReview'), 'src/db/dataReview.js'];
  it('ningún archivo de "Revisar datos" escribe: ni db.tabla.put/add/delete/update/modify/clear/bulk*, ni setSetting/deleteSetting, ni localStorage.setItem, ni transacciones rw', () => {
    expect(files.length).toBeGreaterThanOrEqual(8);
    const bad = [];
    for (const f of files) {
      fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''");
        if (/\bdb\.\w+\.(put|add|delete|update|modify|clear|bulk\w+)\s*\(/.test(code) || /\.(put|modify|bulkPut|bulkAdd|bulkDelete|bulkUpdate)\s*\(/.test(code) // .add/.delete/.clear de un Set o un Map no son escrituras de la base
          || /\b(setSetting|deleteSetting|saveRoutine|saveSession|saveClosedSession|upsertBlock|deleteBlock|trashSession|replaceAllExerciseMeta|writeRawExerciseMeta|saveExerciseMeta)\b/.test(code)
          || /localStorage\.(setItem|removeItem|clear)/.test(code) || /transaction\(\s*['"]rw/.test(code)) bad.push(`${f}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(bad).toEqual([]);
  });
  it('el único acceso a la base es db/dataReview.js, y solo con toArray()', () => {
    const src = fs.readFileSync('src/db/dataReview.js', 'utf8');
    expect(src.match(/db\.\w+\.\w+\(/g).every((c) => c.endsWith('.toArray(')) ).toBe(true);
    for (const f of files.filter((x) => x !== 'src/db/dataReview.js')) expect(fs.readFileSync(f, 'utf8')).not.toMatch(/from '[./]*(db\/database|database)'/);
  });
});
