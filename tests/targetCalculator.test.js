// @vitest-environment jsdom
// "Cargar" (TargetCalculator): arranca en la unidad de Ajustes › Equipo y el botón KG/LB la cambia en el momento.
import { describe, it, expect, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import TargetCalculator from '../src/components/TargetCalculator.jsx';

afterEach(cleanup);
const inv = { kg: { 25: 4, 20: 4, 10: 4, 5: 4, 2.5: 4, 1.25: 4 }, lb: { 45: 4, 35: 4, 25: 4, 10: 4, 5: 4, 2.5: 4 } };
const active = (u) => screen.getByRole('button', { name: u }).className.includes('bg-blue-600');

describe('TargetCalculator · unidad inicial', () => {
  it('Ajustes en kg: arranca en kg', () => {
    render(h(TargetCalculator, { barWeight: 20, barUnit: 'kg', inventory: inv }));
    expect(screen.getByText('Peso objetivo (kg)')).toBeTruthy();
    expect(active('KG')).toBe(true); expect(active('LB')).toBe(false);
    expect(screen.getByText(/Peso real calculado: .* kg/)).toBeTruthy();
  });

  it('Ajustes en lb: arranca en lb', () => {
    render(h(TargetCalculator, { barWeight: 45, barUnit: 'lb', inventory: inv }));
    expect(screen.getByText('Peso objetivo (lb)')).toBeTruthy();
    expect(active('LB')).toBe(true); expect(active('KG')).toBe(false);
    expect(screen.getByText(/Peso real calculado: .* lb/)).toBeTruthy();
  });

  it('el botón KG/LB cambia la unidad en el momento, en cualquiera de los dos arranques', () => {
    const { unmount } = render(h(TargetCalculator, { barWeight: 45, barUnit: 'lb', inventory: inv }));
    fireEvent.click(screen.getByRole('button', { name: 'KG' }));
    expect(screen.getByText('Peso objetivo (kg)')).toBeTruthy(); expect(active('KG')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'LB' }));
    expect(screen.getByText('Peso objetivo (lb)')).toBeTruthy();
    unmount();
    render(h(TargetCalculator, { barWeight: 20, barUnit: 'kg', inventory: inv }));
    fireEvent.click(screen.getByRole('button', { name: 'LB' }));
    expect(screen.getByText('Peso objetivo (lb)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'KG' }));
    expect(screen.getByText('Peso objetivo (kg)')).toBeTruthy();
  });
});
