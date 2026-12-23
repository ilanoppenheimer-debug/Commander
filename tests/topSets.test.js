// @vitest-environment jsdom
// «Top sets recientes» del CONTEXTO. La primera parte es un golden capturado ANTES de cambiar la sección: los main lifts con peso no
// cambian ni una letra (mejor, último top, desempates, warmup y drop, implementos, 1RM, corte en 10). Recapturar: TOP_OUT=/ruta.json.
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
  // warmup y drop más pesados que el trabajo, y una serie sin marcar: hoy cuentan para «mejor», no para «último»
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
