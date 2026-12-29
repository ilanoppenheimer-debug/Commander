// @vitest-environment jsdom
// E4: la pestaña Fuerza (WorkTab) se prueba suelta, sin montar App. El estado de las sub-pestañas vive en App.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import WorkTab from '../src/components/work/WorkTab.jsx';
import { useDesignStore } from '../src/stores/designStore.js';

beforeEach(() => { useDesignStore.setState({ newDesign: false }); }); // diseño anterior, encendido a propósito

const boom = vi.hoisted(() => ({ on: false }));
vi.mock('../src/components/StrengthCalculator', async (orig) => {
  const real = await orig();
  return { default: (props) => { if (boom.on) throw new Error('boom'); return real.default(props); } };
});

afterEach(() => { cleanup(); boom.on = false; });

const hist = [{ historyId: 'h1', name: 'LEGS', completedAt: new Date(Date.now() - 3 * 86400000).toISOString(), exercises: [
  { id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: [{ id: 's1', type: 'top', weight: 140, reps: 5, rpe: '8', completed: true }] }] }];
const base = (over = {}) => ({ workSubTab: 'strength', setWorkSubTab: vi.fn(), platesSubTab: 'target', setPlatesSubTab: vi.fn(), history: [], barUnit: 'kg', barWeight: 20, inventory: undefined, ...over });
const mount = (p) => render(h(WorkTab, p));

describe('WorkTab', () => {
  it('Fuerza activa: muestra Mis 1RM / Calculadora y no las placas', () => {
    mount(base());
    expect(screen.getByRole('button', { name: 'Mis 1RM' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Calculadora' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cargar' })).toBeNull();
  });

  it('los botones de la barra principal llaman a setWorkSubTab con su id y el activo se resalta', () => {
    const p = base({ workSubTab: 'plates' });
    mount(p);
    fireEvent.click(screen.getByRole('button', { name: 'Fuerza' }));
    expect(p.setWorkSubTab).toHaveBeenCalledWith('strength');
    fireEvent.click(screen.getByRole('button', { name: 'Placas' }));
    expect(p.setWorkSubTab).toHaveBeenCalledWith('plates');
    expect(screen.getByRole('button', { name: 'Placas' }).className).toContain('bg-accent-600');
    expect(screen.getByRole('button', { name: 'Fuerza' }).className).not.toContain('bg-accent-600');
  });

  it('Placas: Cargar muestra la calculadora de discos y Sumar la inversa; cada botón llama a setPlatesSubTab', () => {
    const p = base({ workSubTab: 'plates', platesSubTab: 'target' });
    const { rerender } = mount(p);
    expect(screen.getByText(/Peso objetivo/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cargar' }).className).toContain('bg-slate-700');
    fireEvent.click(screen.getByRole('button', { name: 'Sumar' }));
    expect(p.setPlatesSubTab).toHaveBeenCalledWith('reverse');
    rerender(h(WorkTab, { ...p, platesSubTab: 'reverse' }));
    expect(screen.queryByText(/Peso objetivo/)).toBeNull();
    expect(screen.getByText(/Barra vacía/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cargar' }));
    expect(p.setPlatesSubTab).toHaveBeenCalledWith('target');
  });

  it('el historial llega a Mis 1RM, la unidad a las etiquetas y la barra a Sumar', () => {
    const { rerender } = mount(base({ history: hist }));
    expect(screen.getAllByText(/Sentadilla/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Calculadora' }));
    expect(screen.getByText('Peso (kg)')).toBeTruthy();
    rerender(h(WorkTab, base({ history: hist, barUnit: 'lb' })));
    expect(screen.getByText('Peso (lb)')).toBeTruthy();
    cleanup();
    mount(base({ workSubTab: 'plates', platesSubTab: 'reverse', barWeight: 15 }));
    expect(screen.getByText('Peso total').parentElement.children[1].textContent).toBe('15 kg'); // la barra de 15 kg llega a Sumar (total grande en la unidad de Ajustes)
  });

  it('un error dentro de Mis 1RM / Calculadora lo atrapa su ErrorBoundary y deja las sub-pestañas', () => {
    boom.on = true;
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      mount(base());
      expect(screen.getByRole('button', { name: 'Placas' })).toBeTruthy(); // la barra sigue viva
      expect(screen.queryByRole('button', { name: 'Mis 1RM' })).toBeNull(); // el contenido cayó al fallback
    } finally { err.mockRestore(); }
  });
});
