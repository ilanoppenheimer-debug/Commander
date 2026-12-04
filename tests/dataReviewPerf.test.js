// "Revisar datos" con muchos datos: los 14 detectores sobre 100 / 500 / 2.000 sesiones (sintéticas) deben ser baratos. El tope es
// holgado (no depende de la máquina); el tiempo medido se imprime para el PR.
import { it, expect } from 'vitest';
import { runDetectors } from '../src/utils/dataReview/registry';

const st = (w, r) => ({ type: 'normal', weight: w, reps: r, rpe: '8', completed: true });
const build = (n) => {
  const names = ['Sentadilla', 'Press Banca', 'Remo con Barra', 'Dominadas', 'Plancha', 'Peso Muerto', 'Hammer Curl', 'Mi ejercicio raro'];
  const history = Array.from({ length: n }, (_, i) => ({
    _id: i + 1, historyId: `h${i % (n - 3)}`, name: `S${i % 9}`, completedAt: new Date(Date.UTC(2026, 0, 1) + i * 36e5 * 5).toISOString(), durationSec: 3600, blockIds: i % 7 ? [`b${i % 5}`] : [],
    exercises: Array.from({ length: 7 }, (_, e) => ({ id: `e${e}`, name: names[(i + e) % names.length], equipment: 'barbell', sets: Array.from({ length: 5 }, (_, k) => st(40 + ((i + k) % 11), 6 + (k % 4))) })),
  }));
  const routines = Array.from({ length: 80 }, (_, i) => ({ _id: i + 1, routineId: `r${i % 70}`, name: `Plantilla ${i % 60}`, archived: i % 5 === 0, exercises: [{ name: names[i % names.length], sets: [st(0, 5)] }] }));
  const blocks = Array.from({ length: 12 }, (_, i) => ({ id: `b${i}`, name: `Bloque ${i}`, status: i % 3 ? 'active' : 'draft' }));
  return { history, routines, blocks, customNames: ['Mi ejercicio raro', 'Otro propio'], metadata: {}, now: Date.parse('2026-12-03T12:00:00Z') };
};

it.each([100, 500, 2000])('%i sesiones: la revisión completa termina rápido y sin errores', (n) => {
  const snap = build(n);
  runDetectors(snap); // calienta
  const t0 = performance.now(); const r = runDetectors(snap); const ms = performance.now() - t0;
  console.log(`revisión de ${n} sesiones: ${ms.toFixed(1)} ms · ${r.total} hallazgos en ${r.groups.length} grupos`);
  expect(r.errores).toBe(0);
  expect(ms).toBeLessThan(n >= 2000 ? 3000 : 1000);
});
