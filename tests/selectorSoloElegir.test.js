// @vitest-environment jsdom
// Zona 5: «solo elegir» en el selector. Apagado (por defecto) el HTML es el de antes (golden capturado con la versión de main);
// encendido no hay crear, favorito, editar ni borrar, ni por mantener apretado.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { createHash } from 'crypto';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import ExerciseSelectorModal from '../src/components/modals/ExerciseSelectorModal.jsx';
import golden from './golden/selector.golden.js';

afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); });
const dialogo = () => document.body.lastElementChild;
const montar = (props = {}) => {
  const onSelect = vi.fn(); const removeCustomExercise = vi.fn(); const addCustomExercise = vi.fn();
  render(h(ExerciseSelectorModal, { onClose: () => {}, onSelect, customExercises: ['Mi Ejercicio Propio'], addCustomExercise, removeCustomExercise, history: [], ...props }));
  return { onSelect, removeCustomExercise, addCustomExercise };
};
const sha = () => createHash('sha256').update(dialogo().innerHTML).digest('hex');
const buscar = (v) => fireEvent.change(screen.getByPlaceholderText('Buscar ejercicio...'), { target: { value: v } });
export const recorrer = (props) => {
  const out = {};
  montar(props);
  out.recientes = sha();
  fireEvent.click(screen.getByText('Favoritos')); out.favoritos = sha();
  buscar('Mi Ejercicio'); out.propio = sha();
  buscar('zzz inexistente'); out.nada = sha();
  return out;
};

describe('selector', () => {
  it('apagado: HTML idéntico al de antes', () => { expect(recorrer({})).toEqual(golden); });

  it('solo elegir: sin Crear, estrella, papelera ni el texto de mantener presionado', () => {
    montar({ pickOnly: true });
    const limpio = () => {
      expect(screen.queryByRole('button', { name: /Crear/ })).toBeNull();
      expect(dialogo().querySelector('.lucide-star')).toBeNull();
      expect(dialogo().querySelector('.lucide-trash-2')).toBeNull();
      expect(dialogo().textContent).not.toMatch(/mantén presionado|★/);
    };
    limpio();
    fireEvent.click(screen.getByText('Favoritos')); limpio(); expect(screen.getByText('No hay favoritos aún.')).toBeTruthy();
    buscar('Mi Ejercicio'); limpio();
    buscar('zzz inexistente'); limpio();
  });

  it('solo elegir: mantener apretado no abre el editor, y tocar elige', async () => {
    vi.useFakeTimers();
    const fns = montar({ pickOnly: true });
    buscar('Mi Ejercicio');
    const fila = screen.getByText('Mi Ejercicio Propio').closest('div.group');
    fireEvent.mouseDown(fila); fireEvent.touchStart(fila);
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(screen.queryByText(/Editar ejercicio/i)).toBeNull();
    expect(document.querySelectorAll('input')).toHaveLength(1);
    fireEvent.click(fila);
    expect(fns.onSelect.mock.calls[0][0]).toBe('Mi Ejercicio Propio');
    expect(localStorage.length).toBe(0);
  });
});
