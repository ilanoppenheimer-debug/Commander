// Zona 5: limpiar lo pegado antes de parsear. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { cleanRoutineText } from '../src/utils/routineImport/cleanText.js';
import { parseRoutineMarkdown } from '../src/utils/routineImport/parser.js';
import { readRoutine } from '../src/utils/routineImport/flow.js';
import { routineMd, exBlock } from './fixtures/builders.js';

const fila = ['top', '100', '5', '8', '180s'];
const ex = (name, extra = []) => exBlock({ name, bullets: ['equipo: barbell', 'descanso: 90s', ...extra], rows: [fila] });
const limpia = routineMd({ header: 'nombre: LEGS\nfecha: 2026-11-30\nfoco: Fuerza', exercises: [ex('Sentadilla'), ex('Press Banca')] });
const sinMarcas = (r) => { const { id, importedAt, ...rest } = r.routine; return [r.success, r.warnings, JSON.parse(JSON.stringify(rest, (k, v) => (k === 'id' ? undefined : v)))]; };
const leida = (t) => sinMarcas(parseRoutineMarkdown(cleanRoutineText(t)));
const esperada = sinMarcas(parseRoutineMarkdown(limpia));

describe('cleanRoutineText', () => {
  it('una rutina limpia no cambia ni un carácter', () => {
    for (const t of [limpia, `${limpia}\n`, `${limpia}\n\n## Notas de cierre\nSeparador:\n---\nfin`, limpia.replace('# EJERCICIO: Press', '```\ncódigo\n```\n\n# EJERCICIO: Press')]) expect(cleanRoutineText(t)).toBe(t);
  });

  it.each([
    ['línea en blanco antes', `\n\n${limpia}`],
    ['BOM', `\uFEFF${limpia}`],
    ['CRLF', limpia.replace(/\n/g, '\r\n')],
    ['CR', limpia.replace(/\n/g, '\r')],
    ['una frase antes', `Aquí va:\n${limpia}`],
    ['cerca ```yaml', `\`\`\`yaml\n${limpia}\n\`\`\``],
    ['cerca ```markdown con frase antes y después', `Aquí va:\n\n\`\`\`markdown\n${limpia}\n\`\`\`\n¡Éxito!`],
    ['cerca de cuatro con una de tres adentro', `\`\`\`\`md\n${limpia}\n\`\`\`\``],
    ['cerca solo alrededor del encabezado', `\`\`\`yaml\n${limpia.replace('\n---\n', '\n---\n```\n')}`],
    ['una línea horizontal antes', `Va la rutina\n---\nOjo con la técnica\n\n${limpia}`],
  ])('%s: se lee igual que la limpia', (_, t) => {
    expect(leida(t)).toEqual(esperada);
  });

  it('sin apertura, una cerca final no se toca', () => {
    expect(cleanRoutineText(`Aquí va:\n${limpia}\n\`\`\``)).toBe(`${limpia}\n\`\`\``);
  });

  it('sin un bloque con «nombre:» el texto pasa sin cambios', () => {
    for (const t of ['hola', '\r\n---\r\nfoco: x\r\n---\r\n', limpia.replace('nombre: LEGS', 'titulo: LEGS'), '', 'nombre: LEGS']) expect(cleanRoutineText(t)).toBe(t);
  });

  it('readRoutine la usa', async () => {
    const r = await readRoutine(`Aquí va:\r\n\`\`\`markdown\r\n${limpia.replace(/\n/g, '\r\n')}\r\n\`\`\``);
    expect(r.ok).toBe(true);
    expect(r.parsed.exercises.map((e) => e.name)).toEqual(['Sentadilla', 'Press Banca']);
  });
});
