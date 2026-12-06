// @vitest-environment jsdom
// "Revisar datos": el hallazgo de la limpieza de nombres lista CADA cambio (Aplicar no se puede deshacer), con plural correcto,
// tope de 5 + "y N más", la razón de por qué aparece (flag de taxonomía) y sin "Ir al Historial". Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { db } from '../src/db/database.js';
import { taxonomyPending } from '../src/utils/dataReview/exercises.js';
import { planAction, fingerprint } from '../src/utils/dataReview/actions.js';
import { runDetectors, buildReviewReport } from '../src/utils/dataReview/registry.js';
import { TAXONOMY_RULES } from '../src/utils/taxonomyMapping.js';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import DataReviewPanel from '../src/components/dataReview/DataReviewPanel.jsx';

const st = (w, r) => ({ id: `s${w}`, type: 'normal', weight: w, reps: r, rpe: '', completed: true });
const sess = (id, name, day, equipment = 'machine') => ({ historyId: id, name: 'S', completedAt: `${day}T15:00:00Z`, exercises: [{ id: `e${id}`, name, equipment, sets: [st(100, 5)] }] });
const run = (snap) => taxonomyPending.run({ history: [], routines: [], customNames: [], metadata: {}, ...snap });
const OLD = 'Sentadilla péndulo'; const NEW = 'Sentadilla Péndulo';

describe('lista de cambios', () => {
  it('una aparición: «actual» → «nuevo» con "1 aparición" y la fecha, y el resumen en singular', () => {
    const [f] = run({ history: [sess('a', OLD, '2026-11-27')] });
    expect(f.what).toBe('Por unificar: 1 nombre');
    expect(f.lines).toEqual([`«${OLD}» → «${NEW}» (1 aparición, última 27-11-2026)`]);
    expect(f.where.kind).toBe('taxonomy');
  });
  it('varias apariciones del mismo cambio se agrupan: cuántas y la última fecha', () => {
    const [f] = run({ history: [sess('a', OLD, '2026-11-02'), sess('b', OLD, '2026-11-27'), sess('c', OLD, '2026-11-10')] });
    expect(f.lines).toEqual([`«${OLD}» → «${NEW}» (3 apariciones, última 27-11-2026)`]);
    expect(f.what).toBe('Por unificar: 1 nombre');
  });
  it('plural: 2 nombres', () => {
    const rules = TAXONOMY_RULES.filter((r) => r.from.length && r.from[0] !== r.to).slice(0, 2);
    const [f] = run({ history: rules.map((r, i) => sess(`h${i}`, r.from[0], '2026-11-20', r.all ?? 'barbell')) });
    expect(f.what).toMatch(/^Por unificar: 2 nombres/);
  });
  it('más de 5 cambios: se listan 5 y "y N más"', () => {
    const rules = TAXONOMY_RULES.filter((r) => r.from.length && r.from[0] !== r.to).slice(0, 8);
    const [f] = run({ history: rules.map((r, i) => sess(`h${i}`, r.from[0], `2026-11-${10 + i}`, r.all ?? 'barbell')) });
    expect(f.lines).toHaveLength(6);
    expect(f.lines[5]).toMatch(/^y \d+ más$/);
    expect(f.lines.slice(0, 5).every((l) => /→/.test(l) || /implemento/.test(l))).toBe(true);
    const total = 5 + Number(f.lines[5].match(/\d+/)[0]);
    expect(f.evidence.cambios).toBe(total);
  });
  it('justo 5 líneas (4 nombres + el ajuste de fichas) no agrega "y N más"', () => {
    const rules = TAXONOMY_RULES.filter((r) => r.from.length && r.from[0] !== r.to).slice(0, 4);
    const [f] = run({ history: rules.map((r, i) => sess(`h${i}`, r.from[0], `2026-11-${10 + i}`, r.all ?? 'barbell')) });
    expect(f.evidence.cambios).toBe(5);
    expect(f.lines).toHaveLength(5);
    expect(f.lines.some((l) => /^y \d+ más$/.test(l))).toBe(false);
  });
  it('plantillas con el nombre viejo se listan aparte', () => {
    const [f] = run({ routines: [{ routineId: 'r', name: 'PULL', exercises: [{ id: 'x', name: OLD, sets: [] }, { id: 'y', name: OLD, sets: [] }] }] });
    expect(f.lines).toContain(`«${OLD}» → «${NEW}» en plantillas (2 veces)`);
    expect(f.what).toBe('Por unificar: 1 nombre');
  });
  it('sin nada para hacer no hay hallazgo', () => { expect(run({ history: [sess('a', NEW, '2026-11-27')] })).toEqual([]); });
  it('la huella cambia si cambia la lista (un descarte anterior no vale)', () => {
    const [a] = run({ history: [sess('a', OLD, '2026-11-27')] });
    const [b] = run({ history: [sess('a', OLD, '2026-11-27'), sess('b', OLD, '2026-11-28')] });
    expect(fingerprint(a)).not.toBe(fingerprint(b));
  });
  it('"Aplicar" muestra la misma lista en la confirmación', () => {
    const [f] = run({ history: [sess('a', OLD, '2026-11-27')] });
    expect(planAction(f, {}).confirm.items).toEqual(f.lines);
  });
  it('el reporte copiado incluye cada cambio', () => {
    const res = runDetectors({ history: [sess('a', OLD, '2026-11-27')], routines: [], blocks: [], customNames: [], metadata: {} }, [taxonomyPending]);
    expect(buildReviewReport(res)).toContain(`    · «${OLD}» → «${NEW}» (1 aparición, última 27-11-2026)`);
  });
});

describe('por qué aparece (flag de taxonomía)', () => {
  const applied = '2026-11-10T12:00:00.000Z';
  it('sin flag no dice nada', () => { expect(run({ history: [sess('a', OLD, '2026-11-27')] })[0].why).toBeNull(); });
  it('con flag y un nombre usado DESPUÉS de la limpieza: es un nombre nuevo', () => {
    expect(run({ history: [sess('a', OLD, '2026-11-27')], taxonomyAppliedAt: applied })[0].why).toBe('Hay nombres usados después de la limpieza del 10-11-2026.');
  });
  it('con flag y todo anterior a la limpieza: datos anteriores (p. ej. un respaldo viejo)', () => {
    expect(run({ history: [sess('a', OLD, '2026-11-05')], taxonomyAppliedAt: applied })[0].why).toBe('La limpieza ya se aplicó el 10-11-2026; estos datos parecen anteriores.');
  });
  it('el flag viaja desde la base: la foto lo trae como taxonomyAppliedAt', async () => {
    const { loadReviewSnapshot } = await import('../src/db/dataReview.js');
    await db.settings.clear();
    expect((await loadReviewSnapshot()).taxonomyAppliedAt).toBeNull();
    await db.settings.put({ key: 'taxonomyV1', value: { appliedAt: applied } });
    expect((await loadReviewSnapshot()).taxonomyAppliedAt).toBe(applied);
  });
});

describe('pantalla', () => {
  beforeEach(async () => { cleanup(); await Promise.all(db.tables.map((t) => t.clear())); });
  it('muestra la lista debajo del hallazgo y el grupo NO tiene "Ir al Historial"; Aplicar confirma con la lista', async () => {
    await db.history.add(sess('a', OLD, '2026-11-27'));
    render(h(ConfirmProvider, null, h(DataReviewPanel, { showNotify: vi.fn(), onGoToHistory: vi.fn() })));
    fireEvent.click(screen.getByRole('button', { name: /Revisar ahora/ }));
    const g = await screen.findByTestId('review-group-taxonomy-pending');
    fireEvent.click(within(g).getAllByRole('button')[0]);
    expect(within(g).getByText('Por unificar: 1 nombre')).toBeTruthy();
    expect(within(g).getByTestId('review-finding-lines').textContent).toContain(`«${OLD}» → «${NEW}» (1 aparición, última 27-11-2026)`);
    expect(within(g).queryByText('Ir al Historial')).toBeNull();
    fireEvent.click(within(g).getByRole('button', { name: 'Aplicar' }));
    const d = await screen.findByTestId('confirm-dialog');
    expect(within(d).getByTestId('confirm-items').textContent).toContain(`«${OLD}» → «${NEW}»`);
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    expect(await db.history.count()).toBe(1);
  });
  it('los grupos de sesiones y ejercicios sueltos siguen con "Ir al Historial"', async () => {
    await db.history.add({ historyId: 'v', name: 'Vacía', completedAt: '2026-11-28T22:00:00Z', exercises: [] });
    render(h(ConfirmProvider, null, h(DataReviewPanel, { showNotify: vi.fn(), onGoToHistory: vi.fn() })));
    fireEvent.click(screen.getByRole('button', { name: /Revisar ahora/ }));
    const g = await screen.findByTestId('review-group-empty-sessions');
    fireEvent.click(within(g).getAllByRole('button')[0]);
    expect(within(g).getByText('Ir al Historial')).toBeTruthy();
  });
});
