// @vitest-environment jsdom
// El temporizador del foco de Modal puede correr después de cerrar el entorno de test.
import { it, expect, vi, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, act, cleanup } from '@testing-library/react';
import Modal from '../src/components/ui/Modal';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); cleanup(); });
const abrir = () => render(h(Modal, { isOpen: true, onClose: () => {} }, h('button', { type: 'button' }, 'Primero'), h('button', { type: 'button' }, 'Segundo')));

it('enfoca el primer control a los 50 ms, como siempre', () => {
  vi.useFakeTimers(); abrir();
  act(() => { vi.advanceTimersByTime(50); });
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Primero' }));
});

it('sin `document` (entorno ya cerrado) no falla', () => {
  vi.useFakeTimers(); abrir();
  vi.stubGlobal('document', undefined);
  expect(() => vi.advanceTimersByTime(50)).not.toThrow();
});
