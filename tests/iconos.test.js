// Los íconos de la app (docs/design/zona8-ahora/PLAN.md, sección 3b): existen, son PNG enteros, miden lo que dicen y la figura
// cabe en la zona segura de los recortables. Se leen los bytes, sin dependencias.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync, crc32 } from 'node:zlib';

const PUBLIC = join(__dirname, '../public');
const leer = (ruta) => readFileSync(join(PUBLIC, ruta.replace(/^\//, '')));
const manifest = JSON.parse(leer('site.webmanifest'));
const html = readFileSync(join(__dirname, '../index.html'), 'utf8');

/** PNG → { ancho, alto, pixel(x, y) }. Falla si está vacío, cortado o con un bloque dañado. 8 bits, sin entrelazar. */
const png = (b) => {
  expect(b.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const trozos = [];
  for (let i = 8; i < b.length;) {
    const largo = b.readUInt32BE(i);
    const cuerpo = b.subarray(i + 4, i + 8 + largo);
    expect(crc32(cuerpo)).toBe(b.readUInt32BE(i + 8 + largo));
    trozos.push([cuerpo.subarray(0, 4).toString('latin1'), cuerpo.subarray(4)]);
    i += 12 + largo;
  }
  expect(trozos.at(-1)[0]).toBe('IEND');
  const ihdr = trozos[0][1];
  const [ancho, alto] = [ihdr.readUInt32BE(0), ihdr.readUInt32BE(4)];
  expect([ihdr[8], ihdr[12]]).toEqual([8, 0]);
  const n = { 2: 3, 6: 4 }[ihdr[9]]; // RGB o RGBA
  const crudo = inflateSync(Buffer.concat(trozos.filter(([t]) => t === 'IDAT').map(([, d]) => d)));
  const fila = ancho * n;
  expect(crudo.length).toBe((fila + 1) * alto);
  const px = Buffer.alloc(fila * alto);
  const paeth = (a, c, d) => { const p = a + c - d; const [pa, pc, pd] = [Math.abs(p - a), Math.abs(p - c), Math.abs(p - d)]; return pa <= pc && pa <= pd ? a : pc <= pd ? c : d; };
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (fila + 1)];
    for (let x = 0; x < fila; x++) {
      const izq = x >= n ? px[y * fila + x - n] : 0;
      const arr = y ? px[(y - 1) * fila + x] : 0;
      const diag = y && x >= n ? px[(y - 1) * fila + x - n] : 0;
      px[y * fila + x] = crudo[y * (fila + 1) + 1 + x] + [0, izq, arr, (izq + arr) >> 1, paeth(izq, arr, diag)][filtro];
    }
  }
  return { ancho, alto, pixel: (x, y) => [...px.subarray(y * fila + x * n, y * fila + x * n + n)] };
};

const VOLT = [200, 240, 49];

describe('íconos de la app', () => {
  it('las franjas de la app instalada usan el fondo del diseño nuevo (vale para los dos), y sigue sin id', () => {
    expect([manifest.theme_color, manifest.background_color, manifest.id]).toEqual(['#101215', '#101215', undefined]);
  });

  it('cada ícono del manifest existe, es un PNG entero y mide lo que dice', () => {
    expect(manifest.icons).toHaveLength(4);
    for (const { src, sizes, type } of manifest.icons) {
      const { ancho, alto } = png(leer(src));
      expect(`${ancho}x${alto}`, src).toBe(sizes);
      expect(type, src).toBe('image/png');
    }
  });

  it('la identidad de la app instalada no cambia', () => {
    const { name, short_name: corto, start_url: inicio, scope, id } = manifest;
    expect({ name, corto, inicio, scope, id }).toEqual({ name: 'Iron Commander', corto: 'Iron Cmdr', inicio: '/', scope: '/', id: undefined });
  });

  it('recortables y Apple: volt hasta los bordes y la figura dentro del círculo seguro (radio 40 %)', () => {
    const rutas = [...manifest.icons.map((i) => i.src), '/apple-touch-icon.png'];
    for (const ruta of rutas) {
      const { ancho, pixel } = png(leer(ruta));
      for (const [x, y] of [[0, 0], [ancho - 1, 0], [0, ancho - 1], [ancho - 1, ancho - 1]]) expect(pixel(x, y).slice(0, 3), ruta).toEqual(VOLT);
      let radio = 0; let figura = 0;
      for (let y = 0; y < ancho; y++) for (let x = 0; x < ancho; x++) {
        if (pixel(x, y)[1] >= 160) continue;
        figura += 1;
        radio = Math.max(radio, Math.hypot(x + 0.5 - ancho / 2, y + 0.5 - ancho / 2) / ancho);
      }
      expect(figura / (ancho * ancho), ruta).toBeGreaterThan(0.1); // hay figura
      expect(radio, ruta).toBeLessThanOrEqual(0.4);
    }
  });

  it('los de la página existen y miden lo que toca', () => {
    for (const ruta of [...html.matchAll(/rel="(?:shortcut icon|icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map((m) => m[1])) expect(leer(ruta).length, ruta).toBeGreaterThan(0);
    expect(png(leer('/favicon-96x96.png')).ancho).toBe(96);
    expect(png(leer('/apple-touch-icon.png')).ancho).toBe(180);
    const ico = leer('/favicon.ico');
    expect([ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([1, 3]);
    expect([0, 1, 2].map((i) => ico[6 + 16 * i])).toEqual([48, 32, 16]);
    expect(leer('/favicon.svg').toString()).toBe(readFileSync(join(__dirname, '../docs/design/zona8-ahora/logo.svg'), 'utf8'));
  });
});
