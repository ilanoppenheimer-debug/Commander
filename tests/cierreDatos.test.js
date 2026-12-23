// @vitest-environment jsdom
// Zona 3, C0: lo que el cierre guarda (fila de historial completa, plantilla y orden de escrituras) para cada caso del PLAN, con el
// diseño actual. Complementa a sessionClose.test.js (golden con HTML) y sessionCloseHook.test.js (hook directo): acá solo hay datos, para
// que C1 y C2 comparen el diseño nuevo contra el mismo golden. Capturar de nuevo: CIERRE_OUT=/ruta/out.json npx vitest run este archivo.
// Al final, lo que hace HOY ante tres fallas del cierre (caracterización, no es lo deseado; no se arregla en C0).
import 'fake-indexeddb/auto';
import fs from 'fs';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import golden from './golden/cierreDatos.golden.js';
import { cierre, pausa, st, ex, session } from './helpers/cierreHarness.js';
import { ESCENARIOS } from './helpers/cierreEscenarios.js';

const L = vi.hoisted(() => ({ drive: [], failBlocks: false, gate: null }));
vi.mock('../src/services/googleDriveService', async (io) => ({
  ...(await io()), isSignedIn: async () => { L.drive.push('isSignedIn'); return false; }, performDriveBackup: async () => { L.drive.push('performDriveBackup'); },
}));
vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));
vi.mock('../src/db/blocks', async (io) => { const m = await io(); return { ...m, getActiveBlocks: (...a) => (L.failBlocks ? Promise.reject(new Error('bloques')) : m.getActiveBlocks(...a)) }; });
// El backup previo se puede dejar en curso (gate): así se ve qué pasa con un toque mientras guarda.
vi.mock('../src/services/backupService', async (io) => {
  const m = await io();
  return { ...m, createAutoBackup: async (t) => { if (t === 'pre-data-sprint' && L.gate) await L.gate; return m.createAutoBackup(t); } };
});

let App; let db;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js')); });
const out = {};
afterAll(() => { if (process.env.CIERRE_OUT) fs.writeFileSync(process.env.CIERRE_OUT, JSON.stringify(out, null, 1)); });
const run = (opts) => cierre({ App, db, L, ...opts });

describe('cierre: lo que se guarda (diseño actual)', () => {
  it.each(Object.keys(ESCENARIOS))('%s', async (name) => {
    out[name] = await run(ESCENARIOS[name](db));
    expect(out[name]).toEqual(golden[name]);
  }, 30000);
  it('el golden no tiene casos de más', () => { expect(Object.keys(golden).sort()).toEqual(Object.keys(ESCENARIOS).sort()); });
});

describe('cierre: fallas que existen hoy (caracterización)', () => {
  const torso = () => ({ seed: async () => { await db.routines.add({ routineId: 'r-t', id: 'r-t', name: 'TORSO', archived: false, lastPerformed: null, exercises: [] }); },
    active: session({ name: 'TORSO', routineId: 'r-t', exercises: [ex('x1', 'Sentadilla', [st('s1', '85', '5', true)])] }) });

  it('si una escritura falla no hay ningún aviso: el error queda sin capturar y el modal sigue ahí', async () => {
    const r = await run({ ...torso(), fallar: { tabla: 'history', op: 'create', nth: 1 }, drive: async (ui) => ui.guardar() });
    expect(r.history).toHaveLength(0); expect(r.sesionAbierta).toBe(true); expect(r.rechazos.join()).toContain('fallo inyectado');
    expect(document.body.textContent).toContain('Sesión completada'); expect(document.querySelector('div.fixed.top-4')).toBeNull();
  }, 30000);

  it('falla a mitad y después «Descartar sesión»: la fila queda en el Historial', async () => {
    const r = await run({ ...torso(), fallar: { tabla: 'routines', op: 'update', nth: 1 }, drive: async (ui) => { ui.guardar(); await pausa(400); ui.descartar(); } });
    expect(r.sesionAbierta).toBe(false); expect(r.history.map((h) => h.name)).toEqual(['TORSO']);
  }, 30000);

  it('«Descartar sesión» sigue activo mientras guarda: se descarta y la sesión igual termina en el Historial', async () => {
    let soltar; L.gate = new Promise((res) => { soltar = res; });
    const r = await run({ drive: async (ui) => { ui.guardar(); await pausa(100); ui.descartar(); await pausa(100); expect(ui.sesionAbierta()).toBe(false); soltar(); } });
    L.gate = null;
    expect(r.history.map((h) => h.name)).toEqual(['LEGS']);
  }, 30000);
});
