// Referencia: docs/IRON_COMMANDER_VOCABULARIO_UI.md (v1.1). Esta guarda hace cumplir sus términos en `src/`.
// Guarda de vocabulario de UI: un solo término por concepto (serie, tipo, respaldo, sesión). Mira cadenas y texto JSX de `src/`
// (no comentarios). Quedan fuera los textos que viajan en exportaciones o se guardan como dato, y la jerga de gym en inglés.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import { walk, scanFiles, textsOf, noComments as noCommentsLine } from './helpers/uiScan.js';
import { TAG_LABELS } from '../src/constants/blockTemplates.js';

// Exportados (0 diff), dato guardado (chips de nota) y catálogos de ejercicios / tipos de serie.
const EXCLUIDOS = /exerciseDictionary|taxonomy|exerciseFamilies|exerciseMatching|sessionExport|blockReport|contextGenerator|exerciseExport|exerciseTimeReport|exerciseHistoryLines|NoteModal|useNota|SessionExportModal|gymConstants|migrations?[\\/]|[\\/]services[\\/]strongImporter[\\/]/;
const FILES = walk('src').filter((f) => !EXCLUIDOS.test(f));

const W = (s) => `(?<![\\wÁ-úñ-])(?:${s})(?![\\wÁ-úñ-])`;
const SET = new RegExp(W('sets?'), 'i');                       // «serie», salvo los tipos (top set, back-off set, drop set…)
const MISION = new RegExp(W('misión|misiones|registro'), 'i');  // «sesión»
const TAG = new RegExp(W('tags?|etiquetas?'), 'i');             // «tipo»
const BACKUP = new RegExp(W('backups?|auto-backups?'), 'i');    // «respaldo»
const INICIAR = new RegExp(W('comenzar|empezar'), 'i');         // un solo verbo para arrancar una sesión: «Iniciar»
const PROVEEDOR = new RegExp(W('claude'), 'i');                  // neutral respecto del proveedor del Coach: «Coach» o nada (vocabulario v1.2)
const AJUSTES = /Ajustes\s*(›|>|→)\s*Backups/;                  // la pestaña es «Datos»
// Jerga de gym en inglés que sí se queda (tipos de serie y nombres propios del catálogo).
const LEGIT = ['top set', 'back-off set', 'drop set', 'warmup set', 'working set', 'Top Set', 'Back-off set', 'Drop set', 'GIANT SET', 'Iron Commander Backups'];
// Identificadores y nombres de archivo que aparecen entre comillas pero no son texto de UI.
const ID = /^[a-z][\w.\-/:@#]*$/;   // identificadores en minúscula (claves, rutas, nombres de archivo); «SET» o «Set» en pantalla sí se revisan

// Mayúsculas de título («Guardar Cambios», «Mis Plantillas»): en la UI solo va mayúscula en la primera palabra (sentence case).
// Se quitan antes los nombres propios y TRES NOMBRES POR DEFECTO que NO se cambian a propósito: «Entrenamiento Libre», «Nueva Plantilla»
// y «Sin Nombre». Se guardan como dato (nombre de la sesión o plantilla nueva) y se comparan por nombre normalizado
// (utils/routineNaming.js: unicidad, dedupe, import, restaurar de la Papelera). Cambiar su forma mezclaría registros viejos y nuevos.
const TITLE_CASE = /(?<![\wÁ-úñ])[A-ZÁ-Ú][a-zá-úñ]{2,} [A-ZÁ-Ú][a-zá-úñ]{2,}/;
const PROPIOS = /Google Drive|Iron Commander|Iron Cmdr|Strong|Drive|Coach|Epley|Media Session|Toca [A-ZÁ-Ú][a-zá-úñ]+|Top Previo|Entrenamiento Libre|Nueva Plantilla|Sin Nombre|Rutina Sin Nombre|Error Report|Ej: [A-ZÁ-Ú][a-zá-úñ]+ [a-zá-úñ]+ [A-ZÁ-Ú][a-zá-úñ]+/g;
const sinPropios = (t) => t.replace(PROPIOS, ' ');
// Valores de datos que no deben llegar crudos a la pantalla: `{x.status}` se pinta con un mapa (blockStatusLabel).
const RAW_STATUS = /\{[\w.?]*\.(status|state)\}/;

const skipLine = (raw) => /^\s*(\*|\/\/)/.test(raw) || /\b(logger|console)\./.test(raw) || /not in backup/.test(raw);   // comentarios y logs: no son UI
const scan = (re) => scanFiles(FILES, (t) => re.test(t) && !/=>|\?\.|date: Set/.test(t) && !ID.test(t.trim()) && !LEGIT.some((l) => t.includes(l)), { skipLine });

describe('vocabulario de UI', () => {
  it('«serie», no «set» (los tipos de serie conservan su nombre de gym)', () => { expect(scan(SET)).toEqual([]); });
  it('«sesión», no «Misión» ni «Registro»', () => { expect(scan(MISION)).toEqual([]); });
  it('«tipo», no «tag» ni «etiqueta»', () => { expect(scan(TAG)).toEqual([]); });
  it('«respaldo», no «backup»', () => { expect(scan(BACKUP)).toEqual([]); });
  it('«Iniciar», no «Comenzar» ni «Empezar»', () => { expect(scan(INICIAR)).toEqual([]); });
  it('neutral respecto del Coach: la UI no nombra a Claude (ni a un «Claude Project»)', () => { expect(scan(PROVEEDOR)).toEqual([]); });
  it('«Ajustes → Datos», no «Ajustes → Backups»', () => { expect(scan(AJUSTES)).toEqual([]); });
  it('mayúscula solo en la primera palabra (sentence case), salvo nombres propios', () => {
    expect(scanFiles(FILES, (t) => TITLE_CASE.test(sinPropios(t)) && !ID.test(t.trim()) && !/\\n/.test(t), { skipLine })).toEqual([]);
  });
  it('ningún estado crudo (`{x.status}`) llega a la pantalla: se muestra con un mapa', () => {
    const bad = [];
    for (const f of FILES) fs.readFileSync(f, 'utf8').split('\n').forEach((raw, i) => { if (RAW_STATUS.test(noCommentsLine(raw))) bad.push(`${f}:${i + 1}: ${raw.trim().slice(0, 100)}`); });
    expect(bad).toEqual([]);
  });
  it('la guarda funciona: detecta los términos viejos y deja pasar los nuevos', () => {
    for (const t of ['2 sets', 'Nota del set', 'Misión Completada', 'Nombre del Registro', 'Sin tag', 'Descargar backup', 'Ajustes → Backups', 'Comenzar', 'Empezar a entrenar', 'Copia y pega esto en tu Claude Project']) {
      expect([SET, MISION, TAG, BACKUP, AJUSTES, INICIAR, PROVEEDOR].some((re) => re.test(t)), t).toBe(true);
    }
    expect(TITLE_CASE.test(sinPropios('Guardar Cambios'))).toBe(true);
    expect(TITLE_CASE.test(sinPropios('Mis Plantillas'))).toBe(true);
    for (const t of ['Guardar cambios', 'Conectar con Google Drive', 'Importar de Strong', 'Entrenamiento Libre', 'Toca Reconectar']) expect(TITLE_CASE.test(sinPropios(t)), t).toBe(false);
    expect(RAW_STATUS.test('}`}>{block.status}</span>')).toBe(true);
    expect(RAW_STATUS.test('}`}>{blockStatusLabel(block.status)}</span>')).toBe(false);
    // texto JSX en líneas sueltas y atributos: el escáner los ve
    expect(textsOf('        Pegá aquí el output de tu Claude Project', 'x.jsx')).toContain('Pegá aquí el output de tu Claude Project');
    expect(textsOf('<button title="Nota del set" aria-label="Cambiar tipo de set">', 'x.jsx')).toEqual(expect.arrayContaining(['Nota del set', 'Cambiar tipo de set']));
    expect(textsOf('<input placeholder="Ej: Empuje Pesado" />', 'x.jsx')).toContain('Ej: Empuje Pesado');
    for (const t of ['2 series', 'Nota de la serie', 'Sesión completada', 'Sin tipo', 'Descargar respaldo', 'Ajustes → Datos', 'Nueva plantilla', 'Iniciar', 'Pega aquí la rutina del Coach.', 'Reset', 'setIndex']) {
      expect([SET, MISION, TAG, BACKUP, AJUSTES, INICIAR, PROVEEDOR].some((re) => re.test(t)), t).toBe(false);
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
