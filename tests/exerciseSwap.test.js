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
  it('con el reemplazo: "Sustituye a: Dominadas", sin línea "Plan:" y sin sufijo por serie', () => {
    const swapped = dropSwapPlan(done(swapExercise(dom(), 'Remo Mancuerna', REMO)));
    const t = generateSessionReport(session(swapped));
    expect(t).toContain('## Remo Mancuerna');
    expect(t).toContain('  Sustituye a: Dominadas');
    expect(t).not.toMatch(/· plan/);
    expect(t).not.toMatch(/^  Plan/m);
    expect(t.indexOf('Sustituye a')).toBeGreaterThan(t.indexOf('## Remo Mancuerna'));
  });
  it('sin reemplazo no aparece "Sustituye a" y el plan del Coach sale como línea del ejercicio (no por serie)', () => {
    const ex = done(dom()); ex.sets[0].reps = '8';
    const out = generateSessionReport(session(ex));
    expect(out).not.toContain('Sustituye a');
    expect(out).toMatch(/^  Plan: Normal PC\+12\.5×5 @7 \(2 series\)$/m);
    expect(out).not.toMatch(/· plan/);
  });
  it('con coachPlan: el reemplazo no lo trae, "Sustituye a" sí, y al volver al original el plan vuelve', () => {
    const CP = [{ type: 'normal', weight: 'PC+12.5', reps: '5', rpeText: '7' }, { type: 'normal', weight: 'PC+12.5', reps: '5', rpeText: '7' }];
    const orig = { ...dom(), coachPlan: CP };
    const swapped = swapExercise(orig, 'Remo Mancuerna', REMO);
    expect(swapped.coachPlan).toBeUndefined();
    const t = generateSessionReport(session(dropSwapPlan(done(swapped))));
    expect(t).not.toMatch(/^  Plan/m); expect(t).toContain('Sustituye a: Dominadas');
    const back = swapExercise(swapped, 'Dominadas', {});
    expect(back.coachPlan).toEqual(CP);
    expect(generateSessionReport(session(done(back)))).toMatch(/^  Plan: Normal PC\+12\.5×5 @7 \(2 series\)$/m);
  });
});

describe('Actualizar plantilla tras un cambio de ejercicio: el reemplazo ocupa el lugar del original', () => {
  const other = (id, name) => ({ id, name, equipment: 'barbell', tag: 'main_lift', restSeconds: 150, notes: 'Nota del Coach', sets: [{ id: `${id}-1`, type: 'top', weight: 100, reps: 5, rpe: '8', completed: false, notes: '' }] });
  const routine = () => ({ id: 'r1', routineId: 'r1', name: 'DL', exercises: [other('a', 'Peso Muerto'), { ...dom(), restSeconds: 120, supersetId: 'ss-1' }, other('c', 'Curl')] });
  const swappedDone = () => {
    const sw = swapExercise({ ...dom(), restSeconds: 120, supersetId: 'ss-1' }, 'Remo Mancuerna', REMO);
    sw.sets = sw.sets.map((s, i) => ({ ...s, weight: '50', reps: String(10 - i), rpe: '7', completed: true }));
    return dropSwapPlan(sw);
  };
  const session = (...exs) => ({ exercises: exs });

  it('en la MISMA posición y sin dejar al original: nombre, implemento y tag del nuevo, sus pesos/reps; id, restSeconds y supersetId de la ranura', () => {
    const { exercises } = planRoutineUpdate(routine(), session(swappedDone()));
    expect(exercises.map((e) => e.name)).toEqual(['Peso Muerto', 'Remo Mancuerna', 'Curl']);   // misma posición, 3 ejercicios (no 4)
    expect(exercises.some((e) => e.name === 'Dominadas')).toBe(false);
    const r = exercises[1];
    expect(r).toMatchObject({ id: 'ex-dom', name: 'Remo Mancuerna', equipment: 'dumbbell', tag: 'secondary', restSeconds: 120, supersetId: 'ss-1', notes: '', decisionAdaptativa: null });
    expect(r.sets.map((s) => [s.weight, s.reps])).toEqual([[50, 10], [50, 9]]);
    for (const s of r.sets) { expect(s.planned).toBeUndefined(); expect(s.plannedRpe).toBeUndefined(); expect(s.targetSeconds).toBeUndefined(); expect(s.rpe).toBe(''); expect(s.completed).toBe(false); }
    expect(r.backoffPct).toBeUndefined(); expect(r.replacedFrom).toBeUndefined();
    expect(new Set(exercises.map((e) => e.id)).size).toBe(3);                                // sin ids repetidos
    expect(exercises[0]).toEqual(routine().exercises[0]); expect(exercises[2]).toEqual(routine().exercises[2]); // el resto, intacto
  });
  it('el diff dice "Dominadas → Remo Mancuerna (reemplaza)" (un solo cambio, sin "agregar ejercicio")', () => {
    const { changes } = planRoutineUpdate(routine(), session(swappedDone()));
    expect(changes).toEqual([expect.objectContaining({ type: 'replace_exercise', from: 'Dominadas', to: 'Remo Mancuerna' })]);
  });
  it('conserva el descanso por serie de la ranura cuando el original lo tenía', () => {
    const r = routine(); r.exercises[1].sets = r.exercises[1].sets.map((s) => ({ ...s, restSeconds: 90 }));
    const { exercises } = planRoutineUpdate(r, session(swappedDone()));
    expect(exercises[1].sets.every((s) => s.restSeconds === 90)).toBe(true);
  });
  it('sin series completadas en el reemplazo, la plantilla no cambia (no hay nada que guardar)', () => {
    const sw = swapExercise({ ...dom() }, 'Remo Mancuerna', REMO);
    const { changes, exercises } = planRoutineUpdate(routine(), session(sw));
    expect(changes).toEqual([]); expect(exercises).toEqual(routine().exercises);
  });
  it('si la plantilla ya no tiene la ranura (otro id), el reemplazo entra como ejercicio nuevo al final', () => {
    const r = routine(); r.exercises[1] = { ...r.exercises[1], id: 'otro-id' };
    const { changes, exercises } = planRoutineUpdate(r, session(swappedDone()));
    expect(changes.map((c) => c.type)).toEqual(['add_exercise']);
    expect(exercises.map((e) => e.name)).toEqual(['Peso Muerto', 'Dominadas', 'Curl', 'Remo Mancuerna']);
  });
  it('si ya se había reemplazado (la plantilla tiene Remo en esa ranura), actualizar de nuevo es un update normal de peso y reps', () => {
    const first = planRoutineUpdate(routine(), session(swappedDone())).exercises;
    const sw2 = swappedDone(); sw2.sets = sw2.sets.map((s) => ({ ...s, weight: '55' }));
    const { changes, exercises } = planRoutineUpdate({ ...routine(), exercises: first }, session(sw2));
    expect(changes.every((c) => c.type === 'update_set')).toBe(true);
    expect(exercises.map((e) => e.name)).toEqual(['Peso Muerto', 'Remo Mancuerna', 'Curl']);
    expect(exercises[1].sets.map((s) => s.weight)).toEqual([55, 55]);
  });
  it('si se volvió al original, es un update normal de peso y reps', () => {
    const back = swapExercise(swapExercise({ ...dom(), restSeconds: 120, supersetId: 'ss-1' }, 'Remo Mancuerna', REMO), 'Dominadas', {});
    back.sets = back.sets.map((s) => ({ ...s, weight: '15', reps: '6', completed: true }));
    const { changes } = planRoutineUpdate(routine(), session(back));
    expect(changes.length).toBe(2); expect(changes.every((c) => c.type === 'update_set')).toBe(true);
  });
  it('un ejercicio con otro nombre y el mismo id pero SIN reemplazo sigue siendo un update por id (comportamiento anterior)', () => {
    const ex = { ...dom(), name: 'Dominadas Pronas', sets: dom().sets.map((s) => ({ ...s, weight: '20', reps: '5', completed: true })) };
    expect(planRoutineUpdate(routine(), session(ex)).changes.map((c) => c.type)).toEqual(['update_set', 'update_set']);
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

describe('store: base de inicio por ejercicio y implemento de la ficha', () => {
  const sets = (w) => [0, 1, 2].map((i) => ({ id: `imp-set-1796699977341-${i}`, type: 'normal', weight: w, reps: '5', rpe: '7', completed: false, notes: '', planned: { weight: `PC+${w}`, reps: '5', rpeText: '7' } }));
  const routineDL = () => ({ id: 'r-dl', name: 'DL', isImported: true, exercises: [
    { id: 'imp-ex-1', name: 'Dominadas', equipment: 'bodyweight', tag: null, restSeconds: 120, sets: sets('12.5') },
    { id: 'imp-ex-2', name: 'Peso Muerto', equipment: 'barbell', tag: null, restSeconds: 180, sets: [{ ...sets('140')[0], type: 'top', weight: '140', planned: { weight: '140', reps: '5', rpeText: '8' }, rpe: '8' }] },
  ] });
  const fresh = async () => { const m = await import('../src/stores/sessionStore.js'); m.cancelPendingSessionPersist(); m.useSessionStore.setState({ session: null }); return m.useSessionStore; };

  it('los ids de serie del import se repiten entre ejercicios: la base se guarda por ejercicio y no se pisan', async () => {
    const store = await fresh(); store.getState().startSession(routineDL());
    const b = store.getState().session.baselines;
    expect(Object.keys(b).sort()).toEqual(['imp-ex-1', 'imp-ex-2']);
    expect(b['imp-ex-1']['imp-set-1796699977341-0']).toEqual({ weight: '12.5', reps: '5', rpe: '7' });
    expect(b['imp-ex-2']['imp-set-1796699977341-0']).toEqual({ weight: '140', reps: '5', rpe: '8' });
  });
  it('cambiar Dominadas (con Peso Muerto después y ids de serie repetidos) vacía los valores del plan en TODAS las series', async () => {
    const store = await fresh(); store.getState().startSession(routineDL());
    store.getState().swapExercise('imp-ex-1', 'Remo Mancuerna', 'dumbbell');
    const [remo, pm] = store.getState().session.exercises;
    for (const s of remo.sets) expect([s.weight, s.reps, s.rpe]).toEqual(['', '', '']);
    expect([pm.sets[0].weight, pm.sets[0].reps, pm.sets[0].rpe]).toEqual(['140', '5', '8']);   // el otro ejercicio, intacto
  });
  it('una sesión iniciada antes (base plana por id de serie) no rompe: se usa lo que el plan deriva', async () => {
    const store = await fresh(); store.getState().startSession(routineDL());
    store.setState({ session: { ...store.getState().session, baselines: { 'imp-set-1796699977341-0': { weight: '999', reps: '9', rpe: '9' } } } });
    store.getState().swapExercise('imp-ex-1', 'Remo Mancuerna', 'dumbbell');
    for (const s of store.getState().session.exercises[0].sets) expect([s.weight, s.reps, s.rpe]).toEqual(['', '', '']);
  });
  it('implemento: si el selector manda uno que la variante NO ofrece (el "último usado" mal guardado: peso corporal), se usa el de la ficha', async () => {
    const store = await fresh(); store.getState().startSession(routineDL());
    store.getState().swapExercise('imp-ex-1', 'Remo Mancuerna', 'bodyweight');
    expect(store.getState().session.exercises[0].equipment).toBe('dumbbell');
  });
  it('implemento: uno que la variante sí ofrece se respeta; sin implemento elegido sale de la ficha; ejercicio fuera de la tabla conserva lo elegido', async () => {
    let store = await fresh(); store.getState().startSession(routineDL());
    store.getState().swapExercise('imp-ex-1', 'Press Banca', 'smith');
    expect(store.getState().session.exercises[0].equipment).toBe('smith');
    store = await fresh(); store.getState().startSession(routineDL());
    store.getState().swapExercise('imp-ex-1', 'Remo Mancuerna');
    expect(store.getState().session.exercises[0].equipment).toBe('dumbbell');
    store = await fresh(); store.getState().startSession(routineDL());
    store.getState().swapExercise('imp-ex-1', 'Ejercicio Inventado Propio', 'cable');
    expect(store.getState().session.exercises[0].equipment).toBe('cable');
  });
});
