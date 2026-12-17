import { describe, it, expect } from 'vitest';
import { platesPerSide, plateColor, plateSize } from '../src/utils/plateDrawing';

const KG = { 25: 6, 20: 8, 15: 4, 10: 4, 5: 4, 2.5: 4, 2: 2, 1.5: 2, 1.25: 4, 1: 2, 0.5: 2, 0.25: 2 };

describe('platesPerSide (usa calculatePlates + el inventario)', () => {
  it('175 con barra de 20: 3 de 25 por lado y uno de 2,5', () => {
    expect(platesPerSide({ weight: 175, barWeight: 20, inventory: KG })).toEqual([25, 25, 25, 2.5]);
  });
  it('100 con barra de 20: 25+15 por lado', () => { expect(platesPerSide({ weight: 100, barWeight: 20, inventory: KG })).toEqual([25, 15]); });
  it('solo la barra (peso = barra) → sin discos; por debajo de la barra → no se dibuja', () => {
    expect(platesPerSide({ weight: 20, barWeight: 20, inventory: KG })).toEqual([]);
    expect(platesPerSide({ weight: 15, barWeight: 20, inventory: KG })).toBeNull();
  });
  it('si el inventario no alcanza o el peso no se arma con los discos, no se dibuja (nunca se inventa)', () => {
    expect(platesPerSide({ weight: 300, barWeight: 20, inventory: { 25: 2 } })).toBeNull(); // faltan discos
    expect(platesPerSide({ weight: 101, barWeight: 20, inventory: { 25: 6, 20: 8 } })).toBeNull(); // sin discos chicos
  });
  it('datos inválidos → null', () => {
    expect(platesPerSide({ weight: '', barWeight: 20, inventory: KG })).toBeNull();
    expect(platesPerSide({ weight: 100, barWeight: 20, inventory: null })).toBeNull();
    expect(platesPerSide({ weight: 'PC+12', barWeight: 20, inventory: KG })).toBeNull();
  });
  it('acepta pesos con decimales: 52,5 = 20 + 2×(15 + 1,25)', () => {
    expect(platesPerSide({ weight: 52.5, barWeight: 20, inventory: KG })).toEqual([15, 1.25]);
  });
});

describe('colores y tamaños', () => {
  it('25 rojo, 20 azul, 15 amarillo, 10 verde, 5 blanco; los chicos con el color de su par grande', () => {
    expect([25, 20, 15, 10, 5].map((p) => plateColor(p))).toEqual(['red', 'blue', 'yellow', 'green', 'white']);
    expect([2.5, 2, 1.5, 1, 0.5].map((p) => plateColor(p))).toEqual(['red', 'blue', 'yellow', 'green', 'white']);
  });
  it('lo no definido (1,25 y 0,25 kg, y las libras) va en gris', () => {
    expect(plateColor(1.25)).toBe('grey'); expect(plateColor(0.25)).toBe('grey'); expect(plateColor(45, 'lb')).toBe('grey');
  });
  it('los discos grandes son más altos que los chicos', () => {
    expect(plateSize(25).h).toBeGreaterThan(plateSize(5).h); expect(plateSize(5).h).toBeGreaterThan(plateSize(2.5).h); expect(plateSize(2.5).h).toBeGreaterThan(plateSize(1).h);
  });
});
