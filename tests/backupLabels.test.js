import { describe, it, expect } from 'vitest';
import fs from 'fs';
import { autoBackupLabel } from '../src/utils/backupLabels.js';

describe('autoBackupLabel', () => {
  it('cada trigger conocido tiene su texto en español', () => {
    expect(autoBackupLabel('session-completed')).toBe('Al terminar una sesión');
    expect(autoBackupLabel('pre-restore')).toBe('Antes de restaurar');
    expect(autoBackupLabel('pre-trash-purge')).toBe('Antes de vaciar la Papelera');
    expect(autoBackupLabel('pre-review-trim-name')).toBe('Antes de recortar un nombre');
    expect(autoBackupLabel('pre-review-trash-block')).toBe('Antes de borrar un bloque');
    expect(autoBackupLabel('pre-notes-fields-migration')).toBe('Antes de una migración');
    expect(autoBackupLabel('manual')).toBe('Manual');
  });
  it('desconocidos: nunca el valor interno', () => {
    expect(autoBackupLabel('pre-algo-nuevo')).toBe('Antes de un cambio');
    expect(autoBackupLabel('pre-review-nuevo')).toBe('Antes de un cambio');
    expect(autoBackupLabel('raro')).toBe('Respaldo');
    expect(autoBackupLabel(undefined)).toBe('Respaldo');
  });
  it('todos los triggers que usa el código tienen etiqueta propia (ninguno cae en el genérico)', () => {
    const src = ['src/db', 'src/services', 'src/hooks', 'src/components', 'src/utils'].flatMap((d) => {
      const walk = (p) => fs.readdirSync(p, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${p}/${e.name}`) : /\.(js|jsx)$/.test(e.name) ? [`${p}/${e.name}`] : []));
      return walk(d);
    });
    const triggers = new Set();
    for (const f of src) for (const m of fs.readFileSync(f, 'utf8').matchAll(/createAutoBackup\('([^']+)'/g)) triggers.add(m[1]);
    expect(triggers.size).toBeGreaterThan(10);
    for (const t of triggers) expect(['Respaldo', 'Antes de un cambio'], t).not.toContain(autoBackupLabel(t));
  });
});
