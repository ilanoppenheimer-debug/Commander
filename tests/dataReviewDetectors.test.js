// "Revisar datos" PR 1: cada detector con datos SINTÉTICOS (positivos, negativos, bordes y lo que NO debe marcarse),
// el registro (ids/textos únicos, aislamiento de errores, orden, determinismo) y que nada se muta (entradas congeladas).
import { describe, it, expect } from 'vitest';
import { DETECTORS, runDetectors, buildReviewReport } from '../src/utils/dataReview/registry';
import { duplicateSessions, emptySessions, implausibleValues, historyIdProblems, impossibleDates, suspiciousDuration } from '../src/utils/dataReview/sessions';
import { duplicateRoutineNames, routineRuntimeFields, duplicateRoutineRows, orphanArchivedByBlock } from '../src/utils/dataReview/routines';
import { unusedDraftBlocks, orphanBlockIds } from '../src/utils/dataReview/blocks';
import { unknownExercises, unusedCustomExercises } from '../src/utils/dataReview/exercises';

const deepFreeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
let seq = 0;
const st = (weight, reps, extra = {}) => ({ type: 'normal', weight, reps, rpe: '', completed: true, ...extra });
const ex = (name, equipment, sets) => ({ id: `${name}-${equipment}`, name, equipment, sets });
const ses = (historyId, name, completedAt, exercises, extra = {}) => ({ _id: (seq += 1), historyId, name, completedAt, exercises, ...extra });
const legs = () => [ex('Sentadilla', 'barbell', [st(100, 5), st(100, 5)]), ex('Remo con Barra', 'barbell', [st(60, 8)])];
const snap = (over = {}) => ({ history: [], routines: [], blocks: [], customNames: [], metadata: {}, now: Date.parse('2026-12-03T12:00:00Z'), ...over });
const run = (det, over) => det.run(deepFreeze(snap(over)));

describe('1. sesiones posiblemente duplicadas', () => {
  it('copias con segundos de diferencia (dobles toques): UN hallazgo fuerte "Revisar" con todas las copias', () => {
    const f = run(duplicateSessions, { history: [
      ses('hist-a', 'LEGS', '2026-11-27T22:00:00Z', legs()), ses('hist-b', 'LEGS', '2026-11-27T22:00:05Z', legs()), ses('hist-c', 'LEGS', '2026-11-27T22:00:12Z', legs()),
    ] });
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ severity: 'revisar', detector: 'duplicate-sessions' });
    expect(f[0].what).toBe('LEGS · 27-11-2026: 3 copias idénticas con segundos de diferencia');
    expect(f[0].where.kind).toBe('session'); expect(f[0].where.refs).toHaveLength(3);
  });
  it('con minutos de diferencia (< 30 min) también es fuerte, y lo dice', () => {
    const f = run(duplicateSessions, { history: [ses('a', 'LEGS', '2026-11-27T22:00:00Z', legs()), ses('b', 'LEGS', '2026-11-27T22:12:00Z', legs())] });
    expect(f).toHaveLength(1); expect(f[0].severity).toBe('revisar'); expect(f[0].what).toContain('2 copias idénticas con 12 min de diferencia');
  });
  it('el mismo startTime es fuerte aunque pasen horas entre los cierres', () => {
    const f = run(duplicateSessions, { history: [
      ses('a', 'LEGS', '2026-11-27T14:00:00Z', legs(), { startTime: '2026-11-27T13:00:00Z' }), ses('b', 'LEGS', '2026-11-27T20:00:00Z', legs(), { startTime: '2026-11-27T13:00:00Z' }),
    ] });
    expect(f.map((x) => x.severity)).toEqual(['revisar']);
  });
  it('el mismo contenido el mismo día pero separado por horas es "Aviso" (débil), con su porqué', () => {
    const f = run(duplicateSessions, { history: [ses('a', 'LEGS', '2026-11-27T13:00:00Z', legs()), ses('b', 'LEGS', '2026-11-27T22:00:00Z', legs())] });
    expect(f).toHaveLength(1); expect(f[0]).toMatchObject({ severity: 'aviso', why: 'Mismo contenido el mismo día, con horas de diferencia.' });
    expect(f[0].what).toContain('igual en 2 horarios distintos');
  });
  it('un grupo cercano + otro horario: un fuerte (las copias) y un débil (los horarios)', () => {
    const f = run(duplicateSessions, { history: [
      ses('a', 'LEGS', '2026-11-27T13:00:00Z', legs()), ses('b', 'LEGS', '2026-11-27T13:00:07Z', legs()), ses('c', 'LEGS', '2026-11-27T22:00:00Z', legs()),
    ] });
    expect(f.map((x) => x.severity).sort()).toEqual(['aviso', 'revisar']);
  });
  it('NO marca: otro día, otros pesos, otro orden de ejercicios o sesiones vacías; el RPE y los ids no cuentan', () => {
    expect(run(duplicateSessions, { history: [ses('a', 'LEGS', '2026-11-27T22:00:00Z', legs()), ses('b', 'LEGS', '2026-11-28T22:00:00Z', legs())] })).toEqual([]);
    expect(run(duplicateSessions, { history: [ses('a', 'LEGS', '2026-11-27T22:00:00Z', legs()), ses('b', 'LEGS', '2026-11-27T22:01:00Z', [ex('Sentadilla', 'barbell', [st(105, 5), st(100, 5)]), ex('Remo con Barra', 'barbell', [st(60, 8)])])] })).toEqual([]);
    expect(run(duplicateSessions, { history: [ses('a', 'X', '2026-11-27T22:00:00Z', []), ses('b', 'X', '2026-11-27T22:00:03Z', [])] })).toEqual([]);
    const withRpe = legs().map((e) => ({ ...e, id: 'otro', sets: e.sets.map((s) => ({ ...s, rpe: '9' })) }));
    expect(run(duplicateSessions, { history: [ses('a', 'LEGS', '2026-11-27T22:00:00Z', legs()), ses('b', 'LEGS', '2026-11-27T22:00:03Z', withRpe)] })).toHaveLength(1);
  });
  it('"el mismo día" es el día LOCAL: 23:50 y 00:10 de días distintos no se agrupan', () => {
    expect(run(duplicateSessions, { history: [ses('a', 'LEGS', '2026-11-28T02:50:00Z', legs()), ses('b', 'LEGS', '2026-11-28T03:10:00Z', legs())] })).toEqual([]); // Santiago, UTC-3
  });
  it('el id del hallazgo es estable (mismas sesiones, mismo id) y distinto entre grupos', () => {
    const h = [ses('a', 'LEGS', '2026-11-27T22:00:00Z', legs()), ses('b', 'LEGS', '2026-11-27T22:00:05Z', legs())];
    const a = run(duplicateSessions, { history: h }); const b = run(duplicateSessions, { history: [...h].reverse() });
    expect(a[0].id).toBe(b[0].id);
    const other = run(duplicateSessions, { history: [ses('x', 'LEGS', '2026-11-20T22:00:00Z', legs()), ses('y', 'LEGS', '2026-11-20T22:00:05Z', legs())] });
    expect(other[0].id).not.toBe(a[0].id);
  });
});

describe('3. sesiones vacías', () => {
  it('sin ejercicios y sin series con datos; las series sin marcar CON datos (sesiones viejas) y las de solo segundos cuentan como datos', () => {
    const f = run(emptySessions, { history: [
      ses('a', 'A', '2026-11-27T22:00:00Z', []), ses('b', 'B', '2026-11-27T22:00:00Z', [ex('Sentadilla', 'barbell', [st(0, 0), st('', '')])]),
      ses('c', 'C', '2026-11-27T22:00:00Z', [ex('Sentadilla', 'barbell', [st(100, 5, { completed: false })])]),
      ses('d', 'D', '2026-11-27T22:00:00Z', [ex('Plancha', 'bodyweight', [{ type: 'normal', seconds: 40, completed: true }])]),
    ] });
    expect(f.map((x) => x.what)).toEqual(['A · 27-11-2026: sin ejercicios', 'B · 27-11-2026: sin series con datos']);
  });
});

describe('8. valores fuera de rango', () => {
  const only = (exs, extra = {}) => run(implausibleValues, { history: [ses('a', 'S', '2026-11-27T22:00:00Z', exs, extra.session)], metadata: extra.metadata || {} });
  it('reps > 50 en un ejercicio que no es de tiempo; no en uno de tiempo', () => {
    expect(only([ex('Remo con Barra', 'barbell', [st(40, 80)])])[0].evidence.valores).toEqual(['80 reps en Remo con Barra']);
    expect(only([ex('Plancha', 'bodyweight', [st(0, 80)])])).toEqual([]);
    expect(only([ex('Mi hold', null, [st(0, 100)])], { metadata: { 'Mi hold': { measurement: 'time' } } })).toEqual([]); // la ficha propia manda
    expect(only([ex('Remo con Barra', 'barbell', [st(40, 50)])])).toEqual([]); // 50 todavía es plausible
  });
  it('RPE fuera de 0–10 (vacío y 0 no cuentan); segundos > 1 h', () => {
    expect(only([ex('Sentadilla', 'barbell', [st(100, 5, { rpe: '11' })])])[0].evidence.valores).toEqual(['RPE 11 en Sentadilla']);
    expect(only([ex('Sentadilla', 'barbell', [st(100, 5, { rpe: '-1' })])])).toHaveLength(1);
    expect(only([ex('Sentadilla', 'barbell', [st(100, 5, { rpe: '' }), st(100, 5, { rpe: 0 }), st(100, 5, { rpe: '10' }), st(100, 5, { rpe: '7.5' })])])).toEqual([]);
    expect(only([ex('Plancha', 'bodyweight', [{ type: 'normal', seconds: 4000, completed: true }])][0] && [ex('Plancha', 'bodyweight', [{ type: 'normal', seconds: 4000, completed: true }])])[0].evidence.valores).toEqual(['4000 s en Plancha']);
  });
  it('peso 0 o menor en una serie hecha: SÍ en barra/mancuerna/máquina; NO en peso corporal (con o sin lastre), banda ni tiempo', () => {
    expect(only([ex('Sentadilla', 'barbell', [st(0, 5)])])[0].evidence.valores).toEqual(['peso 0 en Sentadilla']);
    expect(only([ex('Sentadilla', 'barbell', [st(-10, 5)])])).toHaveLength(1);
    expect(only([ex('Dominadas', 'bodyweight', [st(0, 8), st(10, 6), st(-20, 8)])])).toEqual([]);   // PC, lastre y asistidas
    expect(only([ex('Dominadas', null, [st(0, 8)])])).toEqual([]);                                  // sin implemento guardado: la tabla dice peso corporal
    expect(only([ex('Remo con banda', 'band', [st(0, 12)])])).toEqual([]);
    expect(only([ex('Plancha', 'bodyweight', [st(0, 0, { seconds: 40 })])])).toEqual([]);
    expect(only([ex('Bicicleta', 'machine', [st(0, 0, { seconds: 600 })])])).toEqual([]);            // tiempo en máquina
    expect(only([ex('Sentadilla', 'barbell', [st(0, 5, { completed: false })])])).toEqual([]);       // serie sin marcar
    expect(only([ex('Sentadilla', 'barbell', [st(0, 0)])])).toEqual([]);                             // sin trabajo (reps 0)
  });
  it('un hallazgo por sesión que NOMBRA los ejercicios; varias series del mismo tipo y ejercicio se juntan', () => {
    const f = only([ex('Remo con Barra', 'barbell', [st(40, 80), st(40, 90), st(0, 5)])]);
    expect(f).toHaveLength(1);
    expect(f[0].what).toBe('S · 27-11-2026: reps altas en Remo con Barra (2 series); peso 0 en Remo con Barra');
    expect(f[0].evidence.valores).toHaveLength(3); expect(f[0].evidence.ejercicios).toEqual(['Remo con Barra']);
    expect(only([ex('Remo con Barra', 'barbell', [st(40, 80)]), ex('Sentadilla', 'barbell', [st(100, 5, { rpe: '11' })])])[0].what)
      .toBe('S · 27-11-2026: 80 reps en Remo con Barra; RPE 11 en Sentadilla');
  });
  it('hasta 4 ejercicios nombrados; si son más, "y N más"', () => {
    const six = ['Remo con Barra', 'Sentadilla', 'Press Banca', 'Peso Muerto', 'Hammer Curl', 'Remo Landmine'].map((n) => ex(n, 'barbell', [st(40, 80)]));
    const f4 = only(six.slice(0, 4)); const f6 = only(six);
    expect(f4[0].what).toBe('S · 27-11-2026: 80 reps en Remo con Barra; 80 reps en Sentadilla; 80 reps en Press Banca; 80 reps en Peso Muerto');
    expect(f6[0].what).toBe('S · 27-11-2026: 80 reps en Remo con Barra; 80 reps en Sentadilla; 80 reps en Press Banca; 80 reps en Peso Muerto y 2 más');
    expect(f6[0].evidence.ejercicios).toHaveLength(6);
  });
});

describe('9. historyId repetido o ausente', () => {
  it('dos filas con el mismo historyId y una sin id; las ids únicas no se marcan', () => {
    const f = run(historyIdProblems, { history: [ses('h1', 'A', '2026-11-27T22:00:00Z', legs()), ses('h1', 'A', '2026-11-27T22:00:00Z', legs()), ses(undefined, 'B', '2026-11-28T22:00:00Z', legs()), ses('h2', 'C', '2026-11-29T22:00:00Z', legs())] });
    expect(f.map((x) => x.what)).toEqual(['B · 28-11-2026: sin id de sesión', '«h1» está en 2 sesiones']);
    expect(f[1].where.refs).toHaveLength(2);
  });
});

describe('10. fechas imposibles', () => {
  it('sin fecha, en el futuro, anterior a 2020, empezó después de terminar; las normales no', () => {
    const f = run(impossibleDates, { history: [
      ses('a', 'A', 'no-es-fecha', legs()), ses('b', 'B', '2027-03-01T10:00:00Z', legs()), ses('c', 'C', '2019-05-01T10:00:00Z', legs()),
      ses('d', 'D', '2026-11-27T10:00:00Z', legs(), { startTime: '2026-11-27T12:00:00Z' }), ses('e', 'E', '2026-11-27T10:00:00Z', legs(), { startTime: '2026-11-27T09:00:00Z' }),
      ses('f', 'F', '2026-12-03T12:02:00Z', legs()), // 2 min "en el futuro": dentro de la tolerancia
    ] });
    expect(f.map((x) => x.what)).toEqual(['A: sin fecha de cierre válida', 'B: cerrada en el futuro (01-03-2027)', 'C: fecha anterior a 2020', 'D: empezó después de terminar']);
  });
});

describe('11. duración sospechosa', () => {
  const d = (sec, sets = 5) => ses('a', 'S', '2026-11-27T22:00:00Z', [ex('Sentadilla', 'barbell', Array.from({ length: sets }, () => st(100, 5)))], { durationSec: sec });
  it('menos de 5 min con 3 o más series, y más de 4 h', () => {
    expect(run(suspiciousDuration, { history: [d(60)] })[0].what).toBe('S · 27-11-2026: 1 min con 5 series');
    expect(run(suspiciousDuration, { history: [d(5 * 3600 + 12 * 60)] })[0].what).toBe('S · 27-11-2026: 5 h 12 min');
  });
  it('NO marca: corta con pocas series, 5 min justos, 90 min, sin duración, exactamente 4 h', () => {
    for (const x of [d(60, 2), d(300), d(90 * 60), d(0), d(4 * 3600), ses('a', 'S', '2026-11-27T22:00:00Z', legs())]) expect(run(suspiciousDuration, { history: [x] })).toEqual([]);
  });
});

describe('2/12/6/13. plantillas', () => {
  const rt = (id, name, over = {}) => ({ _id: (seq += 1), routineId: id, name, archived: false, exercises: [ex('Sentadilla', 'barbell', [st(0, 5, { completed: false, rpe: '' })])], ...over });
  it('2: nombre repetido entre las ACTIVAS (sin mayúsculas ni tildes); archivadas y filas del mismo id no cuentan', () => {
    const f = run(duplicateRoutineNames, { routines: [rt('r1', 'PULL'), rt('r2', ' pull '), rt('r3', 'Pierna'), rt('r4', 'Pierna', { archived: true }), rt('r5', 'Torso'), rt('r5', 'Torso')] });
    expect(f.map((x) => x.what)).toEqual(['«PULL» está 2 veces entre las activas']);
  });
  it('12: filas con el mismo routineId (cuenta todas, también las archivadas); sin routineId se ignora', () => {
    const f = run(duplicateRoutineRows, { routines: [rt('r5', 'Torso'), rt('r5', 'Torso', { archived: true }), rt('r6', 'Pull'), rt(undefined, 'Sin id'), rt(undefined, 'Sin id')] });
    expect(f.map((x) => x.what)).toEqual(['«Torso»: 2 filas con el mismo id']);
  });
  it('6: finishedAt, exerciseNotes, completed en true, seconds, companionValue y RPE registrado; el RPE de una importada no', () => {
    const dirty = (extraEx, extraSet) => rt('r1', 'PULL', { exercises: [{ ...ex('Dominadas', 'bodyweight', [{ type: 'normal', weight: 0, reps: 8, completed: false, rpe: '', ...extraSet }]), ...extraEx }] });
    expect(run(routineRuntimeFields, { routines: [dirty({ finishedAt: '2026-11-27T22:00:00Z' }, {})] })[0].evidence.campos).toEqual(['finishedAt']);
    expect(run(routineRuntimeFields, { routines: [dirty({ exerciseNotes: 'hoy dolía' }, {})] })[0].evidence.campos).toEqual(['exerciseNotes']);
    expect(run(routineRuntimeFields, { routines: [dirty({}, { completed: true })] })[0].evidence.campos).toEqual(['completed']);
    expect(run(routineRuntimeFields, { routines: [dirty({}, { seconds: 40 })] })[0].evidence.campos).toEqual(['seconds']);
    expect(run(routineRuntimeFields, { routines: [dirty({}, { companionValue: '2' })] })[0].evidence.campos).toEqual(['companionValue']);
    expect(run(routineRuntimeFields, { routines: [dirty({}, { rpe: '8' })] })[0].evidence.campos).toEqual(['rpe']);
    expect(run(routineRuntimeFields, { routines: [{ ...dirty({}, { rpe: '8' }), isImported: true }] })).toEqual([]); // el RPE del Coach no es dato de sesión
    expect(run(routineRuntimeFields, { routines: [dirty({}, { rpe: 0 }), dirty({}, {}), rt('r9', 'Limpia')] })).toEqual([]);
    const f = run(routineRuntimeFields, { routines: [dirty({ finishedAt: 'x' }, { completed: true, rpe: '7' })] });
    expect(f[0].what).toBe('«PULL»: trae datos de una sesión (finishedAt, completed, rpe)'); expect(f[0].evidence.cantidad).toBe(2); // el ejercicio y la serie
  });
  it('6: SOLO plantillas activas: una archivada con datos de sesión no se marca (al desarchivarla, stripRuntimeFields la limpia)', () => {
    const dirty = { finishedAt: '2026-11-27T22:00:00Z' };
    const row = (id, over) => rt(id, id, { exercises: [{ ...ex('Dominadas', 'bodyweight', [{ type: 'normal', weight: 0, reps: 8, completed: true }]), ...dirty }], ...over });
    const f = run(routineRuntimeFields, { routines: [row('Activa', {}), row('Archivada', { archived: true })] });
    expect(f.map((x) => x.what)).toEqual(['«Activa»: trae datos de una sesión (finishedAt, completed)']);
  });
  it('13: archivada por un bloque que ya no existe; con el bloque presente no', () => {
    const rs = [rt('r1', 'A', { archived: true, archivedByBlockId: 'blk-viejo' }), rt('r2', 'B', { archived: true, archivedByBlockId: 'blk-1' })];
    expect(run(orphanArchivedByBlock, { routines: rs, blocks: [{ id: 'blk-1' }] }).map((x) => x.what)).toEqual(['«A» se archivó por un bloque que ya no existe']);
  });
});

describe('4/7. bloques', () => {
  const blk = (id, name, status, extra = {}) => ({ id, name, status, appliesTo: ['main_lift'], ...extra });
  it('4: borrador sin sesiones; con sesiones, activo o completado no; dice si parece una copia', () => {
    const f = run(unusedDraftBlocks, { blocks: [blk('b1', 'Bloque 2A', 'active'), blk('b2', 'Bloque 2A (repetido)', 'draft'), blk('b3', 'Otro', 'draft'), blk('b4', 'Usado', 'draft'), blk('b5', 'Cerrado', 'completed')], history: [ses('a', 'S', '2026-11-27T22:00:00Z', legs(), { blockIds: ['b4', 'b1'] })] });
    expect(f.map((x) => x.what)).toEqual(['«Bloque 2A (repetido)»: borrador sin sesiones, parece una copia de «Bloque 2A»', '«Otro»: borrador sin sesiones']);
  });
  it('7: bloque inexistente, agrupado por id (una línea por bloque con N sesiones); blockIds mal formado; los que existen no', () => {
    const f = run(orphanBlockIds, { blocks: [blk('b1', 'Real', 'active')], history: [
      ses('a', 'A', '2026-11-27T22:00:00Z', legs(), { blockIds: ['b1', 'blk-viejo'] }), ses('b', 'B', '2026-11-28T22:00:00Z', legs(), { blockIds: ['blk-viejo'] }),
      ses('c', 'C', '2026-11-29T22:00:00Z', legs(), { blockIds: 'blk-x' }), ses('d', 'D', '2026-11-30T22:00:00Z', legs()), ses('e', 'E', '2026-11-30T22:00:00Z', legs(), { blockIds: [] }),
    ] });
    expect(f.map((x) => x.what)).toEqual(['El bloque blk-viejo ya no existe y figura en 2 sesiones', 'C · 29-11-2026: bloques mal formados']);
    expect(f[0].where.refs).toHaveLength(2);
  });
  it('7: un bloque repetido dentro del mismo blockIds cuenta UNA sesión, no dos', () => {
    const f = run(orphanBlockIds, { history: [ses('a', 'A', '2026-11-27T22:00:00Z', legs(), { blockIds: ['blk-viejo', 'blk-viejo'] })] });
    expect(f[0].what).toBe('El bloque blk-viejo ya no existe y figura en 1 sesión'); expect(f[0].where.refs).toHaveLength(1);
  });
});

describe('5/14. ejercicios', () => {
  const hist = (...names) => [ses('a', 'S', '2026-11-27T22:00:00Z', names.map((n) => ex(n, 'barbell', [st(50, 5)])))];
  it('5: fuera de la tabla, de los propios y de las fichas → "Revisar" con el nombre más parecido; en el catálogo (sin mayúsculas ni tildes) no', () => {
    const f = run(unknownExercises, { history: hist('Sentadila', 'Press Banca', 'PRESS BANCA', 'Mi ejercicio raro', 'Mi propio', 'Con ficha'), customNames: ['Mi propio'], metadata: { 'Con ficha': { family: 'X' } } });
    expect(f.map((x) => x.what)).toEqual(['«Sentadila»: 1 sesión. ¿Será «Sentadilla»?', '«Mi ejercicio raro»: 1 sesión']);
    expect(f.every((x) => x.severity === 'revisar')).toBe(true);
  });
  it('5: un nombre que la migración de taxonomía va a renombrar sale como "Aviso" pendiente, no como desconocido', () => {
    const f = run(unknownExercises, { history: hist('Press banca agarre cerado') });
    expect(f).toHaveLength(1); expect(f[0]).toMatchObject({ severity: 'aviso' }); expect(f[0].what).toContain('pendiente de la migración de taxonomía');
  });
  it('5: cuenta también las plantillas, y varias grafías del mismo nombre son un solo hallazgo', () => {
    const f = run(unknownExercises, { history: hist('Mi raro', 'mi raro'), routines: [{ _id: 1, routineId: 'r', name: 'P', exercises: [ex('MI RARO', 'barbell', [])] }] });
    expect(f).toHaveLength(1); expect(f[0].what).toBe('«Mi raro»: 2 sesiones y 1 plantilla');
  });
  it('14: ejercicio propio que no está en ninguna sesión ni plantilla; usado en una plantilla no', () => {
    const f = run(unusedCustomExercises, { customNames: ['Nunca', 'Usado'], routines: [{ _id: 1, routineId: 'r', name: 'P', exercises: [ex('Usado', 'barbell', [])] }] });
    expect(f.map((x) => x.what)).toEqual(['«Nunca» no aparece en tus sesiones ni plantillas']); expect(f[0].severity).toBe('aviso');
  });
});

describe('registro y ejecución', () => {
  const dirty = () => snap({
    history: [ses('a', 'LEGS', '2026-11-27T22:00:00Z', legs()), ses('b', 'LEGS', '2026-11-27T22:00:05Z', legs()), ses('c', 'Vacía', '2026-11-28T22:00:00Z', []), ses('d', 'Rara', '2026-11-29T22:00:00Z', [ex('Remo con Barra', 'barbell', [st(40, 80)])])],
    routines: [{ _id: 1, routineId: 'r1', name: 'PULL', archived: false, exercises: [] }, { _id: 2, routineId: 'r2', name: 'pull', archived: false, exercises: [] }],
    blocks: [{ id: 'b1', name: 'Borrador', status: 'draft' }], customNames: ['Sin uso'],
  });
  it('18 detectores, con id, título y texto sin repetirse y sin voseo', () => {
    expect(DETECTORS).toHaveLength(18);
    expect(new Set(DETECTORS.map((d) => d.id)).size).toBe(18); expect(new Set(DETECTORS.map((d) => d.title)).size).toBe(18);
    const texts = DETECTORS.flatMap((d) => [d.title, d.hint].filter(Boolean));
    for (const t of texts) expect(t).not.toMatch(/\b(revisá|mirá|tenés|podés|hacé|elegí|tocá|fijate|mandá)\b/i);
  });
  it('con una foto vacía, rota o con basura no lanza y no encuentra nada', () => {
    expect(runDetectors({}).total).toBe(0);
    expect(runDetectors({ history: [null, undefined, 'x', 3, {}], routines: [null, {}, 'y'], blocks: [null, {}], customNames: [null, ''], metadata: null }).errores).toBe(0);
    expect(runDetectors({ history: [{ exercises: 'no es lista' }, { exercises: [null, { sets: 'no' }, { name: 'X', sets: [null, 3] }] }], routines: [{ exercises: [{ sets: null }] }] }).errores).toBe(0);
  });
  it('no muta lo que recibe (las entradas van congeladas) y es determinista, con los mismos ids', () => {
    const s = deepFreeze(dirty());
    const a = runDetectors(s); const b = runDetectors(s);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.errores).toBe(0); expect(a.total).toBeGreaterThan(4);
    const ids = a.groups.flatMap((g) => g.findings.map((f) => f.id));
    expect(new Set(ids).size).toBe(ids.length); // ids únicos
  });
  it('agrupa por detector con conteo, "Revisar" antes que solo-"Aviso"', () => {
    const r = runDetectors(dirty());
    expect(r.groups.map((g) => g.id)).toEqual(expect.arrayContaining(['duplicate-sessions', 'duplicate-routine-names', 'empty-sessions', 'unused-draft-blocks', 'implausible-values', 'unused-custom-exercises']));
    const firstAviso = r.groups.findIndex((g) => g.findings.every((f) => f.severity === 'aviso'));
    const lastRevisar = r.groups.map((g) => g.findings.some((f) => f.severity === 'revisar')).lastIndexOf(true);
    expect(lastRevisar).toBeLessThan(firstAviso);
    expect(r.total).toBe(r.revisar + r.aviso);
  });
  it('un detector que falla no tumba a los demás: su grupo trae el error', () => {
    const boom = { id: 'boom', title: 'Roto', hint: null, run() { throw new Error('se rompió'); } };
    const r = runDetectors(dirty(), [boom, ...DETECTORS]);
    expect(r.errores).toBe(1); expect(r.groups.find((g) => g.id === 'boom')).toMatchObject({ error: 'se rompió', findings: [] });
    expect(r.groups.at(-1).id).toBe('boom'); // los grupos con error al final
    expect(r.total).toBeGreaterThan(4);
  });
  it('cada hallazgo es de una línea y trae qué es, dónde verlo y un porqué solo si hace falta', () => {
    const r = runDetectors(dirty());
    for (const f of r.groups.flatMap((g) => g.findings)) {
      expect(f.what).not.toMatch(/\n/); expect(f.what.length).toBeLessThan(240);
      expect(f.where.label).toBeTruthy(); expect(['session', 'routine', 'block', 'exercise']).toContain(f.where.kind);
      expect(['revisar', 'aviso']).toContain(f.severity);
    }
    const withWhy = r.groups.flatMap((g) => g.findings).filter((f) => f.why);
    expect(withWhy.length).toBeLessThan(r.total); // el porqué es la excepción
  });
  it('el reporte de texto: una línea por hallazgo, con grupo, nivel y dónde; y el caso vacío', () => {
    const text = buildReviewReport(runDetectors(dirty()), { when: '03-12-2026' });
    expect(text.split('\n')[0]).toBe('=== REVISAR DATOS · 03-12-2026 ===');
    expect(text).toContain('## Sesiones posiblemente duplicadas (1)');
    expect(text).toMatch(/- \[Revisar\] LEGS · 27-11-2026: 2 copias idénticas con segundos de diferencia → Historial · LEGS · 27-11-2026/);
    expect(buildReviewReport(runDetectors({}))).toBe('=== REVISAR DATOS ===\nNo encontré nada que revisar.');
  });
});
