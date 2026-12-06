// Cambiar ejercicio dentro de la sesión: el plan del Coach del ejercicio ORIGINAL no pasa al nuevo (caso real: Dominadas PC+12.5×5 @7 →
// Remo Mancuerna), se restaura si se vuelve al original, el reporte dice "Sustituye a", "Actualizar plantilla" no pega datos del reemplazo
// en el original y Revisar datos avisa de las sesiones que ya quedaron así. Datos sintéticos.
import { describe, it, expect } from 'vitest';
import { swapExercise, dropSwapPlan } from '../src/utils/exerciseSwap.js';
import { prefillFromPlan } from '../src/utils/plannedSets.js';
import { stripRuntimeFields } from '../src/utils/runtimeFields.js';
import { planRoutineUpdate } from '../src/utils/routineUpdate.js';
import { planFromOtherExercise } from '../src/utils/dataReview/sessions.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';

const planned = { weight: 'PC+12.5', reps: '5', rpeText: '7' };
const dom = () => ({
  id: 'ex-dom', name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary', restSeconds: 120, supersetId: 'ss-1', backoffPct: 0.9,
  notes: 'Controla la bajada', decisionAdaptativa: ['Si sube fácil, +2.5'], exerciseNotes: 'me molestó el codo',
  sets: [
    { id: 's1', type: 'normal', weight: '12.5', reps: '5', rpe: '7', completed: false, notes: 'n1', planned, plannedRpe: '7' },
    { id: 's2', type: 'normal', weight: '12.5', reps: '5', rpe: '7', completed: false, notes: '', planned },
  ],
});
const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };
const REMO = { equipment: 'dumbbell', tag: 'secondary' };

describe('prefillFromPlan (lo que el import deja escrito)', () => {
  it('peso numérico o PC+N → N; PC solo → vacío; reps y RPE solo si son un número (un rango no se escribe)', () => {
    expect(prefillFromPlan({ weight: 'PC+12.5', reps: '5', rpeText: '7' })).toEqual({ weight: '12.5', reps: '5', rpe: '7' });
    expect(prefillFromPlan({ weight: '100', reps: '8-10', rpeText: '7–8' })).toEqual({ weight: '100', reps: '', rpe: '' });
    expect(prefillFromPlan({ weight: 'PC', reps: '25s' })).toEqual({ weight: '', reps: '', rpe: '' });
    expect(prefillFromPlan(undefined)).toEqual({ weight: '', reps: '', rpe: '' });
  });
});

describe('swapExercise: qué viaja y qué no', () => {
  it('caso real: el plan, la nota del Coach, el implemento y los valores precargados NO pasan; la ranura, el descanso y lo del atleta sí', () => {
    const out = swapExercise(deepFreeze(dom()), 'Remo Mancuerna', REMO);
    expect(out).toMatchObject({ id: 'ex-dom', name: 'Remo Mancuerna', equipment: 'dumbbell', tag: 'secondary', restSeconds: 120, supersetId: 'ss-1', exerciseNotes: 'me molestó el codo', notes: '', decisionAdaptativa: null });
    expect(out.backoffPct).toBeUndefined();
    for (const s of out.sets) {
      expect(s.planned).toBeUndefined(); expect(s.plannedRpe).toBeUndefined(); expect(s.targetSeconds).toBeUndefined();
      expect([s.weight, s.reps, s.rpe]).toEqual(['', '', '']);            // los 12.5 × 5 @7 eran VALORES, no placeholders: se vacían
      expect(s.type).toBe('normal'); expect(s.completed).toBe(false);
    }
    expect(out.sets[0].notes).toBe('n1');                                    // la nota del atleta en la serie queda
    expect(out.replacedFrom).toMatchObject({ name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary' });
  });
  it('lo que el atleta SÍ tocó queda: un peso distinto del precargado se conserva, el que coincide se vacía', () => {
    const ex = dom(); ex.sets[0].weight = '15'; ex.sets[1].reps = '8';
    const out = swapExercise(ex, 'Remo Mancuerna', REMO);
    expect([out.sets[0].weight, out.sets[0].reps, out.sets[0].rpe]).toEqual(['15', '', '']);
    expect([out.sets[1].weight, out.sets[1].reps, out.sets[1].rpe]).toEqual(['', '8', '']);
  });
  it('una serie ya MARCADA es dato real: conserva peso/reps/RPE aunque coincidan con el plan (pero pierde el plan)', () => {
    const ex = dom(); ex.sets[0].completed = true;
    const out = swapExercise(ex, 'Remo Mancuerna', REMO);
    expect([out.sets[0].weight, out.sets[0].reps, out.sets[0].rpe, out.sets[0].completed]).toEqual(['12.5', '5', '7', true]);
    expect(out.sets[0].planned).toBeUndefined();
  });
  it('con la base de inicio de la sesión: un valor de la plantilla actualizada (60) sin tocar también se vacía; uno distinto de esa base queda', () => {
    const ex = dom(); ex.sets[0].weight = '60'; ex.sets[1].weight = '62';
    const baselines = { s1: { weight: '60', reps: '5', rpe: '7' }, s2: { weight: '60', reps: '5', rpe: '7' } };
    const out = swapExercise(ex, 'Remo Mancuerna', { ...REMO, baselines });
    expect(out.sets[0].weight).toBe('');                                     // igual a la base: sin tocar
    expect(out.sets[1].weight).toBe('62');                                   // distinto de la base: lo escribió el atleta
    expect(swapExercise(ex, 'Remo Mancuerna', REMO).sets[0].weight).toBe('60'); // sin base y ≠ plan derivado: se conserva (no se puede saber)
  });
  it('elegir el mismo ejercicio no hace nada (no se pierde el plan por un toque)', () => {
    const ex = dom();
    expect(swapExercise(ex, 'dominadas', REMO)).toBe(ex);
  });
  it('sin implemento ni tag de la ficha: quedan en null (nunca los del original)', () => {
    const out = swapExercise(dom(), 'Curl', {});
    expect(out.equipment).toBeNull(); expect(out.tag).toBeNull();
  });
});

describe('volver al original y cambios en cadena', () => {
  it('volver a Dominadas restaura TODO lo de antes (plan, valores, nota, implemento, tag) y borra replacedFrom', () => {
    const original = dom();
    const swapped = swapExercise(original, 'Remo Mancuerna', REMO);
    expect(swapExercise(swapped, 'Dominadas', { equipment: 'machine', tag: 'x' })).toEqual(original);
  });
  it('si en el reemplazo el atleta escribió un valor, al volver no se pisa con el precargado', () => {
    const swapped = swapExercise(dom(), 'Remo Mancuerna', REMO);
    swapped.sets[0] = { ...swapped.sets[0], weight: '50', reps: '10' };
    const back = swapExercise(swapped, 'Dominadas', {});
    expect([back.sets[0].weight, back.sets[0].reps, back.sets[0].rpe]).toEqual(['50', '10', '7']);
    expect(back.sets[0].planned).toEqual(planned);
  });
  it('A → B → C recuerda a A (no a B) y C → A restaura el plan de A', () => {
    const original = dom();
    const c = swapExercise(swapExercise(original, 'Remo Mancuerna', REMO), 'Curl Bíceps', { equipment: 'dumbbell', tag: null });
    expect(c.replacedFrom.name).toBe('Dominadas'); expect(c.name).toBe('Curl Bíceps');
    expect(swapExercise(c, 'Dominadas', {})).toEqual(original);
  });
  it('las series agregadas después se mantienen al volver; las borradas no reaparecen', () => {
    const swapped = swapExercise(dom(), 'Remo Mancuerna', REMO);
    swapped.sets = [swapped.sets[0], { id: 'nueva', type: 'normal', weight: '40', reps: '8', rpe: '', completed: false }];
    const back = swapExercise(swapped, 'Dominadas', {});
    expect(back.sets.map((s) => s.id)).toEqual(['s1', 'nueva']);
    expect(back.sets[1]).toEqual({ id: 'nueva', type: 'normal', weight: '40', reps: '8', rpe: '', completed: false });
  });
  it('dropSwapPlan deja solo de quién es sustituto; stripRuntimeFields (plantillas) quita replacedFrom entero', () => {
    const swapped = swapExercise(dom(), 'Remo Mancuerna', REMO);
    expect(swapped.replacedFrom.plan).toBeTruthy();
    expect(dropSwapPlan(swapped).replacedFrom).toEqual({ name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary' });
    expect(dropSwapPlan(dom())).toEqual(dom());
    expect(stripRuntimeFields([swapped])[0].replacedFrom).toBeUndefined();
  });
});

describe('reporte de sesión', () => {
  const session = (ex) => ({ historyId: 'h', name: 'DL', completedAt: '2026-12-04T15:00:00Z', exercises: [ex] });
  const done = (ex) => ({ ...ex, sets: ex.sets.map((s, i) => ({ ...s, weight: '50', reps: '10', rpe: '7', completed: true })) });
  it('con el reemplazo: "Sustituye a: Dominadas" y NINGÚN sufijo "· plan" (en ninguna serie)', () => {
    const swapped = dropSwapPlan(done(swapExercise(dom(), 'Remo Mancuerna', REMO)));
    const t = generateSessionReport(session(swapped));
    expect(t).toContain('## Remo Mancuerna');
    expect(t).toContain('  Sustituye a: Dominadas');
    expect(t).not.toMatch(/· plan/);
    expect(t.indexOf('Sustituye a')).toBeGreaterThan(t.indexOf('## Remo Mancuerna'));
  });
  it('sin reemplazo no aparece la línea y el sufijo de plan sigue donde corresponde (serie que se desvía)', () => {
    const ex = done(dom()); ex.sets[0].reps = '8';
    const out = generateSessionReport(session(ex));
    expect(out).not.toContain('Sustituye a');
    expect(out).toMatch(/1\. .*· plan PC\+12\.5×5 @7/);
  });
});

describe('Actualizar plantilla tras un cambio de ejercicio', () => {
  const routine = () => ({ id: 'r1', routineId: 'r1', name: 'DL', exercises: [dom()] });
  it('el reemplazo NO se empareja por id con el original: la plantilla conserva Dominadas intacta y agrega el nuevo con id propio', () => {
    const r = routine();
    const swapped = swapExercise(dom(), 'Remo Mancuerna', REMO);
    swapped.sets = swapped.sets.map((s) => ({ ...s, weight: '50', reps: '10', rpe: '7', completed: true }));
    const { changes, exercises } = planRoutineUpdate(r, { exercises: [dropSwapPlan(swapped)] });
    expect(changes.map((c) => c.type)).toEqual(['add_exercise']);
    expect(exercises).toHaveLength(2);
    expect(exercises[0]).toEqual(r.exercises[0]);                                      // Dominadas: ni peso, ni reps, ni plan tocados
    expect(exercises[1]).toMatchObject({ name: 'Remo Mancuerna' });
    expect(exercises[1].id).not.toBe('ex-dom');                                        // sin ids repetidos en la plantilla
    expect(exercises[1].replacedFrom).toBeUndefined();
    expect(exercises[1].sets.every((s) => s.planned === undefined)).toBe(true);        // y sin plan del original
  });
  it('si se volvió al original, se empareja por id como siempre y actualiza peso y reps', () => {
    const r = routine();
    const back = swapExercise(swapExercise(dom(), 'Remo Mancuerna', REMO), 'Dominadas', {});
    back.sets = back.sets.map((s) => ({ ...s, weight: '15', reps: '6', completed: true }));
    const { changes } = planRoutineUpdate(r, { exercises: [back] });
    expect(changes.every((c) => c.type === 'update_set')).toBe(true); expect(changes.length).toBe(2);
  });
  it('un ejercicio sin reemplazo con el mismo id y distinto nombre sigue emparejándose por id (comportamiento anterior)', () => {
    const r = routine(); const ex = dom(); ex.name = 'Dominadas Pronas'; ex.sets = ex.sets.map((s) => ({ ...s, weight: '20', reps: '5', completed: true }));
    expect(planRoutineUpdate(r, { exercises: [ex] }).changes.map((c) => c.type)).toEqual(['update_set', 'update_set']);
  });
});

describe('detector "Plan de otro ejercicio" (sesiones ya guardadas con el problema)', () => {
  const tpl = { routineId: 'r1', id: 'r1', name: 'DL', exercises: [dom()] };
  const saved = (name, extra = {}) => ({ historyId: 'h1', name: 'DL', routineId: 'r1', completedAt: '2026-12-04T15:00:00Z', exercises: [{ ...dom(), name, ...extra }] });
  it('avisa: mismo id de la plantilla, otro nombre, series con plan', () => {
    const [f] = planFromOtherExercise.run({ history: [saved('Remo Mancuerna')], routines: [tpl] });
    expect(f).toMatchObject({ severity: 'revisar', evidence: { ejercicio: 'Remo Mancuerna', original: 'Dominadas' } });
    expect(f.what).toContain('«Remo Mancuerna» trae el plan de «Dominadas»');
  });
  it('no avisa: mismo ejercicio, con replacedFrom, sin plan en las series, sin plantilla o sin routineId', () => {
    const run = (h, r = [tpl]) => planFromOtherExercise.run({ history: h, routines: r });
    expect(run([saved('Dominadas')])).toEqual([]);
    expect(run([saved('Remo Mancuerna', { replacedFrom: { name: 'Dominadas' } })])).toEqual([]);
    const sinPlan = saved('Remo Mancuerna'); sinPlan.exercises[0].sets = sinPlan.exercises[0].sets.map(({ planned: _p, ...s }) => s);
    expect(run([sinPlan])).toEqual([]);
    expect(run([saved('Remo Mancuerna')], [])).toEqual([]);
    expect(run([{ ...saved('Remo Mancuerna'), routineId: null }])).toEqual([]);
  });
  it('no hay acción (solo aviso) y es de solo lectura', async () => {
    const { planAction } = await import('../src/utils/dataReview/actions.js');
    const [f] = planFromOtherExercise.run({ history: [saved('Remo Mancuerna')], routines: [tpl] });
    expect(planAction(f, {})).toBeNull();
  });
});

describe('al guardar la sesión no queda la copia del plan descartado', () => {
  it('buildCompletedSession (cierre): replacedFrom queda con el nombre, sin `plan`; el resto del ejercicio igual', async () => {
    const { buildCompletedSession } = await import('../src/utils/sessionCompletion.js');
    const swapped = swapExercise(dom(), 'Remo Mancuerna', REMO);
    swapped.sets = swapped.sets.map((s) => ({ ...s, weight: '50', reps: '10', completed: true }));
    expect(swapped.replacedFrom.plan).toBeTruthy();
    const saved = buildCompletedSession({ sessionName: 'DL', exercises: [swapped], session: { routineId: 'r1' }, blockIds: [], now: Date.parse('2026-12-04T15:00:00Z') });
    expect(saved.exercises[0].replacedFrom).toEqual({ name: 'Dominadas', equipment: 'bodyweight', tag: 'secondary' });
    expect(saved.exercises[0].name).toBe('Remo Mancuerna');
    expect(JSON.stringify(saved)).not.toContain('Controla la bajada'); // ni la nota del Coach del original ni su plan viajan al historial
  });
});
