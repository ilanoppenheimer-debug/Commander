// @vitest-environment jsdom
// Revisar datos: "Implemento que la variante no ofrece" (Remo Mancuerna guardado como peso corporal el 04-12-2026) con la acción "Corregir
// implemento" (backup previo + Deshacer), y el selector de implemento del editor del historial. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { db } from '../src/db/database.js';
import { implementNotOffered } from '../src/utils/dataReview/sessions.js';
import { planAction } from '../src/utils/dataReview/actions.js';
import { autoBackupLabel } from '../src/utils/backupLabels.js';
import * as A from '../src/db/dataReviewActions.js';

const ctl = vi.hoisted(() => ({ tags: [], failBackup: false, downloads: [], seenDuringBackup: [] }));
vi.mock('../src/services/backupService.js', async (orig) => {
  const m = await orig();
  return {
    ...m,
    createAutoBackup: (t) => { ctl.tags.push(t); return ctl.failBackup ? Promise.resolve({ success: false, error: 'boom' }) : m.createAutoBackup(t); },
    downloadBackupAsFile: async () => { ctl.downloads.push(1); ctl.seenDuringBackup.push(JSON.stringify((await db.history.toArray()).map((r) => r.exercises.map((e) => e.equipment)))); return 'x.json'; },
  };
});
vi.mock('../src/services/googleDriveService.js', async (orig) => ({ ...(await orig()), isSignedIn: async () => false }));

const st = { id: 's', type: 'normal', weight: '50', reps: '10', rpe: '7', completed: true };
const ses = (id, exs, extra = {}) => ({ historyId: id, name: 'DL', completedAt: '2026-12-04T15:00:00Z', exercises: exs.map(([name, equipment], i) => ({ id: `e${i}`, name, equipment, sets: [{ ...st, id: `s${i}` }] })), ...extra });
beforeEach(async () => { cleanup(); ctl.tags.length = 0; ctl.failBackup = false; ctl.downloads.length = 0; ctl.seenDuringBackup.length = 0; await Promise.all(db.tables.map((t) => t.clear())); });
afterEach(() => vi.restoreAllMocks());

describe('detector', () => {
  const run = (history) => implementNotOffered.run({ history });
  it('avisa: variante de UN implemento guardada con otro (Remo Mancuerna como peso corporal)', () => {
    const [f] = run([ses('h1', [['Remo Mancuerna', 'bodyweight']])]);
    expect(f.what).toContain('«Remo Mancuerna»: peso corporal → mancuerna');
    expect(f.evidence.ejercicios).toEqual([{ nombre: 'Remo Mancuerna', guardado: 'bodyweight', ficha: 'dumbbell' }]);
    expect(f.where.kind).toBe('session');
  });
  it('no avisa: implemento correcto, sin implemento, variante con varios implementos (puede ser legítimo) o fuera de la tabla', () => {
    expect(run([ses('h1', [['Remo Mancuerna', 'dumbbell']])])).toEqual([]);
    expect(run([ses('h1', [['Remo Mancuerna', null]])])).toEqual([]);
    expect(run([ses('h1', [['Curl de Bíceps', 'machine']])])).toEqual([]);
    expect(run([ses('h1', [['Ejercicio Inventado', 'cable']])])).toEqual([]);
    expect(run([null, {}, { exercises: 'x' }])).toEqual([]);
  });
  it('un hallazgo por sesión, con una línea por ejercicio si son varios', () => {
    const fs = run([ses('h1', [['Remo Mancuerna', 'bodyweight'], ['Sentadilla Hack', 'barbell'], ['Remo Mancuerna', 'dumbbell']]), ses('h2', [['Remo Mancuerna', 'bodyweight']])]);
    expect(fs).toHaveLength(2);
    expect(fs[0].what).toContain('2 ejercicios con otro implemento'); expect(fs[0].lines).toHaveLength(2);
    expect(fs[1].lines).toBeNull();
  });
});

describe('acción "Corregir implemento"', () => {
  const find = async () => (await A.reviewWithActions()).result.groups.flatMap((g) => g.findings).find((f) => f.detector === 'implement-not-offered');
  it('el planificador cambia SOLO el implemento (series intactas) y la acción se llama "Corregir implemento"', async () => {
    await db.history.add(ses('h1', [['Remo Mancuerna', 'bodyweight'], ['Press Banca', 'barbell']]));
    const f = await find();
    expect(f.action).toMatchObject({ label: 'Corregir implemento', type: 'fix-implement' });
    const s = { history: await db.history.toArray(), now: 1 };
    const plan = planAction(f, s);
    const next = plan.ops[0].patch.exercises;
    expect(next.map((e) => e.equipment)).toEqual(['dumbbell', 'barbell']);
    expect(next[0].sets).toEqual(s.history[0].exercises[0].sets);
    expect(plan.confirm.items).toEqual(['«Remo Mancuerna»: peso corporal → mancuerna']);
  });
  it('runAction: backup previo, corrige, y Deshacer devuelve el implemento guardado', async () => {
    await db.history.add(ses('h1', [['Remo Mancuerna', 'bodyweight']]));
    const before = await db.history.toArray();
    const r = await A.runAction(await find());
    expect(r.ok).toBe(true); expect(ctl.tags).toEqual(['pre-review-fix-implement']);
    expect((await db.history.toArray())[0].exercises[0].equipment).toBe('dumbbell');
    expect(await find()).toBeUndefined();
    expect(await A.undoChange(r.entryId)).toEqual({ ok: true, restored: 1, skipped: 0 });
    expect(await db.history.toArray()).toEqual(before);
  });
  it('si el backup falla no escribe; si la sesión cambió después, Deshacer no la pisa', async () => {
    await db.history.add(ses('h1', [['Remo Mancuerna', 'bodyweight']]));
    ctl.failBackup = true;
    expect(await A.runAction(await find())).toEqual({ ok: false, reason: 'backup-failed' });
    expect((await db.history.toArray())[0].exercises[0].equipment).toBe('bodyweight');
    ctl.failBackup = false;
    const r = await A.runAction(await find());
    await db.history.toCollection().modify((x) => { x.name = 'DL editada'; });
    expect(await A.undoChange(r.entryId)).toEqual({ ok: true, restored: 0, skipped: 1 });
    expect((await db.history.toArray())[0].exercises[0].equipment).toBe('dumbbell');
  });
  it('el respaldo automático lleva nombre en español', () => {
    expect(autoBackupLabel('pre-review-fix-implement')).toBe('Antes de corregir un implemento');
  });
  it('tras corregir, el Remo vuelve a aparecer en su historial (la variante coincide con el implemento de la ficha)', async () => {
    await db.history.add(ses('h1', [['Remo Mancuerna', 'bodyweight']]));
    await A.runAction(await find());
    const { makeVariantMatcher } = await import('../src/utils/exerciseVariant.js');
    expect(makeVariantMatcher('Remo Mancuerna', 'dumbbell')((await db.history.toArray())[0].exercises[0])).toBe(true);
  });
});

describe('editor del historial: selector de implemento', () => {
  const session = ses('h-dl', [['Remo Mancuerna', 'bodyweight']]);
  const open = async (onSaved = vi.fn()) => {
    const SessionEditor = (await import('../src/components/history/SessionEditor.jsx')).default;
    await db.history.add(session);
    render(h(SessionEditor, { session: { ...session }, onSaved, onCancel: () => {}, customExercises: [], addCustomExercise: () => {}, removeCustomExercise: () => {}, history: [] }));
    return { select: await screen.findByLabelText('Implemento'), onSaved };
  };

  it('muestra el implemento guardado y las opciones de la variante en español (Esta variante / Otro)', async () => {
    const { select } = await open();
    expect(select.value).toBe('bodyweight');
    const mine = [...select.querySelectorAll('optgroup[label="Esta variante"] option')].map((o) => o.textContent);
    expect(mine).toEqual(['Mancuernas']);
    expect(select.querySelector('optgroup[label="Otro"]')).toBeTruthy();
    expect(select.querySelector('option[value=""]').textContent).toBe('Sin definir');
  });
  it('cambiarlo y guardar: el implemento queda en la fila y el backup se crea ANTES de escribir', async () => {
    const { select, onSaved } = await open();
    fireEvent.change(select, { target: { value: 'dumbbell' } });
    fireEvent.click(await screen.findByRole('button', { name: /Guardar Cambios/ }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(ctl.downloads).toHaveLength(1);
    expect(ctl.seenDuringBackup[0]).toBe('[["bodyweight"]]');          // al respaldar, la fila todavía tenía el implemento viejo
    const row = (await db.history.toArray())[0];
    expect(row.exercises[0].equipment).toBe('dumbbell');
    expect(row.exercises[0].sets).toEqual(session.exercises[0].sets);   // series intactas
  });
  it('"Sin definir" lo deja en null; cancelar no escribe nada', async () => {
    const { select } = await open();
    fireEvent.change(select, { target: { value: '' } });
    expect(select.value).toBe('');
    expect((await db.history.toArray())[0].exercises[0].equipment).toBe('bodyweight');   // sin guardar, la fila no cambió
    expect(ctl.downloads).toHaveLength(0);
  });
  it('es independiente por ejercicio', async () => {
    const SessionEditor = (await import('../src/components/history/SessionEditor.jsx')).default;
    const two = ses('h-2', [['Remo Mancuerna', 'bodyweight'], ['Press Banca', 'barbell']]);
    await db.history.add(two); const onSaved = vi.fn();
    render(h(SessionEditor, { session: { ...two }, onSaved, onCancel: () => {}, customExercises: [], addCustomExercise: () => {}, removeCustomExercise: () => {}, history: [] }));
    const selects = await screen.findAllByLabelText('Implemento');
    expect(selects.map((s) => s.value)).toEqual(['bodyweight', 'barbell']);
    fireEvent.change(selects[0], { target: { value: 'dumbbell' } });
    fireEvent.click(await screen.findByRole('button', { name: /Guardar Cambios/ }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect((await db.history.toArray())[0].exercises.map((e) => e.equipment)).toEqual(['dumbbell', 'barbell']);
  });
});
