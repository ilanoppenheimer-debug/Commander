// @vitest-environment jsdom
// Contrato v1.8.10: el implemento en los textos para el Coach (§5) y el implemento pegado al nombre al importar (§3).
// Datos inventados. Las expectativas salen del texto del Contrato.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { db } from '../src/db/database.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { generateBlockReport } from '../src/utils/blockReport.js';
import { buildExerciseShareText } from '../src/utils/exerciseHistoryLines.js';
import { generateCoachContext } from '../src/utils/routineImport/contextGenerator.js';
import { parseRoutineMarkdown } from '../src/utils/routineImport/parser.js';
import { readRoutine } from '../src/utils/routineImport/flow.js';
import { ex, st, exBlock, routineMd } from './fixtures/builders.js';

const NOW = '2026-06-15T15:00:00Z';
const hace = (d) => new Date(Date.parse(NOW) - d * 86400000).toISOString();
const sess = (d, exercises, extra = {}) => ({ historyId: `h${d}`, name: 'TORSO', completedAt: hace(d), exercises, ...extra });
const una = (name, equipment, w = 20, extra = {}) => ex(name, equipment, { sets: [st(w, 10, 8)], ...extra });
const hold = { type: 'normal', seconds: 40, completed: true };

beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW)); localStorage.clear(); await db.history.clear(); await db.customExercises.clear(); });
afterEach(() => vi.useRealTimers());

// El apartado de cada ejercicio de un reporte: título y todo hasta la línea en blanco.
const apartados = (texto) => texto.split('\n\n').filter((b) => b.startsWith('## ') && !/^## (Resumen|Sesiones|Molestias|Bitácora)/.test(b)).map((b) => b.split('\n'));
const SESION = () => sess(1, [
  una('Press Inclinado', 'dumbbell', 30, { tag: 'main_lift' }),
  una('Elevaciones Laterales', 'cable', 10, { supersetId: 'a' }),
  una('Curl Inventado', null, 15, { supersetId: 'a' }),
  ex('Plancha', 'bodyweight', { sets: [hold] }),
  una('Remo Inventado', 'machine', 40, { replacedFrom: { name: 'Jalón Inventado', equipment: 'cable' } }),
  una('Elevaciones Laterales', 'dumbbell', 8),
]);

describe('reporte de sesión (§5)', () => {
  it('nombre a secas y línea «Implemento:» bajo cada título; «sin definir» si no se sabe; por tiempo, ninguna', () => {
    const a = apartados(generateSessionReport(SESION(), { allSessions: [SESION()] }));
    expect(a.map((l) => [l[0].replace(/ \[.*$/, ''), l[1].startsWith('  Implemento:') ? l[1].trim() : null])).toEqual([
      ['## Press Inclinado', 'Implemento: mancuerna'],
      ['## Elevaciones Laterales', 'Implemento: polea'],
      ['## Curl Inventado', 'Implemento: sin definir'],
      ['## Plancha', null],
      ['## Remo Inventado', 'Implemento: máquina'],
      ['## Elevaciones Laterales', 'Implemento: mancuerna'],
    ]);
  });
  it('«Sustituye a:» agrega el implemento del original si se sabe', () => {
    const r = (from) => generateSessionReport(sess(1, [una('Remo Inventado', 'machine', 40, { replacedFrom: from })]));
    expect(r({ name: 'Jalón Inventado', equipment: 'cable' })).toContain('  Sustituye a: Jalón Inventado [polea]\n');
    expect(r({ name: 'Jalón Inventado' })).toContain('  Sustituye a: Jalón Inventado\n');
    expect(r({ name: 'Plancha', equipment: 'bodyweight' })).not.toContain('Plancha [');
  });
  it('un 1RM que mezcla implementos porque no se sabe con cuál se hizo, lo dice', () => {
    const vieja = sess(5, [una('Curl Inventado', 'barbell', 20)]);
    const hoy = sess(1, [una('Curl Inventado', null, 15)]);
    const orm = (s) => generateSessionReport(s, { allSessions: [vieja, hoy] }).split('\n').find((l) => l.startsWith('  1RM'));
    expect(orm(vieja)).not.toContain('todos los implementos');
    // Sin implemento no hay 1RM que mostrar (solo barra, mancuerna, smith y landmine).
    expect(orm(hoy)).toBeUndefined();
  });
});

describe('CONTEXTO (§5)', () => {
  const seccion = (t, titulo) => t.split('\n\n').find((b) => b.startsWith(titulo))?.split('\n') ?? [];
  it('cada dato lleva [implemento] antes de los números; los de tiempo no; nunca «· implemento»', async () => {
    await db.history.add(SESION());
    const t = await generateCoachContext();
    expect(seccion(t, '## Última sesión').slice(2)).toEqual([
      '  - Press Inclinado: [mancuerna] 30 kg × 10 @ RPE 8',
      '  - Elevaciones Laterales: [polea] 10 kg × 10 @ RPE 8',
      '  - Curl Inventado: [sin definir] 15 kg × 10 @ RPE 8',
      '  - Plancha: 40 s',
      '  - Remo Inventado: [máquina] 40 kg × 10 @ RPE 8',
      '  - Elevaciones Laterales: [mancuerna] 8 kg × 10 @ RPE 8',
    ]);
    expect(seccion(t, '## Top sets')[1]).toBe('  - Press Inclinado: [mancuerna] 30 kg × 10 @ RPE 8 (14-jun)');
    const ultimos = seccion(t, '## Últimos registros').join('\n');
    expect(ultimos).toContain('  - Curl Inventado — [sin definir] 15×10@8 (14-jun, TORSO)');
    expect(ultimos).toContain('  - Elevaciones Laterales — [polea] 10×10@8');
    expect(ultimos).toContain('  - Elevaciones Laterales — [mancuerna] 8×10@8');
    expect(ultimos).toContain('  - Plancha — 40 s');
    const series = seccion(t, '## Series por ejercicio').join('\n');
    expect(series).toContain('  - Curl Inventado: [sin definir] 7 días 1');
    expect(series).toContain('  - Plancha: 7 días 1');
    expect(t).not.toMatch(/ · (barra|mancuerna|polea|máquina|peso corporal)/);
  });
  it('las apariciones viejas sin implemento se suman al único que tenga ese nombre; con dos, quedan «sin definir»', async () => {
    await db.history.bulkAdd([sess(3, [una('Curl Inventado', null)]), sess(2, [una('Curl Inventado', 'barbell')])]);
    expect(seccion(await generateCoachContext(), '## Series por ejercicio').join('\n')).toContain('  - Curl Inventado: [barra] 7 días 2');
    await db.history.add(sess(1, [una('Curl Inventado', 'cable')]));
    const t = seccion(await generateCoachContext(), '## Series por ejercicio').join('\n');
    for (const e of ['barra', 'polea', 'sin definir']) expect(t).toContain(`  - Curl Inventado: [${e}] 7 días 1`);
  });
  it.each([
    ['barbell', 'barra', true], ['dumbbell', 'mancuerna', true], ['smith', 'smith', true], ['landmine', 'landmine', true],
    ['cable', 'polea', false], ['machine', 'máquina', false], ['bodyweight', 'peso corporal', false], ['kettlebell', 'kettlebell', false],
    ['band', 'banda elástica', false], ['other', 'otro', false], [null, 'sin definir', false],
  ])('«Top sets»: 1RM con %s (%s) → %s; el top set sale igual', async (equipment, label, sale) => {
    await db.history.add(sess(1, [una('Curl Inventado', equipment, 20, { tag: 'main_lift' })]));
    const top = seccion(await generateCoachContext(), '## Top sets');
    expect(top[1]).toBe(`  - Curl Inventado: [${label}] 20 kg × 10 @ RPE 8 (14-jun)`);
    expect(top.slice(2).some((l) => l.startsWith('    1RM est.'))).toBe(sale);
  });
  it('«Top sets»: el último top sigue saliendo aunque no lleve 1RM', async () => {
    await db.history.bulkAdd([sess(9, [una('Curl Inventado', 'cable', 30, { tag: 'main_lift' })]), sess(1, [una('Curl Inventado', 'cable', 20, { tag: 'main_lift' })])]);
    const top = seccion(await generateCoachContext(), '## Top sets');
    expect(top.slice(1)).toEqual(['  - Curl Inventado: [polea] mejor 30 kg × 10 @ RPE 8 (06-jun) · último 20 × 10 @ 8 (14-jun)']);
  });
});

describe('bloques activos (§5)', () => {
  it('sin meta, «1 sesión»; con meta, «1/24 sesiones»', async () => {
    const b = { id: 'b', name: 'Bloque Inventado', type: 'custom', status: 'active', startedAt: hace(10), appliesTo: ['main_lift'], params: {} };
    await db.history.add({ ...SESION(), blockIds: ['b'] });
    for (const [sessionsTarget, texto] of [[null, '1 sesión'], [24, '1/24 sesiones']]) {
      await db.blocks.clear(); await db.blocks.add({ ...b, sessionsTarget });
      expect(await generateCoachContext()).toContain(`  - Bloque Inventado (custom): ${texto}\n`);
    }
  });
});

describe('«Enviar al Coach» de un ejercicio (§5)', () => {
  it('uno solo: título a secas y línea «Implemento:»', () => {
    const t = buildExerciseShareText('Curl Inventado', [sess(1, [una('Curl Inventado', 'cable')])]).split('\n');
    expect(t.slice(0, 2)).toEqual(['Historial de Curl Inventado', 'Implemento: polea']);
  });
  it('varios: cada aparición dice el suyo y el 1RM dice que es de todos', () => {
    const t = buildExerciseShareText('Curl Inventado', [sess(2, [una('Curl Inventado', null)]), sess(1, [una('Curl Inventado', 'barbell')])]);
    expect(t).not.toContain('Implemento:');
    expect(t).toMatch(/^1RM estimado: [\d.]+ kg \(N=\d+, últimas 12 semanas, todos los implementos\)/m);
    expect(t).toContain('sin definir)');
    expect(t).toContain('barra)');
  });
  it('por tiempo: nada', () => {
    expect(buildExerciseShareText('Plancha', [sess(1, [ex('Plancha', 'bodyweight', { sets: [hold] })])])).not.toContain('Implemento');
  });
});

describe('reporte de bloque (§5)', () => {
  it('un apartado por ejercicio e implemento, con su línea bajo el título', () => {
    const b = { id: 'b', name: 'Bloque Inventado', type: 'custom', status: 'active', startedAt: hace(10), appliesTo: ['main_lift'], params: {} };
    const h = [SESION()].map((s) => ({ ...s, blockIds: ['b'], exercises: s.exercises.map((e) => ({ ...e, tag: 'main_lift' })) }));
    const a = apartados(generateBlockReport(b, h, [b]));
    expect(a.filter((l) => l[0] === '## Elevaciones Laterales').map((l) => l[1])).toEqual(['  Implemento: polea', '  Implemento: mancuerna']);
    expect(a.find((l) => l[0] === '## Curl Inventado')[1]).toBe('  Implemento: sin definir');
    expect(a.find((l) => l[0] === '## Plancha')[1]).not.toContain('Implemento');
  });
});

describe('importar un implemento pegado al nombre (§3)', () => {
  const md = (name, bullets = []) => routineMd({ exercises: [exBlock({ name, bullets: ['descanso: 90s', ...bullets], rows: [['normal', '20', '10', '8', '90s']] })] });
  const uno = (name, bullets, opts) => { const r = parseRoutineMarkdown(md(name, bullets), opts); return { ...r.routine.exercises[0], avisos: r.warnings.join('\n') }; };

  it.each([
    ['barra', 'barbell'], ['mancuerna', 'dumbbell'], ['polea', 'cable'], ['máquina', 'machine'], ['smith', 'smith'], ['kettlebell', 'kettlebell'],
    ['landmine', 'landmine'], ['banda elástica', 'band'], ['peso corporal', 'bodyweight'], ['otro', 'other'],
  ])('«· %s» y «[…]» se leen como equipo y avisa', (label, id) => {
    for (const written of [`Hip Thrust · ${label}`, `Hip Thrust [${label}]`]) {
      const e = uno(written);
      expect([e.name, e.equipment]).toEqual(['Hip Thrust', id]);
      expect(e.avisos).toContain(`«${written}»: «${label}» se leyó como equipo`);
      expect(e.avisos).not.toContain('sin equipo');
    }
  });
  it('«sin definir» se quita del nombre y no pone equipo', () => {
    const e = uno('Hip Thrust [sin definir]');
    expect([e.name, e.equipment]).toEqual(['Hip Thrust', null]);
    expect(e.avisos).toContain('sin equipo');
  });
  it('manda el `equipo` del YAML', () => {
    const e = uno('Hip Thrust · barra', ['equipo: machine']);
    expect([e.name, e.equipment]).toEqual(['Hip Thrust', 'machine']);
    expect(e.avisos).toContain('vale el equipo del YAML (máquina), no «barra»');
  });
  it('solo si el final es exactamente un implemento', () => {
    for (const written of ['Press · pausa', 'Hip Thrust · barra baja', 'Press [tempo]', 'Sentadilla barra', 'Hip Thrust·bar']) expect(uno(written, ['equipo: barbell']).name).toBe(written);
  });
  it('un ejercicio que el atleta ya tiene con ese nombre literal, se usa ese', async () => {
    await db.history.add(sess(1, [una('Hip Thrust · barra', 'barbell')]));
    const r = await readRoutine(md('Hip Thrust · barra', ['equipo: barbell']));
    expect(r.parsed.exercises[0].name).toBe('Hip Thrust · barra');
    await db.history.clear();
    expect((await readRoutine(md('Hip Thrust · barra'))).parsed.exercises[0].name).toBe('Hip Thrust');
  });
});

describe('el Contrato dice lo que la app hace', () => {
  it('v1.8.11 y sus reglas', async () => {
    const c = (await import('fs')).readFileSync('docs/IRON_COMMANDER_CONTRATO_YAML.md', 'utf8');
    for (const s of ['**v1.8.11', 'El implemento nunca se escribe en el nombre del YAML: va en `equipo`', 'lo que se hizo, no lo recetado', 'No es un duplicado', 'siguen siendo válidos', 'Fin del contrato v1.8.11']) expect(c).toContain(s);
  });
});
