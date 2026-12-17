// Barlow Condensed 800 autoalojada: el archivo, el @font-face, el preload, la licencia y el token de Tailwind van de la mano.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import tw from '../tailwind.config.js';

const FILE = 'public/fonts/barlow-condensed-800-es.woff2';
const read = (p) => fs.readFileSync(p, 'utf8');

describe('Barlow Condensed 800 autoalojada', () => {
  it('el woff2 existe, es un woff2 y pesa menos de 20 KB', () => {
    const b = fs.readFileSync(FILE);
    expect(b.subarray(0, 4).toString('latin1')).toBe('wOF2');
    expect(b.length).toBeLessThan(20 * 1024);
  });
  it('@font-face: peso 800, font-display swap y la URL del archivo', () => {
    const css = read('src/index.css');
    const face = css.match(/@font-face\s*\{[^}]*\}/)?.[0] ?? '';
    expect(face).toMatch(/font-family:\s*'Barlow Condensed'/);
    expect(face).toMatch(/font-weight:\s*800/);
    expect(face).toMatch(/font-display:\s*swap/);
    expect(face).toContain(`url('/${FILE.replace('public/', '')}')`);
  });
  it('index.html precarga el mismo archivo (as=font, type woff2, crossorigin)', () => {
    const html = read('index.html');
    const tag = html.match(/<link[^>]*rel="preload"[^>]*>/)?.[0] ?? '';
    expect(tag).toContain(`href="/${FILE.replace('public/', '')}"`);
    expect(tag).toMatch(/as="font"/); expect(tag).toMatch(/type="font\/woff2"/); expect(tag).toMatch(/crossorigin/);
  });
  it('la licencia OFL va junto al archivo', () => {
    expect(read('public/fonts/barlow-condensed-OFL.txt')).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/);
  });
  it('token de Tailwind font-cond con la fuente primero y fallbacks; el texto corrido sigue en system-ui', () => {
    const fam = tw.theme.extend.fontFamily.cond;
    expect(fam[0]).toBe("'Barlow Condensed'"); expect(fam).toContain('system-ui');
    expect(read('index.html')).toMatch(/font-family:system-ui/);
    expect(tw.theme.extend.fontFamily.sans).toBeUndefined();
  });
});
