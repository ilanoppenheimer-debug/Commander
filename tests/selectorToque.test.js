// @vitest-environment jsdom
// Selector: desplazar la lista no cuenta como mantener apretado, y el buscador no abre el teclado solo. Los dos diseños.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import ExerciseSelectorModal from '../src/components/modals/ExerciseSelectorModal.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';

afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); });
const montar = () => {
  const onSelect = vi.fn();
  render(h(ConfirmProvider, null, h(ExerciseSelectorModal, { onClose: () => {}, onSelect, customExercises: ['Mi Ejercicio Propio'], addCustomExercise: () => {}, removeCustomExercise: () => {}, history: [] })));
  return onSelect;
};
const buscador = () => screen.getByPlaceholderText('Buscar ejercicio...');
const fila = () => { fireEvent.change(buscador(), { target: { value: 'Mi Ejercicio' } }); return screen.getByText('Mi Ejercicio Propio').closest('div.group'); };
const esperar = () => act(() => { vi.advanceTimersByTime(2000); });
const editor = () => screen.queryByText('Editar: Mi Ejercicio Propio');

describe('selector: toque', () => {
  it('el buscador no toma el foco al abrir', () => {
    montar();
    expect(document.activeElement).not.toBe(buscador());
  });

  it.each(['touchMove', 'touchCancel', 'touchEnd'])('%s cancela el toque largo y no elige nada', (evento) => {
    vi.useFakeTimers();
    const onSelect = montar();
    const f = fila();
    fireEvent.touchStart(f); fireEvent[evento](f); esperar();
    expect(editor()).toBeNull(); expect(onSelect).not.toHaveBeenCalled();
  });

  it('mantener quieto sigue abriendo el editor', () => {
    vi.useFakeTimers();
    montar();
    fireEvent.touchStart(fila()); esperar();
    expect(editor()).toBeTruthy();
  });
});
