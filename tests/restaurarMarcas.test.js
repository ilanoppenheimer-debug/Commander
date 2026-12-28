// La lista única de marcas de migración (services/migrationMarks.js): este test falla si aparece una clave de settings, una marca en
// localStorage o una migración nueva que nadie clasificó.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { SETTINGS_MARKS, LOCAL_MARKS, MARKS_TO_REPEAT, LOCAL_MARKS_TO_REPEAT } from '../src/services/migrationMarks.js';
import { isExcludedSetting } from '../src/services/backupSecrets.js';

// Preferencias y datos que no son marcas.
const PREFERENCIAS = new Set(['activeSession', 'showPreSessionPreview', 'restBackgroundMode', 'modes', 'lastBackupDate', 'inventory', 'historyMode',
  'globalIncrementOverrides', 'barWeight', 'barUnit', 'activeTab', 'activeModeId', 'accent', 'newDesign', 'currentMode']);

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
const files = walk('src').map((f) => ({ f, code: fs.readFileSync(f, 'utf8') }));
const consts = (code) => Object.fromEntries([...code.matchAll(/\bconst\s+([A-Z0-9_]+)\s*=\s*['"]([^'"]+)['"]/g)].map((m) => [m[1], m[2]]));
const GLOBALES = Object.assign({}, ...files.map(({ code }) => consts(code)));
const ARG = `(?:'([^']+)'|"([^"]+)"|([A-Z][A-Z0-9_]+))`;
const usos = (re, list = files) => {
  const out = new Set();
  for (const { f, code } of list) {
    const local = consts(code);
    for (const m of code.matchAll(re)) {
      const key = m[1] ?? m[2] ?? local[m[3]] ?? GLOBALES[m[3]];
      expect(key, `${f}: clave sin resolver (${m[0]})`).toBeTruthy();
      out.add(key);
    }
  }
  return [...out];
};

describe('marcas de migración: una sola lista', () => {
  it('toda clave de settings está clasificada: marca, preferencia o local de este teléfono', () => {
    const keys = [
      ...usos(new RegExp(`db\\.settings\\.(?:get|delete)\\(\\s*${ARG}`, 'g')),
      ...usos(new RegExp(`db\\.settings\\.put\\(\\s*\\{\\s*key:\\s*${ARG}`, 'g')),
      ...usos(new RegExp(`\\b(?:getSetting|setSetting|deleteSetting)\\(\\s*${ARG}`, 'g')),
    ];
    expect(keys.length).toBeGreaterThan(20);
    expect([...new Set(keys)].filter((k) => !(k in SETTINGS_MARKS) && !PREFERENCIAS.has(k) && !isExcludedSetting(k))).toEqual([]);
  });

  it('toda marca en localStorage de las migraciones está clasificada', () => {
    const migraciones = files.filter(({ f }) => /db[\\/]migrations/.test(f));
    const keys = usos(new RegExp(`localStorage\\.(?:getItem|setItem)\\(\\s*${ARG}`, 'g'), migraciones);
    const DATOS = new Set(['IronSuiteDataV14']);
    expect(keys.filter((k) => !(k in LOCAL_MARKS) && !DATOS.has(k) && !k.startsWith('IronSuiteData'))).toEqual([]);
  });

  it('cada archivo de src/db/migrations pone una marca que está en la lista', () => {
    const todas = new Set([...Object.keys(SETTINGS_MARKS), ...Object.keys(LOCAL_MARKS)]);
    const sin = walk('src/db/migrations').filter((f) => {
      const code = fs.readFileSync(f, 'utf8');
      const nombres = [...code.matchAll(/['"]([A-Za-z0-9_]+)['"]/g)].map((m) => m[1]);
      return ![...nombres, ...Object.keys(GLOBALES).filter((c) => new RegExp(`\\b${c}\\b`).test(code)).map((c) => GLOBALES[c])].some((n) => todas.has(n));
    });
    expect(sin).toEqual([]);
  });

  it('se repiten las que repasan datos; la de fases antiguas no (duplicaría bloques)', () => {
    expect([...MARKS_TO_REPEAT].sort()).toEqual(['addNotesFieldsMigratedV1', 'backfillBlock2ABlockIdsV1', 'cleanupResidualBlocksV1', 'muscleGroupsMigratedV1',
      'reviewUndoV1', 'routinesDedupeV1', 'sanitizedInvalidSets_v1', 'taxonomyV1']);
    expect([...LOCAL_MARKS_TO_REPEAT].sort()).toEqual(['MIGRATED_ROUTINE_IDS_V2', 'ironcmdr_mainlift_tags_v1']); // la del almacenamiento antiguo no
  });
});
