// Toda fecha/hora y número que se muestra pasa por src/utils/dateFormat.js (es-CL, 24 h). Un toLocale*String o un Intl.*Format
// suelto en src volvería al idioma del dispositivo (p. ej. "07:02:48" sin a. m./p. m.) y esta prueba lo detecta.
import { it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));

it('no hay toLocaleString / toLocaleDateString / toLocaleTimeString / Intl.*Format fuera de dateFormat.js', () => {
  const bad = [];
  for (const f of walk('src')) {
    if (f.endsWith(path.join('utils', 'dateFormat.js'))) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      if (/\.toLocale(Date|Time)?String\(|Intl\.(DateTimeFormat|NumberFormat|RelativeTimeFormat)/.test(l)) bad.push(`${f}:${i + 1}`);
    });
  }
  expect(bad).toEqual([]);
});
