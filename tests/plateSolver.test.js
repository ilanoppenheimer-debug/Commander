// Zona 10 (PLAN §2 y §7): el solver contra fuerza bruta, y el dibujo de siempre sin cambios donde ya había uno. Datos al azar con semilla fija.
import { describe, it, expect } from 'vitest';
import { solveSide, nearestLoads } from '../src/utils/plateSolver.js';
import { platesPerSide } from '../src/utils/plateDrawing.js';
import { platesForLoad } from '../src/utils/lastre.js';
import { calculatePlates } from '../src/utils/plateMath.js';

let semilla = 7;
const azar = (n) => { semilla = (semilla * 16807) % 2147483647; return semilla % n; };
const DISCOS = [25, 20, 15, 10, 5, 2.5, 2, 1.5, 1.25, 1, 0.5, 0.25, 45, 35];
const inventario = () => Object.fromEntries(Array.from({ length: 1 + azar(5) }, () => [DISCOS[azar(DISCOS.length)], azar(7)]));
const c = (v) => Math.round(v * 100);

// Todas las formas de llenar un lado: cada disco de 0 a sus pares.
const todas = (inv) => Object.entries(inv).map(([p, n]) => [Number(p), Math.floor(n / 2)]).reduce(
  (acc, [p, pares]) => acc.flatMap((l) => Array.from({ length: pares + 1 }, (_, k) => [...l, ...Array(k).fill(p)])), [[]],
);
const suma = (l) => l.reduce((n, p) => n + c(p), 0);
const orden = (l) => [...l].sort((a, b) => b - a);
// Menos discos; a igualdad, la que tenga el disco más grande.
const mejor = (a, b) => a.length - b.length || (orden(a).map(c).join() === orden(b).map(c).join() ? 0 : orden(a).find((p, i) => p !== orden(b)[i]) > orden(b)[orden(a).findIndex((p, i) => p !== orden(b)[i])] ? -1 : 1);

// La cuenta de antes de la Zona 10, tal como estaba en platesPerSide.
const antes = (w, bar, inv) => {
  if (!(w > 0) || w < bar) return null;
  if (w === bar) return [];
  const total = calculatePlates(w, bar, inv);
  const side = Object.keys(total).map(Number).sort((a, b) => b - a).flatMap((p) => Array(total[p] / 2).fill(p));
  return Math.abs(bar + 2 * side.reduce((n, p) => n + p, 0) - w) < 1e-6 ? side : null;
};

describe('solveSide contra fuerza bruta (2000 casos)', () => {
  it('encuentra toda combinación exacta, sin pasarse del inventario; donde antes daba exacto, igual', () => {
    let nuevos = 0;
    for (let i = 0; i < 2000; i++) {
      const inv = inventario(); const bar = [0, 15, 20, 30][azar(4)];
      const formas = todas(inv);
      // la mitad de las veces un peso que seguro se arma
      const w = azar(2) ? bar + (2 * suma(formas[azar(formas.length)])) / 100 : bar + azar(800) / 4;
      const exactas = formas.filter((l) => bar + (2 * suma(l)) / 100 === w);
      const r = solveSide(w, bar, inv);
      if (!exactas.length) { expect(r).toBeNull(); continue; }
      expect(r, JSON.stringify({ inv, bar, w })).not.toBeNull();
      expect(bar + (2 * suma(r)) / 100).toBe(w);
      expect(r).toEqual(orden(r));
      for (const p of r) expect(r.filter((x) => x === p).length).toBeLessThanOrEqual(Math.floor(inv[p] / 2));
      const viejo = antes(w, bar, inv);
      if (viejo) expect(r).toEqual(viejo);
      else { nuevos++; expect(orden(r)).toEqual(orden(exactas.sort(mejor)[0])); }
    }
    expect(nuevos).toBeGreaterThan(20);
  });
  it('el caso del plan: 80 kg con 25·20·10 se arma con 20 · 10', () => {
    expect(solveSide(80, 20, { 25: 2, 20: 4, 10: 4 })).toEqual([20, 10]);
    expect(antes(80, 20, { 25: 2, 20: 4, 10: 4 })).toBeNull();
  });
  it('no se traba con 12 discos y muchos pares', () => {
    const inv = Object.fromEntries(DISCOS.slice(0, 12).map((p) => [p, 40]));
    const t0 = Date.now();
    for (let w = 20; w <= 620; w += 7.5) solveSide(w, 20, inv);
    nearestLoads(99999, 20, inv);
    expect(Date.now() - t0).toBeLessThan(3000);
  });
});

describe('nearestLoads: de verdad los más cercanos (1500 casos)', () => {
  it('por abajo y por arriba', () => {
    for (let i = 0; i < 1500; i++) {
      const inv = inventario(); const bar = [0, 20, 30][azar(3)]; const w = azar(900) / 4;
      const totales = [...new Set(todas(inv).map((l) => bar + (2 * suma(l)) / 100))].sort((a, b) => a - b);
      expect(nearestLoads(w, bar, inv), JSON.stringify({ inv, bar, w })).toEqual({
        abajo: totales.filter((t) => t < w).at(-1) ?? null, arriba: totales.find((t) => t > w) ?? null,
      });
    }
  });
  it('bajo el peso de la barra, la barra sola', () => {
    expect(nearestLoads(10, 20, { 25: 4 })).toEqual({ abajo: null, arriba: 20 });
  });
});

describe('dibujo de la sesión, lastre y landmine: donde había dibujo sale idéntico (2000 casos)', () => {
  it('platesPerSide y platesForLoad', () => {
    let con = 0;
    for (let i = 0; i < 2000; i++) {
      const inv = inventario(); const bar = [0, 15, 20][azar(3)]; const formas = todas(inv);
      const w = azar(2) ? bar + (2 * suma(formas[azar(formas.length)])) / 100 : bar + azar(600) / 4;
      const viejo = antes(w, bar, inv);
      if (viejo) { con++; expect(platesPerSide({ weight: w, barWeight: bar, inventory: inv })).toEqual(viejo); }
      const load = azar(400) / 4;
      const doble = Object.fromEntries(Object.entries(inv).map(([p, n]) => [p, n * 2]));
      const viejoLastre = load > 0 ? antes(load * 2, 0, doble) : null;
      if (viejoLastre) expect(platesForLoad({ load, inventory: inv })).toEqual(viejoLastre);
    }
    expect(con).toBeGreaterThan(100);
  });
});
