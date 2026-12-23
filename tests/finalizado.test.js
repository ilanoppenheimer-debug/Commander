// @vitest-environment jsdom
// «Finalizado» como estado (no botón) y el ✓ volt de terminado en la tarjeta y en las filas plegadas. Solo «Diseño nuevo».
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import { boot } from './helpers/activeSessionHarness.js';

const ex = (id, name, n, extra = {}) => ({ id, name, equipment: 'barbell', restSeconds: 0, sets: Array.from({ length: n }, (_, i) => ({ id: `${id}-${i}`, type: 'normal', weight: '50', reps: '5', rpe: '8', completed: false })), ...extra });
let a; let store;
afterEach(async () => { a?.stop(); a = null; store = await import('../src/stores/sessionStore.js'); store.cancelPendingSessionPersist(); store.useSessionStore.setState({ session: null }); });
const start = async (exercises) => { a = await boot({ routine: { id: null, name: 'T', exercises }, view: 'new' }); };
const hecha = () => a.clickRole(/^HECHA/);
const open = () => document.querySelector('[data-open-card]');
const openCard = async (name) => { if (!open()?.querySelector('h2')?.textContent.includes(name)) await a.click(screen.getByRole('button', { name: new RegExp(name) })); };
const row = (name) => screen.getByRole('button', { name: new RegExp(`${name}.*×`) });
const A = 'Sentadilla'; const B = 'Prensa'; const C = 'Remo';

const expectState = () => {
  const el = within(open()).getByRole('status');
  expect(el.textContent).toBe('Finalizado'); expect(el.tagName).toBe('DIV');
  expect(el.className).toContain('h-11'); expect(el.className).toContain('text-ic-text'); expect(el.className).not.toContain('border');
  const check = el.querySelector('[data-done-check]'); expect(check.getAttribute('class')).toContain('text-volt'); expect(check.getAttribute('aria-hidden')).toBe('true');
  expect(within(open()).queryByRole('button', { name: /Finaliz/ })).toBeNull();
};
const expectButton = (name) => {
  const b = within(open()).getByRole('button', { name });
  expect(b.disabled).toBe(false); expect(b.className).toContain('border-ic-line'); expect(b.className).toContain('text-ic-muted');
  expect(b.querySelector('[data-done-check]')).toBeNull(); expect(within(open()).queryByRole('status')).toBeNull();
};

describe('tarjeta abierta', () => {
  it('suelto: abierto → botón; terminado → estado; cortado a mano con pendientes → botón que reabre', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    expectButton('Finalizar ejercicio');
    await a.clickRole('Finalizar ejercicio'); await openCard(A); expectButton('Finalizado');
    await a.clickRole('Finalizado'); expectButton('Finalizar ejercicio');
    await hecha(); await hecha(); await openCard(A); expectState();
  }, 60000);

  it('superset: lo mismo', async () => {
    await start([ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 1, { supersetId: 'g' }), ex('c', C, 1)]);
    expectButton('Finalizar superset');
    await a.clickRole('Finalizar superset'); await openCard(A); expectButton('Finalizado');
    await a.clickRole('Finalizado'); expectButton('Finalizar superset');
    await hecha(); await hecha(); await openCard(A); expectState();
  }, 60000);
});

describe('filas plegadas', () => {
  const marked = (el) => !!el.querySelector('[data-done-check].text-volt') && el.textContent.includes('Todas las series hechas');

  it('✓ volt con texto para lector de pantalla solo en las terminadas; nombre y resumen en gris; sin el carácter', async () => {
    await start([ex('a', A, 1), ex('b', B, 2), ex('c', C, 1)]);
    await hecha(); await hecha(); // Sentadilla entera, Prensa a medias
    await openCard(C);
    expect(marked(row(A))).toBe(true); expect(row(A).textContent).not.toContain('✓'); expect(row(B).querySelector('[data-done-check]')).toBeNull();
    expect(within(row(A)).getByText(A).className).toContain('text-ic-muted');
    expect(within(row(A)).getByText('Todas las series hechas').className).toBe('sr-only');
  }, 60000);

  it('dentro de un superset plegado, igual; el ✓ de cada serie en la tarjeta sigue en gris', async () => {
    await start([ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 2, { supersetId: 'g' }), ex('c', C, 1)]);
    await hecha();
    const un = within(open()).getByRole('button', { name: 'Desmarcar' });
    expect(un.className).toContain('text-ic-muted'); expect(un.innerHTML).not.toContain('text-volt');
    await openCard(C);
    expect(marked(row(A))).toBe(true); expect(row(B).querySelector('[data-done-check]')).toBeNull();
  }, 60000);
});
