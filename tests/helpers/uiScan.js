// Escáner compartido de textos de UI para uiCopy.test.js y uiVocab.test.js. Recorre `src/` y entrega, por línea, los textos que ve el usuario:
//  · cadenas entre comillas ('…', "…", `…`), incluidos atributos (title, aria-label, placeholder, label…);
//  · texto JSX entre etiquetas en la misma línea (`>…<`, `}…<`, `>…{`);
//  · texto JSX en LÍNEA PROPIA (el párrafo que se parte en varias líneas), que antes no se miraba.
// No mira comentarios. Los textos que viajan en exportaciones o se guardan como dato se excluyen por archivo en cada test.
import fs from 'fs';
import path from 'path';

export const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));

export const noComments = (l) => l.replace(/\{\/\*.*?\*\/\}/g, '').replace(/\/\*.*?\*\//g, '').replace(/(?<![:'"`\\])\/\/.*$/, '');

// Línea que es solo texto JSX: sin código (llaves, operadores, comillas, punto y coma) y que empieza con letra o signo de apertura.
const SOLO_TEXTO = /^[A-Za-zÁ-úñ¿¡(«][^<>{}=;"'`\[\]\\|&]*[A-Za-zÁ-úñ0-9.:!?)»…]$/;
const esTextoJsxSuelto = (raw, file) => {
  if (!file.endsWith('.jsx')) return false;
  const t = raw.trim();
  if (t.length < 4 || /^(\*|\/\/|import|export|const|let|var|return|function|if|else|case|default|for|while|await|throw|try|catch)\b/.test(t)) return false;
  if (/=>|\?\./.test(t)) return false;
  const interp = /\{[^{}?:=&|]*\}/.test(t);                   // «Serie {n}»: texto con una interpolación simple
  const sin = t.replace(/\{[^{}?:=&|]*\}/g, ' ').replace(/\s+/g, ' ').trim();
  if (!SOLO_TEXTO.test(sin)) return false;
  return /[A-Za-zÁ-úñ]{2,} [A-Za-zÁ-úñ]{2,}/.test(sin) || (interp && /[A-Za-zÁ-úñ]{3,}/.test(sin));   // una frase (≥2 palabras), o una palabra con interpolación
};

export const textsOf = (line, file = '') => {
  const out = [];
  for (const m of line.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) out.push(m[2].replace(/\$\{[^}]*\}/g, ' '));
  const jsx = [];
  for (const m of line.matchAll(/>([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)</g)) jsx.push(m[1]);
  for (const m of line.matchAll(/\}([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)</g)) jsx.push(m[1]);
  for (const m of line.matchAll(/>([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)\{/g)) jsx.push(m[1]);
  if (file.endsWith('.jsx')) for (const m of line.matchAll(/(?<![=\-])>\s*([^<>{}]*[A-Za-zÁ-úñ][^<>{}]*)$/g)) jsx.push(m[1]);   // texto tras una etiqueta que sigue en la línea siguiente: `<Play /> Iniciar`
  for (const t of jsx) if (!/[=?&|;]|=>/.test(t)) out.push(t);
  if (esTextoJsxSuelto(line, file)) out.push(line.trim());
  return out;
};

// Recorre los archivos y devuelve «archivo:línea: texto» por cada texto que cumple `test(texto)`.
export const scanFiles = (files, test, { skipLine = () => false } = {}) => {
  const bad = [];
  for (const f of files) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((raw, i) => {
      if (skipLine(raw)) return;
      for (const t of textsOf(noComments(raw), f)) if (test(t)) bad.push(`${f}:${i + 1}: ${t.trim().slice(0, 100)}`);
    });
  }
  return bad;
};
