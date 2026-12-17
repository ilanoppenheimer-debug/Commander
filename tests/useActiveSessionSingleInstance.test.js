// useActiveSession debe tener UNA sola instancia por vista: dos instancias tendrían dos editedDerivedWeightRef y dos contadores de refresco.
// Hay dos VISTAS (la actual y la del «Diseño nuevo»); App monta solo una, y cada una lo llama una vez. Los subcomponentes reciben props.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../src/components');
const VIEWS = ['ActiveSession.jsx', 'ActiveSessionNew.jsx'];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const full = path.join(dir, d.name);
    return d.isDirectory() ? walk(full) : /\.(jsx?|tsx?)$/.test(d.name) ? [full] : [];
  });
}

describe('useActiveSession: una sola instancia por vista', () => {
  it('solo las vistas lo importan dentro de src/components (ningún subcomponente)', () => {
    const importers = walk(ROOT)
      .filter(f => /useActiveSession\b/.test(fs.readFileSync(f, 'utf8')))
      .map(f => path.relative(ROOT, f)).sort();
    expect(importers).toEqual([...VIEWS].sort());
  });

  it.each(VIEWS)('%s lo llama exactamente una vez', (v) => {
    const src = fs.readFileSync(path.join(ROOT, v), 'utf8');
    expect(src.match(/useActiveSession\(/g)).toHaveLength(1);
  });

  it.each(VIEWS)('%s no escribe metadata ni toca el store directamente', (v) => {
    const src = fs.readFileSync(path.join(ROOT, v), 'utf8');
    for (const fn of ['saveExerciseMeta', 'setMeasurement', 'setCompanion', 'setTimedMode', 'useSessionStore']) {
      expect(src, fn).not.toMatch(new RegExp(`\\b${fn}\\b`));
    }
  });

  it('los subcomponentes de la vista nueva tampoco escriben metadata ni usan el store', () => {
    for (const f of walk(path.join(ROOT, 'session-new'))) {
      const src = fs.readFileSync(f, 'utf8');
      for (const fn of ['saveExerciseMeta', 'setMeasurement', 'setCompanion', 'setTimedMode', 'useSessionStore']) {
        expect(src, `${path.basename(f)} ${fn}`).not.toMatch(new RegExp(`\\b${fn}\\b`));
      }
    }
  });

  it('App monta UNA sola vista a la vez, elegida por el interruptor (misma key por sesión)', () => {
    const app = fs.readFileSync(path.resolve(__dirname, '../src/App.jsx'), 'utf8');
    expect(app).not.toMatch(/<ActiveSession[\s/>]/);
    expect(app).not.toMatch(/<ActiveSessionNew[\s/>]/);
    expect(app.match(/<ActiveSessionView[\s/>]/g)).toHaveLength(1);
    expect(app).toMatch(/const ActiveSessionView = newDesign \? ActiveSessionNew : ActiveSession;/);
    expect(app).toMatch(/<ActiveSessionView\s+key=\{session\.id \|\| 'active-session'\}/);
  });
});
