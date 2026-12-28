// Combinaciones de discos con un inventario limitado (Zona 10, docs/design/zona10-calculadora/PLAN.md §2). Sumas en centésimas enteras.
// Inventario como el de Equipo: { disco: cantidad total }; se usan pares. `Infinity` = de sobra (la calculadora). `calculatePlates` no cambia (la portada usa su resultado aproximado).
import { calculatePlates } from './plateMath';

const cent = (v) => Math.round(Number(v) * 100);
const mcd = (a, b) => (b ? mcd(b, a % b) : a);

// Discos usables, del más chico al más grande: { plate, c (centésimas), pairs }.
const usables = (inventory) => Object.entries(inventory || {})
  .map(([p, n]) => ({ plate: Number(p), c: cent(p), pairs: Math.floor(Number(n) / 2) }))
  .filter((d) => d.c > 0 && d.pairs > 0)
  .sort((a, b) => a.c - b.c);

// Menos discos; a igualdad, la que tenga más del disco más grande. `meta` en unidades de `paso`.
// Cada disco se recorre una sola vez (cola monótona por resto): el tiempo no depende de cuántos pares haya, ni siquiera si son infinitos.
function menosDiscos(discos, meta, paso) {
  let mejor = new Array(meta + 1).fill(Infinity);
  mejor[0] = 0;
  const usados = [];
  const cola = new Int32Array(meta + 1); // posiciones j de un mismo resto, con `mejor[r + j·w] − j` creciente
  for (const d of discos) { // de chico a grande: en empate gana el que usa más del último (el más grande)
    const w = d.c / paso;
    const next = mejor.slice();
    const k = new Int32Array(meta + 1);
    for (let r = 0; r < w && r <= meta; r++) {
      const valor = (j) => mejor[r + j * w] - j;
      let ini = 0; let fin = 0;
      for (let q = 0; r + q * w <= meta; q++) {
        if (valor(q) < Infinity) {
          while (fin > ini && valor(cola[fin - 1]) > valor(q)) fin--; // a igualdad queda la anterior: más discos de este
          cola[fin++] = q;
        }
        if (fin > ini && q - cola[ini] > d.pairs) ini++;
        if (fin === ini) continue;
        const s = r + q * w;
        next[s] = valor(cola[ini]) + q;
        k[s] = q - cola[ini];
      }
    }
    mejor = next;
    usados.push(k);
  }
  if (mejor[meta] === Infinity) return null;
  const side = [];
  let s = meta;
  for (let i = discos.length - 1; i >= 0; i--) {
    const n = usados[i][s];
    for (let j = 0; j < n; j++) side.push(discos[i].plate);
    s -= n * (discos[i].c / paso);
  }
  return side;
}

/** Discos por lado (del más grande al más chico) que suman exacto, o null. Si la cuenta de siempre da exacto, es esa. */
export function solveSide(targetWeight, barWeight, inventory) {
  const resto = cent(targetWeight) - cent(barWeight);
  if (!(resto >= 0) || resto % 2 !== 0) return null;
  const lado = resto / 2;
  if (lado === 0) return [];

  const hoy = calculatePlates(Number(targetWeight), Number(barWeight), inventory);
  const deHoy = Object.keys(hoy).map(Number).sort((a, b) => b - a).flatMap((p) => Array(hoy[p] / 2).fill(p));
  if (deHoy.reduce((n, p) => n + cent(p), 0) === lado) return deHoy;

  const discos = usables(inventory);
  if (!discos.length) return null;
  const paso = discos.reduce((g, d) => mcd(g, d.c), 0);
  const tope = discos.reduce((n, d) => n + d.c * d.pairs, 0);
  if (lado % paso !== 0 || lado > tope) return null;
  return menosDiscos(discos, lado / paso, paso);
}

/** Los pesos que sí se arman, más cercanos por abajo y por arriba de `targetWeight` (null si no hay). La barra sola cuenta. */
export function nearestLoads(targetWeight, barWeight, inventory) {
  const t = cent(targetWeight); const bar = cent(barWeight);
  const discos = usables(inventory);
  const paso = discos.reduce((g, d) => mcd(g, d.c), 0) || 1;
  const tope = discos.reduce((n, d) => n + d.c * d.pairs, 0);
  const mayor = discos.length ? discos[discos.length - 1].c : 0;
  const hasta = Math.floor(Math.min(tope, Math.max(0, (t - bar) / 2) + mayor) / paso);
  const hay = new Uint8Array(hasta + 1);
  hay[0] = 1;
  for (const d of discos) {
    const w = d.c / paso;
    const veces = new Int32Array(hasta + 1); // cuántos de este disco lleva la suma ya alcanzada
    for (let s = w; s <= hasta; s++) {
      if (!hay[s] && hay[s - w] && veces[s - w] < d.pairs) { hay[s] = 1; veces[s] = veces[s - w] + 1; }
    }
  }
  let abajo = null; let arriba = null;
  for (let s = 0; s <= hasta; s++) {
    if (!hay[s]) continue;
    const total = bar + 2 * s * paso;
    if (total < t) abajo = total / 100;
    else if (total > t) { arriba = total / 100; break; }
  }
  return { abajo, arriba };
}
