// @vitest-environment jsdom
// "Sumar" (ReverseCalculator): el total grande va en la unidad elegida en Ajustes › Equipo y la otra, chica abajo.
import { describe, it, expect, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import ReverseCalculator from '../src/components/ReverseCalculator.jsx';

afterEach(cleanup);
const box = () => screen.getByText('Peso Total').parentElement; // [etiqueta, número grande, número chico]
const big = () => box().children[1];
const small = () => box().children[2];
const addPlate = (label) => fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent.trim() === label));

describe('ReverseCalculator · unidad del total', () => {
  it('barra en kg: el número grande va en kg y el chico en lb', () => {
    render(h(ReverseCalculator, { barWeight: 20, barUnit: 'kg' }));
    expect(big().textContent).toBe('20 kg');
    expect(small().textContent).toBe('44.09 lb');
  });

  it('barra en lb: el número grande va en lb y el chico en kg', () => {
    render(h(ReverseCalculator, { barWeight: 45, barUnit: 'lb' }));
    expect(big().textContent).toBe('45 lb');
    expect(small().textContent).toBe('20.41 kg');
  });

  it('al sumar discos el total sigue la unidad de Ajustes (un disco de 20 kg por lado: 60 kg / 132.28 lb)', () => {
    const { rerender } = render(h(ReverseCalculator, { barWeight: 20, barUnit: 'kg' }));
    addPlate('20');
    expect(big().textContent).toBe('60 kg');
    expect(small().textContent).toBe('132.28 lb');
    rerender(h(ReverseCalculator, { barWeight: 45, barUnit: 'lb' }));
    expect(big().textContent).toMatch(/lb$/);
    expect(small().textContent).toMatch(/kg$/);
  });

  it('discos en lb con la barra en kg: el total grande queda en kg (la unidad de Ajustes, no la del disco)', () => {
    render(h(ReverseCalculator, { barWeight: 20, barUnit: 'kg' }));
    const lbBtn = within(document.body).getAllByRole('button').filter((b) => b.textContent.trim() === '45');
    fireEvent.click(lbBtn[lbBtn.length - 1]); // el 45 de la fila de libras
    expect(big().textContent).toMatch(/kg$/);
    expect(small().textContent).toMatch(/lb$/);
  });
});
