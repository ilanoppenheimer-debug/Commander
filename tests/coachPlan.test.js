// @vitest-environment jsdom
// El plan del Coach vive en el EJERCICIO (`coachPlan`): se copia al importar, se fotografía al iniciar desde una plantilla vieja, sobrevive a
// borrar/agregar/reordenar series y a los supersets, no pasa a un ejercicio sustituido ni a un reemplazo de "Actualizar plantilla", y no se pierde
// en el cierre, el historial ni el respaldo. Datos SINTÉTICOS.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { routineMd, exBlock } from './fixtures/builders.js';
import { parseRoutineMarkdown } from '../src/utils/routineImport/parser.js';
import { convertImportedToRoutine } from '../src/utils/routineImport/converter.js';
import { useSessionStore } from '../src/stores/sessionStore.js';
import { buildCompletedSession, pruneUnperformedExercises } from '../src/utils/sessionCompletion.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { planRoutineUpdate } from '../src/utils/routineUpdate.js';
import { swapExercise, dropSwapPlan } from '../src/utils/exerciseSwap.js';
import { planRowsFromSets, withCoachPlan, exercisePlan, planAsSets, formatCoachPlan } from '../src/utils/coachPlan.js';
import { hasPlannedSets, summarizePlannedSets } from '../src/utils/plannedSets.js';
import { planFromOtherExercise } from '../src/utils/dataReview/sessions.js';
import { db } from '../src/db/database.js';
import { createBackup, restoreFromBackup } from '../src/services/backupService.js';
import { saveRoutine, saveSession } from '../src/db/repository.js';

const E = (name, rows, equipo = 'dumbbell') => exBlock({ name, bullets: [`equipo: ${equipo}`, 'descanso: 90s'], rows });
const MD = routineMd({ exercises: [
  E('Press Banca', [['top', '100', '3', '8', '120s'], ['back', '94', '5', '8', '120s'], ['back', '94', '5', '8', '120s']], 'barbell'),
  E('Extensión Tríceps Katana', [['normal', '18.25', '10-12', '7–8', '90s'], ['normal', '18.25', '10-12', '7–8', '90s'], ['normal', '18.25', '10-12', '7–8', '90s']]),
  E('Curl Bayesiano', [['normal', '21.75', '10', '8', '90s'], ['normal', '21.75', '10', '8', '90s'], ['normal', '21.75', '10', '8', '90s']]),
  E('Laterales en Polea', [['normal', '5', '12', '8', '60s'], ['normal', '5', '12', '8', '60s']], 'cable'),
] });
const imported = async () => { const p = parseRoutineMarkdown(MD); return convertImportedToRoutine(p.routine ?? p); };
const S = () => useSessionStore.getState();
const exOf = (n) => S().session.exercises.find((e) => e.name === n);
const planLines = (r) => r.split('\n').filter((l) => /^  Plan/.test(l));
const fillAll = () => S().session.exercises.forEach((e) => e.sets.forEach((_, i) => { S().updateSet(e.id, i, 'weight', '17.5'); S().updateSet(e.id, i, 'reps', '12'); S().updateSet(e.id, i, 'rpe', '9'); S().toggleSetCompleted(e.id, i); }));
const closeAndReport = () => { const fin = S().session; const hist = buildCompletedSession({ sessionName: 'ACC', exercises: pruneUnperformedExercises(fin.exercises), session: fin, blockIds: [] }); return { hist, rep: generateSessionReport(hist, {}) }; };

beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())); });

describe('import: coachPlan por ejercicio', () => {
  it('copia las filas de la tabla (tipo, peso, reps, RPE, rangos) en orden, además del `planned` por serie', async () => {
    const r = await imported();
    const bench = r.exercises.find((e) => e.name === 'Press Banca');
    expect(bench.coachPlan).toEqual([
      { type: 'top', weight: '100', reps: '3', rpeText: '8' }, { type: 'back', weight: '94', reps: '5', rpeText: '8' }, { type: 'back', weight: '94', reps: '5', rpeText: '8' }]);
    expect(bench.sets.every((s) => s.planned)).toBe(true);
    expect(r.exercises.find((e) => e.name === 'Extensión Tríceps Katana').coachPlan[0]).toEqual({ type: 'normal', weight: '18.25', reps: '10-12', rpeText: '7–8' });
  });
  it('una tabla sin plan no crea el campo', () => {
    expect(withCoachPlan({ id: 'x', sets: [{ type: 'normal', weight: '5', reps: '5' }] })).toEqual({ id: 'x', sets: [{ type: 'normal', weight: '5', reps: '5' }] });
    expect(planRowsFromSets([{ type: 'normal' }, null])).toEqual([]);
  });
});

describe('sesión activa: borrar, agregar, reordenar y superset no tocan el plan', () => {
  it('la caso real: se borran series, la siguiente se recrea sin `planned`, se arma un superset de 3 → el plan sale completo y sin «parcial»', async () => {
    const r = await imported();
    S().startSession({ ...r, id: 'r1', isImported: true });
    const before = JSON.parse(JSON.stringify(S().session.exercises.map((e) => e.coachPlan)));
    // borra las series 2 y 3 de Katana y Bayesiano y agrega series nuevas (sin plan), como en el gym
    for (const n of ['Extensión Tríceps Katana', 'Curl Bayesiano']) { const e = exOf(n); S().removeSet(e.id, 2); S().removeSet(e.id, 1); S().addSet(e.id, { weight: '', reps: '', rpe: '', type: 'normal', completed: false }); S().addSet(e.id, { weight: '', reps: '', rpe: '', type: 'normal', completed: false }); }
    const idx = S().session.exercises.findIndex((e) => e.name === 'Extensión Tríceps Katana');
    S().toggleSuperset(idx); S().toggleSuperset(idx + 1);
    expect(exOf('Extensión Tríceps Katana').sets.filter((s) => s.planned)).toHaveLength(1);   // las recreadas no traen `planned`…
    expect(S().session.exercises.map((e) => e.coachPlan)).toEqual(before);                    // …pero el plan del ejercicio no cambió
    fillAll();
    const { hist, rep } = closeAndReport();
    expect(hist.exercises.map((e) => e.coachPlan)).toEqual(before);
    expect(planLines(rep)).toEqual([
      '  Plan: Top 100×3 @8 · Back 94×5 @8 (2 series)',
      '  Plan: Normal 18.25×10-12 @7–8 (3 series)',
      '  Plan: Normal 21.75×10 @8 (3 series)',
      '  Plan: Normal 5×12 @8 (2 series)']);
    expect(rep).not.toContain('parcial'); expect(rep).not.toContain('· plan');
    expect(rep).toContain('[superset A]');
  });
  it('un ejercicio agregado en la sesión no tiene plan ni línea', async () => {
    S().startSession({ ...(await imported()), id: 'r1', isImported: true });
    S().addExercise('Sentadilla', 'barbell');
    const added = S().session.exercises[S().session.exercises.length - 1];
    expect(added.coachPlan).toBeUndefined();
    S().updateSet(added.id, 0, 'weight', '100'); S().updateSet(added.id, 0, 'reps', '5'); S().toggleSetCompleted(added.id, 0);
    const { rep } = closeAndReport();
    expect(rep).toContain('## Sentadilla'); expect(planLines(rep.split('## Sentadilla')[1])).toEqual([]);
  });
});

describe('plantilla anterior a coachPlan: foto al iniciar la sesión', () => {
  it('startSession deduce coachPlan de los `planned` por serie solo si falta; la plantilla no cambia', async () => {
    const r = await imported();
    const old = { ...r, id: 'old', isImported: true, exercises: r.exercises.map(({ coachPlan, ...e }) => e) };   // como una plantilla importada antes de este cambio
    const snapshot = JSON.stringify(old);
    S().startSession(old);
    expect(exOf('Curl Bayesiano').coachPlan).toHaveLength(3);
    expect(JSON.stringify(old)).toBe(snapshot);
    expect(withCoachPlan({ coachPlan: [{ type: 'top', weight: '1' }], sets: [] }).coachPlan).toEqual([{ type: 'top', weight: '1' }]);   // si ya tiene, no se pisa
  });
});

describe('cambiar ejercicio y Actualizar plantilla', () => {
  it('el reemplazo no trae el plan, vuelve al regresar, y el reporte dice «Sustituye a» sin línea de plan', async () => {
    S().startSession({ ...(await imported()), id: 'r1', isImported: true });
    const orig = exOf('Curl Bayesiano');
    const sw = swapExercise(orig, 'Curl Martillo', { equipment: 'dumbbell', tag: null });
    expect(sw.coachPlan).toBeUndefined(); expect(sw.replacedFrom.plan.coachPlan).toHaveLength(3);
    expect(swapExercise(sw, 'Curl Bayesiano', {}).coachPlan).toEqual(orig.coachPlan);
    const rep = generateSessionReport({ historyId: 'h', name: 'X', completedAt: '2026-12-14T15:00:00Z', exercises: [dropSwapPlan({ ...sw, sets: sw.sets.map((s) => ({ ...s, weight: '20', reps: '10', completed: true })) })] });
    expect(planLines(rep)).toEqual([]); expect(rep).toContain('Sustituye a: Curl Bayesiano');
  });
  it('Actualizar plantilla conserva el plan; un reemplazo ocupa el lugar SIN el plan del original; las series nuevas no lo alteran', async () => {
    const r = await imported(); const routine = { ...r, id: 'r1', routineId: 'r1', isImported: true };
    S().discardSession(); S().startSession(routine);
    const e = exOf('Curl Bayesiano'); S().addSet(e.id, { weight: '', reps: '', rpe: '', type: 'normal', completed: false });
    const sw = exOf('Laterales en Polea'); S().updateSession((s) => ({ ...s, exercises: s.exercises.map((x) => x.id === sw.id ? swapExercise(x, 'Elevaciones Laterales', { equipment: 'dumbbell', tag: null }) : x) }));
    fillAll();
    const { exercises } = planRoutineUpdate(routine, S().session);
    expect(exercises.find((x) => x.name === 'Curl Bayesiano').coachPlan).toHaveLength(3);
    expect(exercises.find((x) => x.name === 'Curl Bayesiano').sets).toHaveLength(4);
    const rep = exercises.find((x) => x.name === 'Elevaciones Laterales');
    expect(rep).toBeTruthy(); expect(rep.coachPlan).toBeUndefined();
  });
});

describe('«Objetivo ▸» y Revisar datos leen el plan del ejercicio', () => {
  it('el resumen sale de coachPlan aunque las series reales ya no traigan plan', () => {
    const ex = { coachPlan: [{ type: 'top', weight: '100', reps: '3', rpeText: '8' }, { type: 'back', weight: '94', reps: '5', rpeText: '8' }, { type: 'back', weight: '94', reps: '5', rpeText: '8' }], sets: [{ type: 'normal' }, { type: 'normal' }] };
    expect(hasPlannedSets(planAsSets(ex))).toBe(true);
    expect(summarizePlannedSets(planAsSets(ex))).toEqual([{ label: 'Top', text: '100×3 @8', count: 1 }, { label: 'Back', text: '94×5 @8', count: 2 }]);
    expect(hasPlannedSets(planAsSets({ sets: [{ type: 'normal' }] }))).toBe(false);
  });
  it('el detector «Plan de otro ejercicio» también mira coachPlan', () => {
    const dom = { id: 'e1', name: 'Dominadas', sets: [{ type: 'normal' }] };
    const tpl = { routineId: 'r1', id: 'r1', name: 'DL', exercises: [dom] };
    const saved = (extra) => ({ historyId: 'h1', name: 'DL', routineId: 'r1', completedAt: '2026-12-04T15:00:00Z', exercises: [{ ...dom, name: 'Remo Mancuerna', ...extra }] });
    expect(planFromOtherExercise.run({ history: [saved({ coachPlan: [{ type: 'normal', weight: '10', reps: '5' }] })], routines: [tpl] })).toHaveLength(1);
    expect(planFromOtherExercise.run({ history: [saved({})], routines: [tpl] })).toEqual([]);
  });
});

describe('no-pérdida: historial y respaldo', () => {
  it('la sesión guardada, el respaldo y la restauración conservan coachPlan idéntico; el plan por serie no se toca', async () => {
    const r = await imported();
    await saveRoutine({ ...r, id: 'r1', routineId: 'r1' });
    S().discardSession(); S().startSession({ ...r, id: 'r1', isImported: true }); fillAll();
    const { hist } = closeAndReport();
    await saveSession(hist);
    const bk = await createBackup();
    const strip = (rows) => rows.map(({ _id, ...x }) => x);
    const histBefore = strip(await db.history.toArray()); const routBefore = strip(await db.routines.toArray());
    await Promise.all(db.tables.map((t) => t.clear()));
    await restoreFromBackup(JSON.parse(JSON.stringify(bk)));   // pasa por JSON, como el archivo descargado
    expect(strip(await db.history.toArray())).toEqual(histBefore);
    expect(strip(await db.routines.toArray())).toEqual(routBefore);
    const back = (await db.history.toArray())[0];
    expect(back.exercises.map((e) => e.coachPlan?.length)).toEqual([3, 3, 3, 2]);
    expect(back.exercises.every((e) => e.sets.every((s) => s.planned))).toBe(true);   // `planned` por serie intacto (rollback seguro)
  });
});

describe('exercisePlan / formatCoachPlan', () => {
  it('sesión vieja: se deduce de las series; parcial solo si una serie con datos no lo trae; sustituido: nada', () => {
    const pl = { weight: '47.5', reps: '10', rpeText: '8' };
    expect(exercisePlan({ sets: [{ planned: pl }, { planned: pl }] })).toMatchObject({ partial: false, source: 'sets' });
    expect(exercisePlan({ sets: [{ planned: pl }, {}] }).partial).toBe(true);
    expect(exercisePlan({ sets: [{ planned: pl }, {}] }, { hasData: (s) => !!s.planned }).partial).toBe(false);
    expect(exercisePlan({ sets: [{ planned: pl }], replacedFrom: { name: 'X' } }).rows).toEqual([]);
  });
  it('solo se juntan filas idénticas CONSECUTIVAS', () => {
    const n = { type: 'normal', weight: '5', reps: '5' }; const b = { type: 'back', weight: '5', reps: '5' };
    expect(formatCoachPlan([n, n, b, n])).toBe('Normal 5×5 (2 series) · Back 5×5 · Normal 5×5');
  });
});
