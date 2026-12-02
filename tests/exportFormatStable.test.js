// Los textos que salen de la app (reporte de sesión, CONTEXTO / Enviar al Coach, reporte de bloque, compartir) NO siguen el formato
// de la UI: el Contrato fija "Volumen: 2412 kg·rep" (sin separador de miles hasta 4 cifras). Esto los mantiene idénticos a main.
import { it, expect } from 'vitest';
import fs from 'fs';
import { formatVolume } from '../src/utils/formatters.js';
import { fmtExportNumber, fmtExportDate, fmtNumber, fmtDate } from '../src/utils/dateFormat.js';

it('formatVolume: igual que main (es-ES): sin separador hasta 4 cifras', () => {
  expect(formatVolume(2412)).toBe('2412 kg·rep');
  expect(formatVolume(999)).toBe('999 kg·rep');
  expect(formatVolume('1450')).toBe('1450 kg·rep');
  expect(formatVolume(0)).toBe('0 kg·rep');
  expect(formatVolume(null)).toBe('—');
  expect(formatVolume('x')).toBe('—');
});
it('formatVolume con 5+ cifras: igual que main (es-ES agrupa con punto desde 5 cifras)', () => {
  expect(formatVolume(12345)).toBe('12.345 kg·rep');
  expect(formatVolume(1234567)).toBe('1.234.567 kg·rep');
});
it('la UI sí usa es-CL con miles y los helpers de exportación no la siguen', () => {
  expect(fmtNumber(2412)).toBe('2.412');
  expect(fmtExportNumber(2412)).toBe('2412');
  expect(fmtDate('2026-11-27T22:02:48Z')).toBe('27-11-2026');
  expect(fmtExportDate('2026-11-27T22:02:48Z')).toBe('27-11-2026');
});

const EXPORT_FILES = [
  'src/utils/formatters.js', 'src/utils/sessionExport.js', 'src/utils/blockReport.js', 'src/utils/sessionShare.js',
  'src/utils/exerciseHistoryLines.js', 'src/utils/exerciseTimeReport.js', 'src/utils/exerciseExport.js',
  ...fs.readdirSync('src/utils/routineImport').filter((f) => f.endsWith('.js')).map((f) => `src/utils/routineImport/${f}`),
];
it('los módulos que generan texto exportado no importan los formateadores de la UI (fmtNumber, fmtDate, fmtDateTime, LOCALE)', () => {
  const bad = EXPORT_FILES.filter((f) => /import\s*\{[^}]*\b(fmtNumber|fmtDate|fmtDateTime|LOCALE)\b[^}]*\}\s*from\s*['"][^'"]*dateFormat/.test(fs.readFileSync(f, 'utf8')));
  expect(bad).toEqual([]);
});
