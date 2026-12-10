// Guarda de textos de UI (español de Chile, tuteo): ningún texto de `src/` usa voseo ni «(s)» para el plural.
// Mira solo cadenas y texto JSX (no comentarios ni nombres de variables). Si un texto legítimo se marca por error, se agrega a LEGIT.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { plural, pluralWord } from '../src/utils/plural.js';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
const FILES = walk('src').filter((f) => !/exerciseDictionary|taxonomy|exerciseFamilies/.test(f));

const noComments = (l) => l.replace(/\{\/\*.*?\*\/\}/g, '').replace(/\/\*.*?\*\//g, '').replace(/(?<![:'"`\\])\/\/.*$/, '');
// Cadenas entre comillas y texto JSX de una línea.
const textsOf = (line) => {
  const out = [];
  for (const m of line.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) out.push(m[2].replace(/\$\{[^}]*\}/g, ' '));   // sin las interpolaciones ${…}
  const jsx = [];
  for (const m of line.matchAll(/>([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)</g)) jsx.push(m[1]);
  for (const m of line.matchAll(/\}([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)</g)) jsx.push(m[1]);
  for (const m of line.matchAll(/>([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)\{/g)) jsx.push(m[1]);
  for (const t of jsx) if (!/[=?&|;]|=>/.test(t)) out.push(t);   // el JSX con operadores de JS es código, no texto
  return out;
};

// Voseo presente («tenés», «podés», «guardás», «elegís»…), pronombres y adverbios rioplatenses, e imperativos voseados con o sin pronombre.
const VOSEO_PRESENTE = /(?<![\wÁ-úñ])(tenés|podés|querés|sabés|hacés|pedís|elegís|borrás|tocás|guardás|escribís|usás|decís|sentís|empezás|terminás|cerrás|agregás|cambiás|completás|marcás|activás|reiniciás|volvés|salís|importás|exportás|descargás|restaurás|generás|creás|eliminás|abrís|subís|ponés|sacás|mandás|enviás|cargás|armás|editás|anotás|vos|acá|ahorita|che)(?![\wÁ-úñ])/i;
const IMPERATIVO_VOSEO = /(?<![\wÁ-úñ])(generá|renombrá|escribí|tocá|elegí|mirá|dejá|hacé|revisá|guardá|descargá|restaurá|esperá|intentá|probá|seleccioná|agregá|cerrá|volvé|conectá|reconectá|activá|pegá|copiá|ingresá|completá|marcá|cambiá|borrá|eliminá|creá|abrí|subí|bajá|confirmá|cancelá|ordená|buscá|usá|poné|sacá|mandá|enviá|importá|exportá|cargá|pedí|decime|avisame|fijate|acordate|tomá|andá|pasá|salí|entrá|empezá|terminá|armá|editá|anotá|arrastrá|necesitá|iniciá|aprendé|escuchá|apretá|presioná|seguí|tené|sé|podé|querí|terminala|descartala|pegalo|guardalo|dejalo|hacelo|probalo|revisalo)(?![\wÁ-úñ])/i;
// Plural con paréntesis: «serie(s)», «ejercicio(s)», «sesión(es)».
const PLURAL_PARENTESIS = /[A-Za-zÁ-úñ]{3,}\((s|es)\)/;
// Voz impersonal y corta («No se pudo…»): sin primera persona del verbo («No pude…», «No cambié nada», «Detectamos…»).
const PRIMERA_PERSONA = /(?<![\wÁ-úñ])(no pude|pude|cambié|encontré|detectamos|no recibimos|no encontramos)(?![\wÁ-úñ])/i;
// Legítimos que el patrón puede confundir (ninguno hoy).
const LEGIT = ['Cambié variante por equipo'];   // chip de nota: se guarda como dato y viaja al reporte (no se toca)

const scan = (re) => {
  const bad = [];
  for (const f of FILES) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((raw, i) => {
      const line = noComments(raw);
      for (const t of textsOf(line)) if (re.test(t) && !LEGIT.some((l) => t.includes(l))) bad.push(`${f}:${i + 1}: ${t.trim().slice(0, 100)}`);
    });
  }
  return bad;
};

describe('textos de UI: tuteo y plurales', () => {
  it('sin voseo en el presente (tenés, podés, guardás…) ni «acá»', () => { expect(scan(VOSEO_PRESENTE)).toEqual([]); });
  it('sin imperativos voseados (Generá, Tocá, Pegá, Terminala…)', () => { expect(scan(IMPERATIVO_VOSEO)).toEqual([]); });
  it('sin «(s)» / «(es)» para el plural: se usa plural()', () => { expect(scan(PLURAL_PARENTESIS)).toEqual([]); });
  it('voz impersonal: sin «No pude…», «No cambié nada», «Detectamos…»', () => { expect(scan(PRIMERA_PERSONA)).toEqual([]); });
  it('la guarda funciona: detecta voseo, imperativos y paréntesis en ejemplos', () => {
    for (const t of ['Si guardás ahora', 'No tenés bloques', 'Hacé click', 'Tocá aquí', 'Pegalo acá', 'Terminala antes', 'No pude leer', 'No cambié nada', '2 set(s)', 'ejercicio(s) sin decisión']) {
      expect(VOSEO_PRESENTE.test(t) || IMPERATIVO_VOSEO.test(t) || PLURAL_PARENTESIS.test(t) || PRIMERA_PERSONA.test(t), t).toBe(true);
    }
    for (const t of ['Si guardas ahora', 'No tienes bloques', 'Haz clic', 'Toca aquí', 'Pégalo aquí', 'Termínala antes', '2 series', 'Se archivará la plantilla', 'No se pudo leer', 'No se cambió nada']) {
      expect(VOSEO_PRESENTE.test(t) || IMPERATIVO_VOSEO.test(t) || PLURAL_PARENTESIS.test(t), t).toBe(false);
    }
  });
});

describe('plural()', () => {
  it('singular y plural con la regla del español', () => {
    expect(plural(1, 'serie')).toBe('1 serie'); expect(plural(0, 'serie')).toBe('0 series'); expect(plural(2, 'serie')).toBe('2 series');
    expect(plural(1, 'sesión')).toBe('1 sesión'); expect(plural(3, 'sesión')).toBe('3 sesiones');
    expect(plural(2, 'ejercicio')).toBe('2 ejercicios'); expect(plural(2, 'plantilla')).toBe('2 plantillas');
    expect(plural(2, 'aviso')).toBe('2 avisos'); expect(plural(2, 'vez')).toBe('2 veces'); expect(plural(2, 'mes')).toBe('2 meses');
  });
  it('plural irregular explícito y pluralWord', () => {
    expect(plural(2, 'lunes', 'lunes')).toBe('2 lunes');
    expect(pluralWord(1, 'hallazgo')).toBe('hallazgo'); expect(pluralWord(5, 'hallazgo')).toBe('hallazgos');
    expect(plural('1', 'serie')).toBe('1 serie');
  });
});
