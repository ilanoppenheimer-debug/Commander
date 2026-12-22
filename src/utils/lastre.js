// Discos del LASTRE (peso corporal + carga): el lastre COMPLETO y por unidad, no por pares ni por lado.
// Reusa platesPerSide/calculatePlates sin tocarlos: con barra 0, peso ×2 e inventario ×2, «por lado» es exactamente «por unidad» (cada par del inventario doblado es un disco real).
// null = el inventario no alcanza para ese lastre exacto (o no hay lastre).
import { platesPerSide } from './plateDrawing';

export function platesForLoad({ load, inventory }) {
  const w = parseFloat(load);
  if (!(w > 0) || !inventory || typeof inventory !== 'object') return null;
  const doubled = Object.fromEntries(Object.entries(inventory).map(([plate, n]) => [plate, n * 2]));
  return platesPerSide({ weight: w * 2, barWeight: 0, inventory: doubled });
}
