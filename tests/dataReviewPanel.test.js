// @vitest-environment jsdom
// "Revisar datos" en pantalla: botón, resumen con conteo, grupos por tipo, "Ir al Historial", "Ver más", "Copiar reporte",
// estado vacío, error aislado por grupo, y su lugar dentro de Ajustes → Datos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';

let db; let DataReviewPanel; let DataBackupTab; let ConfirmProvider; let DETECTORS;
beforeAll(async () => {
  ({ db } = await import('../src/db/database.js'));
  DataReviewPanel = (await import('../src/components/dataReview/DataReviewPanel.jsx')).default;
  DataBackupTab = (await import('../src/components/DataBackupTab.jsx')).default;
  ({ ConfirmProvider } = await import('../src/components/ui/ConfirmDialog.jsx'));
  ({ DETECTORS } = await import('../src/utils/dataReview/registry.js'));
});
const st = (w, r) => ({ type: 'normal', weight: w, reps: r, rpe: '', completed: true });
const legs = () => [{ id: 'e', name: 'Sentadilla', equipment: 'barbell', sets: [st(100, 5)] }];
const clear = () => Promise.all(db.tables.map((t) => t.clear()));
const seedDirty = async () => {
  await clear();
  await db.history.bulkAdd([
    { historyId: 'a', name: 'LEGS', completedAt: '2026-11-27T22:00:00Z', exercises: legs() }, { historyId: 'b', name: 'LEGS', completedAt: '2026-11-27T22:00:05Z', exercises: legs() },
    { historyId: 'c', name: 'Vacía', completedAt: '2026-11-28T22:00:00Z', exercises: [] },
  ]);
  await db.routines.bulkAdd([{ routineId: 'r1', name: 'PULL', archived: false, exercises: [] }, { routineId: 'r2', name: 'pull', archived: false, exercises: [] }]);
};
beforeEach(async () => { cleanup(); await clear(); });
afterEach(() => vi.restoreAllMocks());

const mount = (props = {}) => render(h(ConfirmProvider, null, h(DataReviewPanel, { showNotify: vi.fn(), onGoToHistory: vi.fn(), ...props })));
const runIt = async () => { fireEvent.click(screen.getByRole('button', { name: /Revisar ahora|Volver a revisar/ })); await waitFor(() => expect(screen.queryByRole('button', { name: /Revisar ahora/ })).toBeNull(), { timeout: 5000 }); };
const group = (id) => screen.getByTestId(`review-group-${id}`);

describe('Revisar datos (pantalla)', () => {
  it('al inicio solo el botón y la nota de que no cambia nada; no revisa solo', async () => {
    await seedDirty();
    mount();
    expect(screen.getByText('Revisar datos')).toBeTruthy();
    expect(screen.getByText('Busca datos raros. Nada cambia sin tu OK.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Revisar ahora/ })).toBeTruthy();
    await new Promise((r) => setTimeout(r, 100));
    expect(screen.queryByTestId('review-summary')).toBeNull();
  });

  it('revisar: resumen con el conteo y los grupos por tipo, cada uno con su número; los grupos empiezan cerrados', async () => {
    await seedDirty(); mount(); await runIt();
    const summary = await screen.findByTestId('review-summary');
    expect(summary.textContent).toMatch(/^\d+ hallazgos en \d+ grupos/);
    expect(within(group('duplicate-sessions')).getByText('Sesiones posiblemente duplicadas')).toBeTruthy();
    expect(within(group('duplicate-sessions')).getByText('1')).toBeTruthy();
    expect(within(group('empty-sessions')).getByText('Sesiones vacías')).toBeTruthy();
    expect(within(group('duplicate-routine-names')).getByText('Plantillas con nombre repetido')).toBeTruthy();
    expect(screen.queryAllByTestId('review-finding')).toHaveLength(0);
    expect(screen.getByRole('button', { name: /Volver a revisar/ })).toBeTruthy();
  });

  it('desplegar un grupo: la pista de una línea, cada hallazgo en una línea con "dónde verlo"', async () => {
    await seedDirty(); mount(); await runIt(); await screen.findByTestId('review-summary');
    fireEvent.click(within(group('duplicate-sessions')).getByRole('button'));
    const g = group('duplicate-sessions');
    expect(within(g).getByText('Mismo día y mismas series. Con minutos de diferencia suele ser un doble toque.')).toBeTruthy();
    const f = within(g).getByTestId('review-finding');
    expect(within(f).getByText('LEGS · 27-11-2026: 2 copias idénticas con segundos de diferencia')).toBeTruthy();
    expect(within(f).getByText('Historial · LEGS · 27-11-2026')).toBeTruthy();
  });

  it('"Ir al Historial" solo en los grupos de sesiones o ejercicios (no en plantillas) y llama a onGoToHistory', async () => {
    await seedDirty(); const onGoToHistory = vi.fn(); mount({ onGoToHistory }); await runIt(); await screen.findByTestId('review-summary');
    fireEvent.click(within(group('duplicate-routine-names')).getByRole('button'));
    expect(within(group('duplicate-routine-names')).queryByText('Ir al Historial')).toBeNull();
    fireEvent.click(within(group('empty-sessions')).getByRole('button'));
    fireEvent.click(within(group('empty-sessions')).getByText('Ir al Historial'));
    expect(onGoToHistory).toHaveBeenCalledTimes(1);
  });

  it('muchos hallazgos: muestra 50 y "Ver más (N)" agrega otros 50', async () => {
    await db.history.bulkAdd(Array.from({ length: 120 }, (_, i) => ({ historyId: `e${i}`, name: `V${i}`, completedAt: `2026-10-${String((i % 28) + 1).padStart(2, '0')}T10:00:00Z`, exercises: [] })));
    mount(); await runIt(); await screen.findByTestId('review-summary');
    fireEvent.click(within(group('empty-sessions')).getByRole('button'));
    expect(within(group('empty-sessions')).getAllByTestId('review-finding')).toHaveLength(50);
    fireEvent.click(within(group('empty-sessions')).getByText('Ver más (70)'));
    expect(within(group('empty-sessions')).getAllByTestId('review-finding')).toHaveLength(100);
    fireEvent.click(within(group('empty-sessions')).getByText('Ver más (20)'));
    expect(within(group('empty-sessions')).getAllByTestId('review-finding')).toHaveLength(120);
    expect(within(group('empty-sessions')).queryByText(/Ver más/)).toBeNull();
  });

  it('sin nada raro: "No encontré nada que revisar."', async () => {
    await db.history.add({ historyId: 'ok', name: 'LEGS', completedAt: '2026-11-27T22:00:00Z', exercises: legs() });
    mount(); await runIt();
    expect(await screen.findByText('No encontré nada que revisar.')).toBeTruthy();
    expect(screen.queryByTestId('review-summary')).toBeNull();
  });

  it('un detector que falla no tumba la pantalla: su grupo dice que no pudo revisarlo y los demás se ven', async () => {
    await seedDirty();
    mount({ detectors: [{ id: 'boom', title: 'Detector roto', hint: null, run() { throw new Error('se rompió'); } }, ...DETECTORS] }); await runIt(); await screen.findByTestId('review-summary');
    expect(within(group('boom')).getByText('!')).toBeTruthy();
    fireEvent.click(within(group('boom')).getByRole('button'));
    expect(within(group('boom')).getByText('No pude revisar este grupo: se rompió')).toBeTruthy();
    expect(group('duplicate-sessions')).toBeTruthy();
  });

  it('mientras revisa el botón se deshabilita y vuelve a revisar con los datos nuevos', async () => {
    await seedDirty(); mount();
    fireEvent.click(screen.getByRole('button', { name: /Revisar ahora/ }));
    expect(screen.getByRole('button', { name: /Revisar ahora/ }).disabled).toBe(true);
    await screen.findByTestId('review-summary');
    expect(screen.queryByTestId('review-group-empty-sessions')).toBeTruthy();
    await db.history.where('historyId').equals('c').delete(); // arreglas la sesión vacía desde otro lado
    fireEvent.click(screen.getByRole('button', { name: /Volver a revisar/ }));
    await waitFor(() => expect(screen.queryByTestId('review-group-empty-sessions')).toBeNull());
  });

  it('"Copiar reporte": copia el texto con una línea por hallazgo y avisa; si no se puede copiar, lo dice', async () => {
    await seedDirty(); const showNotify = vi.fn(); const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    mount({ showNotify }); await runIt(); await screen.findByTestId('review-summary');
    fireEvent.click(screen.getByRole('button', { name: /Copiar reporte/ }));
    await waitFor(() => expect(showNotify).toHaveBeenCalledWith('Reporte copiado', 'success'));
    const text = writeText.mock.calls[0][0];
    expect(text).toMatch(/^=== REVISAR DATOS · \d{2}-\d{2}-\d{4}, \d{2}:\d{2}:\d{2} ===/);
    expect(text).toContain('- [Revisar] LEGS · 27-11-2026: 2 copias idénticas con segundos de diferencia → Historial · LEGS · 27-11-2026');
    writeText.mockRejectedValueOnce(new Error('denegado'));
    fireEvent.click(screen.getByRole('button', { name: /Copiar reporte/ }));
    await waitFor(() => expect(showNotify).toHaveBeenCalledWith('No pude copiar el reporte', 'error'));
  });

  it('en Ajustes → Datos va antes de la Papelera, sin los paneles de limpieza viejos, y "Ir al Historial" usa el onGoToHistory de la pestaña', async () => {
    await seedDirty(); const onGoToHistory = vi.fn();
    try { localStorage.removeItem('datosSecciones'); } catch { /* ok */ }
    render(h(ConfirmProvider, null, h(DataBackupTab, { showNotify: vi.fn(), onGoToHistory })));
    expect(screen.queryByText('Revisar datos')).toBeNull();                       // Mantenimiento arranca cerrada
    fireEvent.click(await screen.findByRole('button', { name: /Mantenimiento/ }));
    await screen.findByText('Revisar datos');
    const order = [...document.querySelectorAll('h3')].map((x) => x.textContent.trim());
    expect(order.indexOf('Revisar datos')).toBeGreaterThan(-1);
    expect(order.findIndex((t) => /Limpieza de taxonom|Ordenar plantillas|Plantillas duplicadas/.test(t))).toBe(-1);
    expect(order.indexOf('Revisar datos')).toBeLessThan(order.findIndex((t) => /Papelera/.test(t)));
    fireEvent.click(screen.getByRole('button', { name: /Revisar ahora/ }));
    await screen.findByTestId('review-summary');
    fireEvent.click(within(group('empty-sessions')).getByRole('button'));
    fireEvent.click(within(group('empty-sessions')).getByText('Ir al Historial'));
    expect(onGoToHistory).toHaveBeenCalledTimes(1);
  });
});
