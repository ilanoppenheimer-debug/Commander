// @vitest-environment jsdom
// «Top sets recientes» del CONTEXTO. La primera parte es un golden capturado ANTES de cambiar la sección: los main lifts con peso no
// cambian más que el «[implemento]» (v1.8.10) (mejor, último top, desempates, warmup y drop, implementos, 1RM, corte en 10). Recapturar: TOP_OUT=/ruta.json.
import 'fake-indexeddb/auto';
import fs from 'fs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import golden from './golden/topSets.golden.js';
import { db } from '../src/db/database.js';
import { generateCoachContext } from '../src/utils/routineImport/contextGenerator.js';

const NOW = '2026-06-15T15:00:00Z';
const hace = (d) => new Date(Date.parse(NOW) - d * 86400000).toISOString();
const s = (weight, reps, rpe = '', extra = {}) => ({ type: 'normal', weight, reps, rpe, completed: true, ...extra });
const main = (name, equipment, sets) => ({ name, equipment, tag: 'main_lift', sets });
let n = 0;
const sess = (d, exercises) => ({ historyId: `h${n += 1}`, name: 'TORSO', completedAt: hace(d), exercises });

beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW)); await db.history.clear(); n = 0; });
afterEach(() => vi.useRealTimers());

const seccion = async (historia) => {
  await db.history.bulkAdd(historia);
  const t = await generateCoachContext();
  const i = t.indexOf('## Top sets');
  if (i < 0) return null;
  return t.slice(i, t.indexOf('\n\n', i));
};

// Todo con peso, incluidos los casos raros que hoy deciden algo.
const CON_PESO = () => [
  sess(40, [main('Press Banca', 'barbell', [s(100, 5, 8), s(100, 5, 9)])]),
  sess(20, [main('Press Banca', 'barbell', [s(60, 8, '', { type: 'warmup' }), s(100, 5, 7), s(100, 5, 8), s(90, 8, 8, { type: 'drop' })])]),
  sess(3, [main('Press Banca', 'barbell', [s(95, 6, 8), s('', 12), s(200, 1, '', { completed: false })]), main('Press Banca', 'dumbbell', [s(40, 8, 8)])]),
  // warmup y drop más pesados que el trabajo, y una serie sin marcar: no cuentan ni para «mejor» ni para «último»
  sess(25, [main('Sentadilla', 'barbell', [s(180, 1, '', { type: 'warmup' }), s(140, 5, 8)])]),
  sess(10, [main('Sentadilla', 'barbell', [s(150, 3, '', { type: 'drop' }), s(130, 5, 8), s(160, 1, '', { completed: false })])]),
  // lastre: la última vez fue sin peso, y en el historial hay series sin peso mezcladas
  sess(30, [main('Dominadas', 'bodyweight', [s('', 12), s('10', 8, 8), s('10', 5)])]),
  sess(4, [main('Dominadas', 'bodyweight', [s('', 15)])]),
  // solo peso (sin reps)
  sess(12, [main('Peso Muerto', 'barbell', [s(170, ''), s(160, 3, 9)])]),
  // más de 10 levantamientos: corte por peso
  sess(8, Array.from({ length: 10 }, (_, i) => main(`Levantamiento ${String.fromCharCode(65 + i)}`, 'barbell', [s(20 + i, 5, 8)]))),
];

describe('Top sets: los ejercicios con peso no cambian', () => {
  it('idéntico al golden capturado antes del cambio', async () => {
    const texto = await seccion(CON_PESO());
    if (process.env.TOP_OUT) fs.writeFileSync(process.env.TOP_OUT, JSON.stringify(texto));
    expect(texto).toBe(golden.conPeso);
  });
});

describe('Top sets: sin peso', () => {
  const lineas = async (historia) => ((await seccion(historia)) ?? '').split('\n').slice(1);

  it('un main lift de peso corporal sin lastre sale, con mejor y último top', async () => {
    expect(await lineas([
      sess(20, [main('Push-Ups', 'bodyweight', [s('', 25), s('', 10)])]),
      sess(3, [main('Push-Ups', 'bodyweight', [s('', 40, '', { type: 'warmup' }), s('', 20), s('', 15)])]),
    ])).toEqual(['  - Push-Ups: [peso corporal] mejor PC × 25 (26-may) · último PC × 20 (12-jun)']);
  });

  it('empate: gana la más reciente; dentro de la sesión, la última', async () => {
    expect(await lineas([sess(3, [main('Push-Ups', 'bodyweight', [s('', 20, 7), s('', 20, 9)])]), sess(20, [main('Push-Ups', 'bodyweight', [s('', 20, 6)])])]))
      .toEqual(['  - Push-Ups: [peso corporal] PC × 20 @ RPE 9 (12-jun)']);
  });

  it('empate: la más reciente aunque se haya guardado después', async () => {
    expect(await lineas([sess(20, [main('Push-Ups', 'bodyweight', [s('', 20, 6)])]), sess(3, [main('Push-Ups', 'bodyweight', [s('', 20, 9)])])]))
      .toEqual(['  - Push-Ups: [peso corporal] PC × 20 @ RPE 9 (12-jun)']);
  });

  it('una última sesión solo de calentamiento no es el «último» top', async () => {
    expect(await lineas([sess(20, [main('Push-Ups', 'bodyweight', [s('', 12)])]), sess(3, [main('Push-Ups', 'bodyweight', [s('', 30, '', { type: 'warmup' })])])]))
      .toEqual(['  - Push-Ups: [peso corporal] PC × 12 (26-may)']);
  });

  it('solo warmup o drop: sale como mejor (no hay otra), sin «último»; una serie sin marcar no cuenta', async () => {
    expect(await lineas([
      sess(20, [main('Push-Ups', 'bodyweight', [s('', 30, '', { type: 'warmup' })])]),
      sess(3, [main('Push-Ups', 'bodyweight', [s('', 8), s('', 99, '', { completed: false })])]),
    ])).toEqual(['  - Push-Ups: [peso corporal] PC × 8 (12-jun)']);
  });

  it('de tiempo: la de más segundos aunque otra lleve peso; nunca segundos contra kilos', async () => {
    expect(await lineas([
      sess(20, [main('Plancha', 'bodyweight', [s('', '', '', { seconds: 90 })])]),
      sess(3, [main('Plancha', 'bodyweight', [s(100, '', '', { seconds: 30 })])]),
    ])).toEqual(['  - Plancha: mejor 1:30 (26-may) · último 30 s (12-jun)']);
  });

  it('con peso, una fila solo de segundos no le gana a los kilos', async () => {
    expect(await lineas([sess(3, [main('Sentadilla', 'barbell', [s(100, 5), s('', '', '', { seconds: 300 })])])])).toEqual(expect.arrayContaining(['  - Sentadilla: [barra] 100 kg × 5 (12-jun)']));
  });

  it('los sin peso van después de los con peso y no sacan a ninguno del corte de 10', async () => {
    const l = (await lineas([sess(3, [main('Push-Ups', 'bodyweight', [s('', 500)]), main('Plancha', 'bodyweight', [s('', '', '', { seconds: 900 })]),
      ...Array.from({ length: 10 }, (_, i) => main(`Levantamiento ${String.fromCharCode(65 + i)}`, 'barbell', [s(20 + i, 5)]))])])).filter((x) => x.startsWith('  - '));
    expect(l).toHaveLength(12);
    expect(l[0]).toContain('Levantamiento J'); expect(l[9]).toContain('Levantamiento A'); expect(l.slice(10).join()).toContain('Push-Ups'); expect(l.slice(10).join()).toContain('Plancha');
  });

  it('dos sesiones, la mejor es de trabajo aunque un warmup tenga más reps', async () => {
    expect(await lineas([sess(20, [main('Push-Ups', 'bodyweight', [s('', 30, '', { type: 'warmup' })])]), sess(3, [main('Push-Ups', 'bodyweight', [s('', 12)])])]))
      .toEqual(['  - Push-Ups: [peso corporal] PC × 12 (12-jun)']);
  });
});

describe('Top sets: «mejor» usa solo series hechas', () => {
  const lineas = async (historia) => ((await seccion(historia)) ?? '').split('\n').slice(1).filter((l) => l.startsWith('  - '));
  const sinMarcar = { completed: false };

  it('una serie sin marcar no es «mejor», aunque sea la única pesada; sin ninguna hecha, el ejercicio no sale', async () => {
    expect(await lineas([sess(3, [main('Press Banca', 'barbell', [s(200, 1, '', sinMarcar), s(100, 5)])]), sess(3, [main('Sentadilla', 'barbell', [s(150, 5, '', sinMarcar)])])]))
      .toEqual(['  - Press Banca: [barra] 100 kg × 5 (12-jun)']);
  });

  it('datos viejos sin el campo completed: cuentan', async () => {
    const viejo = (w, r) => ({ type: 'normal', weight: w, reps: r });
    expect(await lineas([sess(3, [main('Press Banca', 'barbell', [viejo(100, 5), viejo(90, 8)]), main('Push-Ups', 'bodyweight', [viejo('', 20)]), main('Sentadilla', 'barbell', [s(80, 5)])])]))
      // con peso, ordenados por peso: el dato viejo compite como hecha
      .toEqual(['  - Press Banca: [barra] 100 kg × 5 (12-jun)', '  - Sentadilla: [barra] 80 kg × 5 (12-jun)', '  - Push-Ups: [peso corporal] PC × 20 (12-jun)']);
  });

  it.each(['warmup', 'drop'])('%s: no le gana a una de trabajo de otra sesión de la ventana', async (type) => {
    expect(await lineas([sess(20, [main('Press Banca', 'barbell', [s(120, 3, '', { type })])]), sess(3, [main('Press Banca', 'barbell', [s(100, 5)])])]))
      .toEqual(['  - Press Banca: [barra] 100 kg × 5 (12-jun)']);
  });

  it.each(['warmup', 'drop'])('%s: si no hay otras en la ventana, sale', async (type) => {
    expect(await lineas([sess(3, [main('Press Banca', 'barbell', [s(60, 8, '', { type }), s(100, 5, '', sinMarcar)])])]))
      .toEqual(['  - Press Banca: [barra] 60 kg × 8 (12-jun)']);
  });

  it('una de trabajo fuera de la ventana no cuenta como «otra»', async () => {
    expect(await lineas([sess(70, [main('Press Banca', 'barbell', [s(100, 5)])]), sess(3, [main('Press Banca', 'barbell', [s(60, 8, '', { type: 'warmup' })])])]))
      .toEqual(['  - Press Banca: [barra] 60 kg × 8 (12-jun)']);
  });

  it('warmup con peso y trabajo sin peso: manda el trabajo', async () => {
    expect(await lineas([sess(3, [main('Dominadas', 'bodyweight', [s(5, 5, '', { type: 'warmup' }), s('', 12)])])]))
      .toEqual(['  - Dominadas: [peso corporal] PC × 12 (12-jun)']);
  });

  it('el único peso quedó sin marcar: se compara por reps y el ejercicio no desaparece', async () => {
    expect(await lineas([sess(3, [main('Dominadas', 'bodyweight', [s(10, 5, '', sinMarcar), s('', 12)])])]))
      .toEqual(['  - Dominadas: [peso corporal] PC × 12 (12-jun)']);
  });
});
