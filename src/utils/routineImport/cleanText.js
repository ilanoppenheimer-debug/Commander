// Zona 5: lo que se pega desde un chat trae cosas alrededor (línea en blanco, BOM, CRLF, «Aquí va:», cercas ```), y el parser
// exige que el texto empiece en «---». Esto recorta ANTES de parsear; el parser no cambia. PURO.
const DELIMITER = /^---[ \t]*$/;
const FENCE = /^[ \t]*(`{3,}|~{3,})[ \t]*[\w-]*[ \t]*$/;

// Devuelve la rutina desde el primer bloque «---» que tenga «nombre:». Si no hay ninguno, el texto sin cambios.
export const cleanRoutineText = (text) => {
  if (typeof text !== 'string') return text;
  const lines = text.replace(/\uFEFF/g, '').replace(/\r\n?/g, '\n').split('\n');
  const marks = lines.flatMap((l, i) => (DELIMITER.test(l) ? [i] : []));
  const at = marks.findIndex((start, k) => k + 1 < marks.length && lines.slice(start + 1, marks[k + 1]).some((l) => /^nombre[ \t]*:/.test(l)));
  if (at < 0) return text;
  const start = marks[at];
  let body = lines.slice(start);

  // La cerca de cierre se quita solo si antes de la rutina quedó una abierta.
  const fences = lines.slice(0, start).flatMap((l) => l.match(FENCE)?.[1] ?? []);
  if (fences.length % 2 === 1) {
    const open = fences[fences.length - 1];
    const closing = new RegExp(`^[ \\t]*${open[0]}{${open.length},}[ \\t]*$`);
    const lastExercise = body.reduce((last, l, i) => (l.startsWith('# EJERCICIO:') ? i : last), -1);
    const end = body.findIndex((l, i) => i > lastExercise && closing.test(l));
    if (end >= 0) body = [...body.slice(0, end), '']; // lo que venga después ya no es la rutina
    else {
      const only = body.findIndex((l) => closing.test(l)); // la cerca envolvía solo el encabezado
      if (only >= 0) body = body.filter((_, i) => i !== only);
    }
  }
  return body.join('\n');
};
