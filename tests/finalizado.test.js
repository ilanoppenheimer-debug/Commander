// @vitest-environment jsdom
// «Finalizado» como estado (no botón) y el ✓ volt de terminado en la tarjeta y en las filas plegadas. Solo «Diseño nuevo».
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { screen, within, fireEvent } from '@testing-library/react';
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

const expectState = (other = null) => {
  const el = within(open()).getByRole('status');
  expect(el.textContent).toBe('Finalizado'); expect(el.tagName).toBe('DIV');
  expect(el.className).toContain('h-11'); expect(el.className).toContain('text-ic-text'); expect(el.className).not.toContain('border');
  const check = el.querySelector('[data-done-check]'); expect(check.getAttribute('class')).toContain('text-volt'); expect(check.getAttribute('aria-hidden')).toBe('true');
  expect(within(open()).queryByRole('button', { name: /Finaliz/ })).toBeNull();
  expect(!!within(open()).queryByRole('button', { name: 'Reabrir' })).toBe(other === 'Reabrir');
};
const expectButton = (name) => {
  const b = within(open()).getByRole('button', { name });
  expect(b.disabled).toBe(false); expect(b.className).toContain('border-ic-line'); expect(b.className).toContain('text-ic-muted');
  expect(within(open()).queryByRole('status')).toBeNull(); expect(within(open()).queryByRole('button', { name: 'Reabrir' })).toBeNull();
};
// Cortado con series pendientes: solo la lista, ninguna actual, «Reabrir» + «✓ Finalizado».
const expectCut = () => {
  expectState('Reabrir');
  const r = within(open()).getByRole('button', { name: 'Reabrir' }); expect(r.className).toContain('border-ic-line'); expect(r.className).toContain('text-ic-text');
  expect(within(open()).queryByRole('button', { name: /HECHA/ })).toBeNull(); expect(open().querySelector('[data-testid="big-number"]')).toBeNull();
  expect(within(open()).queryByRole('button', { name: '+ Serie' })).toBeNull(); expect(open().innerHTML).not.toContain('inset_3px');
  expect(open().innerHTML).not.toContain('border-volt');
};
const fins = () => a.store().exercises.map((e) => e.finishedAt ?? null);
const SHOWN = { duration: 8000, action: 'Deshacer' };

describe('tarjeta abierta', () => {
  it('suelto: abierto → botón; cortado → solo la lista; «Reabrir» la deja abierta con HECHA; completo → estado', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    expectButton('Finalizar ejercicio');
    await a.clickRole('Finalizar ejercicio'); await openCard(A); expectCut();
    expect(within(open()).getByRole('button', { name: 'Editar serie 1' }).className).toContain('text-ic-faint');
    await a.clickRole('Reabrir'); expect(open().querySelector('h2').textContent).toBe(A); expectButton('Finalizar ejercicio');
    expect(within(open()).getByRole('button', { name: /HECHA/ })).toBeTruthy(); expect(fins()).toEqual([null, null]);
    await hecha(); await hecha(); await openCard(A); expectState();
    expect(within(open()).getByRole('button', { name: '+ Serie' })).toBeTruthy();
  }, 60000);

  it('cortar → Deshacer: vuelve la hora que había (ninguna) y la tarjeta queda abierta', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    await a.clickRole('Finalizar ejercicio'); expect(a.toasts.at(-1)).toEqual(['Ejercicio finalizado', 'info', SHOWN]);
    expect(open().querySelector('h2').textContent).toBe(B);
    await a.undo(); expect(fins()).toEqual([null, null]); expect(open().querySelector('h2').textContent).toBe(A); expectButton('Finalizar ejercicio');
  }, 60000);

  it('Deshacer con otro ejercicio pendiente antes: queda abierta la tarjeta cortada, no la primera', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    await openCard(B); await a.clickRole('Finalizar ejercicio'); await a.undo();
    expect(open().querySelector('h2').textContent).toBe(B);
  }, 60000);

  it('Deshacer después de irse a otra tarjeta: vuelve a abrir la cortada', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    await openCard(B); await a.clickRole('Finalizar ejercicio'); await openCard(A); await a.undo();
    expect(open().querySelector('h2').textContent).toBe(B);
  }, 60000);

  it('finalizar sin series pendientes (hecho todo y sin hora) no avisa', async () => {
    await start([ex('a', A, 1), ex('b', B, 1)]);
    await a.act(async () => { store = await import('../src/stores/sessionStore.js'); store.useSessionStore.getState().updateSession((s) => ({ ...s, exercises: s.exercises.map((e, i) => (i === 0 ? { ...e, sets: e.sets.map((x) => ({ ...x, completed: true })) } : e)) })); });
    await openCard(A); await a.clickRole('Finalizar ejercicio'); expect(fins()[0]).toBeTruthy(); expect(a.toasts).toEqual([]);
  }, 60000);

  it('cortar → Reabrir → terminar con HECHA cierra con la hora nueva', async () => {
    await start([ex('a', A, 2), ex('b', B, 2)]);
    await a.clickRole('Finalizar ejercicio'); const cut = fins()[0]; await openCard(A); a.tick(60); await a.clickRole('Reabrir');
    a.tick(60); await hecha(); a.tick(60); await hecha();
    expect(fins()[0]).toBe(new Date().toISOString()); expect(fins()[0]).not.toBe(cut);
  }, 60000);

  it('un Deshacer viejo no reabre lo que se reabrió y se terminó después', async () => {
    await start([ex('a', A, 1), ex('b', B, 2)]);
    await a.clickRole('Finalizar ejercicio'); await openCard(A); a.tick(5); await a.clickRole('Reabrir'); a.tick(5); await hecha();
    const at = fins()[0]; await a.undo(); expect(fins()[0]).toBe(at);
  }, 60000);

  it('el cierre automático no muestra aviso', async () => {
    await start([ex('a', A, 1), ex('b', B, 1)]);
    await hecha(); expect(fins()[0]).toBeTruthy(); expect(a.toasts).toEqual([]);
  }, 60000);

  it('superset: cortado → solo las filas; «Reabrir» y «✓ Finalizado» en dos columnas', async () => {
    await start([ex('a', A, 2, { supersetId: 'g' }), ex('b', B, 2, { supersetId: 'g' }), ex('c', C, 1)]);
    expectButton('Finalizar superset');
    await hecha(); await a.clickRole('Finalizar superset'); await openCard(A); expectCut();
    expect(within(open()).getByRole('status').parentElement.className).toContain('grid-cols-2');
    await a.clickRole(`Series de ${B}`); expect(screen.getByRole('dialog').innerHTML).not.toContain('inset_3px'); fireEvent.keyDown(document, { key: 'Escape' }); await a.settle();
    await a.clickRole('Reabrir'); expect(fins()).toEqual([null, null, null]); expectButton('Finalizar superset');
    expect(within(open()).getByRole('button', { name: /HECHA/ })).toBeTruthy();
  }, 60000);

  it('superset cortar → Deshacer: cada miembro recupera la hora que tenía', async () => {
    const EARLY = '2026-12-14T10:00:00.000Z';
    const list = [ex('a', A, 1, { supersetId: 'g' }), ex('b', B, 2, { supersetId: 'g' }), ex('c', C, 1)];
    await start(list);
    await a.act(async () => { store = await import('../src/stores/sessionStore.js'); store.useSessionStore.getState().updateSession((s) => ({ ...s, exercises: s.exercises.map((e, i) => (i === 0 ? { ...e, finishedAt: EARLY } : e)) })); });
    await a.clickRole('Finalizar superset'); expect(a.toasts.at(-1)).toEqual(['Superset finalizado', 'info', SHOWN]); expect(fins()[1]).toBeTruthy();
    await a.undo(); expect(fins()).toEqual([EARLY, null, null]); expect(open().querySelector('h2')).toBeTruthy(); expectButton('Finalizar superset');
  }, 60000);

  it('tiempo: cortado, sin el reloj', async () => {
    const plank = { id: 'p', name: 'Plancha', equipment: 'bodyweight', restSeconds: 0, sets: [{ id: 'p0', type: 'normal', seconds: '', completed: false }, { id: 'p1', type: 'normal', seconds: '', completed: false }] };
    const m = await import('../src/constants/exerciseMetadata.js');
    a = await boot({ routine: { id: null, name: 'T', exercises: [plank, ex('b', B, 1)] }, view: 'new', before: () => m.setMeasurement('Plancha', 'time') });
    const reloj = () => within(open()).queryByRole('button', { name: 'Tiempo de la serie' });
    const had = open().textContent; expect(reloj()).toBeTruthy();
    await a.clickRole('Finalizar ejercicio'); await openCard('Plancha'); expectCut(); expect(reloj()).toBeNull(); expect(open().textContent.length).toBeLessThan(had.length);
    await a.clickRole('Reabrir'); expect(open().textContent).toBe(had);
  }, 60000);

  it('con un reloj corriendo, cortar no lo esconde (hay que poder detenerlo)', async () => {
    const plank = { id: 'p', name: 'Plancha', equipment: 'bodyweight', restSeconds: 0, sets: [{ id: 'p0', type: 'normal', seconds: '', completed: false }] };
    const m = await import('../src/constants/exerciseMetadata.js'); const t = await import('../src/utils/timedSetTimerStorage.js');
    a = await boot({ routine: { id: null, name: 'T', exercises: [plank, ex('b', B, 1)] }, view: 'new', before: () => m.setMeasurement('Plancha', 'time') });
    const spy = vi.spyOn(t, 'timedHoldOfExercise').mockImplementation((id) => (id === 'p' ? { state: 'running', startedAt: Date.now() } : null));
    await a.clickRole('Finalizar ejercicio');
    expect(within(open()).getByRole('button', { name: 'Reabrir' })).toBeTruthy(); expect(within(open()).getByRole('button', { name: 'Tiempo de la serie' })).toBeTruthy();
    spy.mockRestore();
  }, 60000);

  it('superset con un reloj corriendo: el grupo cortado sigue mostrando ese reloj', async () => {
    const plank = { id: 'p', name: 'Plancha', equipment: 'bodyweight', restSeconds: 0, supersetId: 'g', sets: [{ id: 'p0', type: 'normal', seconds: '', completed: false }] };
    const m = await import('../src/constants/exerciseMetadata.js'); const t = await import('../src/utils/timedSetTimerStorage.js');
    a = await boot({ routine: { id: null, name: 'T', exercises: [plank, ex('b', B, 1, { supersetId: 'g' })] }, view: 'new', before: () => m.setMeasurement('Plancha', 'time') });
    const spy = vi.spyOn(t, 'timedHoldOfExercise').mockImplementation((id) => (id === 'p' ? { state: 'running', startedAt: Date.now() } : null));
    await a.clickRole('Finalizar superset');
    expect(within(open()).getByRole('button', { name: 'Tiempo de la serie' })).toBeTruthy(); expect(within(open()).getByRole('button', { name: 'Reabrir' })).toBeTruthy();
    spy.mockRestore();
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

  it('finalizada con pendientes: ✓ volt, nombre gris y «1 de 3»; para el lector «Finalizado, 1 de 3 series»', async () => {
    await start([ex('a', A, 3), ex('b', B, 1), ex('c', C, 2, { supersetId: 'g' }), ex('d', 'Curl', 2, { supersetId: 'g' })]);
    await hecha(); await a.clickRole('Finalizar ejercicio'); // Sentadilla 1 de 3
    const r = screen.getByRole('button', { name: new RegExp(`${A}.*de 3`) });
    expect(r.querySelector('[data-done-check].text-volt')).toBeTruthy(); expect(within(r).getByText(A).className).toContain('text-ic-muted');
    expect(within(r).getByText('1 de 3').getAttribute('aria-hidden')).toBe('true'); expect(within(r).getByText('Finalizado, 1 de 3 series').className).toBe('sr-only');
    expect(r.textContent).not.toContain('×');
    await hecha(); await openCard(C); await a.clickRole('Finalizar superset'); // Prensa entera; el grupo cortado sin nada hecho
    const g = screen.getByRole('button', { name: new RegExp(`${C}.*de 2`) }); expect(g.textContent).toContain('Finalizado, 0 de 2 series'); expect(g.querySelector('[data-done-check]')).toBeTruthy();
  }, 60000);
});
