// Discos por lado para DIBUJAR la barra con el inventario de Equipo (`solveSide`: la cuenta de calculatePlates y, si no da exacto, otra combinación).
// null = no se puede calcular con exactitud (peso por debajo de la barra, o el inventario no alcanza para ese peso): entonces SIN dibujo.
import { solveSide } from './plateSolver';

export function platesPerSide({ weight, barWeight, inventory }) {
  const w = parseFloat(weight); const bar = parseFloat(barWeight);
  if (!(w > 0) || !(bar >= 0) || !inventory || typeof inventory !== 'object') return null;
  if (w < bar) return null;
  if (w === bar) return [];
  return solveSide(w, bar, inventory);
}

// Colores reales (kg): 25 rojo, 20 azul, 15 amarillo, 10 verde, 5 blanco; los chicos con el color de su par grande (2,5→25, 2→20, 1,5→15, 1→10, 0,5→5).
// Lo que el diseño no define (1,25 y 0,25 kg; todas las libras) va en gris, sin inventar color. Alto y ancho (px) crecen con el disco.
const COLOR = { 25: 'red', 2.5: 'red', 20: 'blue', 2: 'blue', 15: 'yellow', 1.5: 'yellow', 10: 'green', 1: 'green', 5: 'white', 0.5: 'white' };
export const plateColor = (plate, unit = 'kg') => (unit === 'kg' ? COLOR[plate] || 'grey' : 'grey');
export const plateSize = (plate, unit = 'kg') => {
  const kg = unit === 'lb' ? plate / 2.2046 : plate;
  if (kg >= 10) return { w: 14, h: 100 };
  if (kg >= 5) return { w: 10, h: 72 };
  if (kg >= 2) return { w: 8, h: 48 };
  return { w: 6, h: 36 };
};
