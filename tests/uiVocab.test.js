// Guarda de vocabulario de UI: un solo término por concepto (serie, tipo, respaldo, sesión). Mira cadenas y texto JSX de `src/`
// (no comentarios). Quedan fuera los textos que viajan en exportaciones o se guardan como dato, y la jerga de gym en inglés.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { TAG_LABELS } from '../src/constants/blockTemplates.js';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
// Exportados (0 diff), dato guardado (chips de nota) y catálogos de ejercicios / tipos de serie.
const EXCLUIDOS = /exerciseDictionary|taxonomy|exerciseFamilies|sessionExport|blockReport|contextGenerator|exerciseExport|exerciseTimeReport|exerciseHistoryLines|NoteModal|SessionExportModal|gymConstants|migrations?[\\/]|[\\/]services[\\/]strongImporter[\\/]/;
const FILES = walk('src').filter((f) => !EXCLUIDOS.test(f));

const noComments = (l) => l.replace(/\{\/\*.*?\*\/\}/g, '').replace(/\/\*.*?\*\//g, '').replace(/(?<![:'"`\\])\/\/.*$/, '');
const textsOf = (line) => {
  const out = [];
  for (const m of line.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) out.push(m[2].replace(/\$\{[^}]*\}/g, ' '));
  const jsx = [];
  for (const m of line.matchAll(/>([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)</g)) jsx.push(m[1]);
  for (const m of line.matchAll(/\}([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)</g)) jsx.push(m[1]);
  for (const m of line.matchAll(/>([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)\{/g)) jsx.push(m[1]);
  for (const t of jsx) if (!/[=?&|;]|=>/.test(t)) out.push(t);
  return out;
};

const W = (s) => `(?<![\\wÁ-úñ-])(?:${s})(?![\\wÁ-úñ-])`;
const SET = new RegExp(W('sets?'), 'i');                       // «serie», salvo los tipos (top set, back-off set, drop set…)
const MISION = new RegExp(W('misión|misiones|registro'), 'i');  // «sesión»
const TAG = new RegExp(W('tags?|etiquetas?'), 'i');             // «tipo»
const BACKUP = new RegExp(W('backups?|auto-backups?'), 'i');    // «respaldo»
const AJUSTES = /Ajustes\s*(›|>|→)\s*Backups/;                  // la pestaña es «Datos»
// Jerga de gym en inglés que sí se queda (tipos de serie y nombres propios del catálogo).
const LEGIT = ['top set', 'back-off set', 'drop set', 'warmup set', 'working set', 'Top Set', 'Back-off set', 'Drop set', 'GIANT SET', 'Iron Commander Backups'];
// Identificadores y nombres de archivo que aparecen entre comillas pero no son texto de UI.
const ID = /^[\w.\-/:@#]+$/;

const scan = (re) => {
  const bad = [];
  for (const f of FILES) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((raw, i) => {
      if (/^\s*(\*|\/\/)/.test(raw) || /\b(logger|console)\./.test(raw) || /not in backup/.test(raw)) return;   // comentarios y logs: no son UI
      for (const t of textsOf(noComments(raw))) {
        if (!re.test(t) || /=>|\?\.|date: Set/.test(t) || ID.test(t.trim()) || LEGIT.some((l) => t.includes(l))) continue;
        bad.push(`${f}:${i + 1}: ${t.trim().slice(0, 100)}`);
      }
    });
  }
  return bad;
};

describe('vocabulario de UI', () => {
  it('«serie», no «set» (los tipos de serie conservan su nombre de gym)', () => { expect(scan(SET)).toEqual([]); });
  it('«sesión», no «Misión» ni «Registro»', () => { expect(scan(MISION)).toEqual([]); });
  it('«tipo», no «tag» ni «etiqueta»', () => { expect(scan(TAG)).toEqual([]); });
  it('«respaldo», no «backup»', () => { expect(scan(BACKUP)).toEqual([]); });
  it('«Ajustes → Datos», no «Ajustes → Backups»', () => { expect(scan(AJUSTES)).toEqual([]); });
  it('la guarda funciona: detecta los términos viejos y deja pasar los nuevos', () => {
    for (const t of ['2 sets', 'Nota del set', 'Misión Completada', 'Nombre del Registro', 'Sin tag', 'Descargar backup', 'Ajustes → Backups']) {
      expect([SET, MISION, TAG, BACKUP, AJUSTES].some((re) => re.test(t)), t).toBe(true);
    }
    for (const t of ['2 series', 'Nota de la serie', 'Sesión completada', 'Sin tipo', 'Descargar respaldo', 'Ajustes → Datos', 'Nueva plantilla', 'Reset', 'setIndex']) {
      expect([SET, MISION, TAG, BACKUP, AJUSTES].some((re) => re.test(t)), t).toBe(false);
    }
  });
  it('tipos de ejercicio en español en pantalla; los valores guardados (los que van al reporte) no cambian', () => {
    expect(TAG_LABELS).toEqual({ main_lift: 'Principal', secondary: 'Secundario', accessory: 'Accesorio', isolation: 'Aislamiento', conditioning: 'Acondicionamiento' });
  });
  it('el botón de inicio de cada plantilla dice «Iniciar» (el nombre ya está al lado), sin repetir «plantilla»', () => {
    const src = fs.readFileSync('src/components/routines/TemplatesAccordion.jsx', 'utf8');
    expect(src).toContain('title="Iniciar"');
    expect(src).not.toMatch(/title="Iniciar [a-zá-ú]+"/i);
  });
});
