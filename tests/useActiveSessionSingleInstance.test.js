// useActiveSession debe tener UNA sola instancia (la de ActiveSession.jsx): dos instancias
// tendrían dos editedDerivedWeightRef y dos contadores de refresco. Ver el comentario del hook.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../src/components');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const full = path.join(dir, d.name);
    return d.isDirectory() ? walk(full) : /\.(jsx?|tsx?)$/.test(d.name) ? [full] : [];
  });
}

describe('useActiveSession: una sola instancia', () => {
  it('solo ActiveSession.jsx lo importa dentro de src/components', () => {
    const importers = walk(ROOT)
      .filter(f => /useActiveSession\b/.test(fs.readFileSync(f, 'utf8')))
      .map(f => path.relative(ROOT, f));
    expect(importers).toEqual(['ActiveSession.jsx']);
  });

  it('ActiveSession.jsx lo llama exactamente una vez', () => {
    const src = fs.readFileSync(path.join(ROOT, 'ActiveSession.jsx'), 'utf8');
    expect(src.match(/useActiveSession\(/g)).toHaveLength(1);
  });

  it('la vista no escribe metadata ni toca el store directamente', () => {
    const src = fs.readFileSync(path.join(ROOT, 'ActiveSession.jsx'), 'utf8');
    for (const fn of ['saveExerciseMeta', 'setMeasurement', 'setCompanion', 'setTimedMode', 'useSessionStore']) {
      expect(src, fn).not.toMatch(new RegExp(`\\b${fn}\\b`));
    }
  });
});
