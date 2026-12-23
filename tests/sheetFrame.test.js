// @vitest-environment jsdom
// El marco de la hoja de cierre, capturado ANTES de sacarlo a SheetFrame: mismas etiquetas, clases y estilo.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { CloseSheet } from '../src/components/session-new/CloseSheet.jsx';

afterEach(cleanup);
const marco = (el) => [...[el.parentElement, el, el.firstElementChild]].map((n) => `${n.tagName} ${n.getAttribute('class')} ${n.getAttribute('style') ?? ''}`.trim());

describe('marco de la hoja de cierre', () => {
  it('igual que antes de extraerlo', () => {
    render(h(CloseSheet, { session: { id: 'session-1', name: 'LEGS', exercises: [] }, onClose: () => {} }));
    const dialogo = screen.getByRole('dialog', { name: 'Antes de guardar' });
    expect(dialogo.parentElement.dataset.testid).toBe('close-sheet-backdrop');
    expect(dialogo.parentElement.parentElement).toBe(document.body);
    expect(marco(dialogo)).toEqual([
      'DIV fixed inset-0 z-[200] bg-black/70 flex items-end justify-center',
      'DIV relative w-full max-w-[480px] max-h-[calc(100dvh-2.5rem)] flex flex-col rounded-t-3xl bg-ic-surface text-ic-text px-[18px] pt-3 outline-none padding-bottom: calc(1.125rem + env(safe-area-inset-bottom, 0px));',
      'DIV mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-ic-line',
    ]);
  });
});
