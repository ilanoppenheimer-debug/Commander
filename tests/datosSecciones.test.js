// @vitest-environment jsdom
// Ajustes → Datos ordenado: dos secciones plegables (Respaldos abierta, Mantenimiento cerrada), recuerdo del estado,
// zona de peligro siempre cerrada, y sin el botón del localStorage antiguo (borraba las fichas vivas de ejercicios).
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { db } from '../src/db/database.js';
import DataBackupTab from '../src/components/DataBackupTab.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';

const mount = () => render(h(ConfirmProvider, null, h(DataBackupTab, { showNotify: vi.fn(), onGoToHistory: vi.fn() })));
const head = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
const clear = () => Promise.all(db.tables.map((t) => t.clear()));
beforeEach(async () => { cleanup(); localStorage.clear(); await clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('estado al abrir', () => {
  it('Respaldos abierta (Drive, en este teléfono, automáticos plegados) y Mantenimiento cerrada', async () => {
    mount();
    expect(head('Respaldos').getAttribute('aria-expanded')).toBe('true');
    expect(head('Mantenimiento').getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('En este teléfono')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Descargar respaldo' })).toBeTruthy();
    expect(screen.getByText('Restaurar desde archivo')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Automáticos/ }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Revisar datos')).toBeNull();
    expect(screen.queryByText('Importar desde Strong app')).toBeNull();
    expect(screen.queryByText(/Papelera \(/)).toBeNull();
  });
  it('Mantenimiento abierta trae todo: Revisar datos, Papelera, Tus datos, logs, exportar, importar y la zona de peligro CERRADA', async () => {
    mount(); fireEvent.click(head('Mantenimiento'));
    await screen.findByText('Revisar datos');
    expect(screen.getByText(/Papelera \(0\)/)).toBeTruthy();
    expect(await screen.findByText('Tus datos')).toBeTruthy(); // los conteos cargan asíncronos
    expect(screen.getByTestId('export-exercises')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ver logs/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Exportar logs/ })).toBeTruthy();
    expect(screen.getByText('Importar desde Strong app')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Zona de peligro/ }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Resetear toda la app')).toBeNull();
  });
  it('el resumen de Mantenimiento cerrada muestra cuánto hay en la Papelera', async () => {
    await db.trash.add({ kind: 'session', deletedAt: new Date().toISOString(), name: 'x', data: { _id: 1 } });
    await db.trash.add({ kind: 'block', deletedAt: new Date().toISOString(), name: 'y', data: { id: 'b' } });
    mount();
    await waitFor(() => expect(head('Mantenimiento').textContent).toContain('Papelera 2'));
    fireEvent.click(head('Mantenimiento'));
    expect(head('Mantenimiento').textContent).not.toContain('Papelera 2'); // abierta: ya se ve la Papelera
  });
  it('conteos en una línea con singular/plural', async () => {
    await db.history.add({ historyId: 'h', name: 'S', completedAt: '2026-11-01T00:00:00Z', exercises: [] });
    await db.routines.bulkAdd([{ routineId: 'a', name: 'A', exercises: [] }, { routineId: 'b', name: 'B', exercises: [] }]);
    mount(); fireEvent.click(head('Mantenimiento'));
    await waitFor(() => expect(screen.getByTestId('data-counts').textContent).toBe('1 sesión · 2 rutinas · 0 propios'));
  });
});

describe('se recuerda lo que abriste (solo secciones grandes)', () => {
  it('abrir Mantenimiento y cerrar Respaldos se recuerda al volver', async () => {
    mount(); fireEvent.click(head('Mantenimiento')); fireEvent.click(head('Respaldos'));
    expect(JSON.parse(localStorage.getItem('datosSecciones'))).toEqual({ mantenimiento: true, respaldos: false });
    cleanup(); mount();
    expect(head('Respaldos').getAttribute('aria-expanded')).toBe('false');
    expect(head('Mantenimiento').getAttribute('aria-expanded')).toBe('true');
  });
  it('la zona de peligro y los automáticos NO se recuerdan: siempre cerrados al volver', async () => {
    mount(); fireEvent.click(head('Mantenimiento'));
    fireEvent.click(screen.getByRole('button', { name: /Zona de peligro/ }));
    expect(screen.getByText('Resetear toda la app')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Automáticos/ }));
    cleanup(); mount();
    expect(screen.getByRole('button', { name: /Zona de peligro/ }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('button', { name: /Automáticos/ }).getAttribute('aria-expanded')).toBe('false');
    expect(localStorage.getItem('datosSecciones')).not.toMatch(/peligro|autom/i);
  });
  it('sin localStorage (o con basura) funciona con los valores por defecto', async () => {
    localStorage.setItem('datosSecciones', '{no es json');
    mount();
    expect(head('Respaldos').getAttribute('aria-expanded')).toBe('true');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('lleno'); });
    fireEvent.click(head('Mantenimiento'));                     // abre igual aunque no pueda recordarlo
    expect(head('Mantenimiento').getAttribute('aria-expanded')).toBe('true');
  });
});

describe('zona de peligro y respaldo antiguo', () => {
  it('ya no existe "Eliminar respaldo localStorage antiguo" y las fichas de ejercicios (ironCmdrExMeta) no se tocan', async () => {
    localStorage.setItem('ironCmdrExMeta', '{"Sentadilla":{"equipment":"barbell"}}'); localStorage.setItem('IronSuiteDataV14', 'x');
    mount(); fireEvent.click(head('Mantenimiento')); fireEvent.click(screen.getByRole('button', { name: /Zona de peligro/ }));
    expect(screen.queryByText(/localStorage/i)).toBeNull();
    expect(screen.getByText('Resetear toda la app')).toBeTruthy();
    expect(localStorage.getItem('ironCmdrExMeta')).toBe('{"Sentadilla":{"equipment":"barbell"}}');
    expect(localStorage.getItem('IronSuiteDataV14')).toBe('x');
  });
  it('resetear sigue pidiendo escribir BORRAR', async () => {
    mount(); fireEvent.click(head('Mantenimiento')); fireEvent.click(screen.getByRole('button', { name: /Zona de peligro/ }));
    const btn = screen.getByRole('button', { name: /Resetear toda la app/ });
    expect(btn.disabled).toBe(true);
    fireEvent.change(screen.getByPlaceholderText('Escribe BORRAR'), { target: { value: 'BORRAR' } });
    expect(btn.disabled).toBe(false);
  });
});

describe('automáticos con nombre en español', () => {
  it('muestra "Al terminar una sesión" y "Antes de ordenar plantillas", no el valor interno', async () => {
    await db.backups.bulkAdd([
      { version: 1, createdAt: '2026-11-20T12:00:00.000Z', trigger: 'session-completed', data: { history: [], routines: [], customExercises: [], settings: [] } },
      { version: 1, createdAt: '2026-11-20T12:05:00.000Z', trigger: 'pre-routine-dedupe', data: { history: [], routines: [], customExercises: [], settings: [] } },
    ]);
    mount(); fireEvent.click(await screen.findByRole('button', { name: /Automáticos/ }));
    const list = await screen.findByText('Al terminar una sesión');
    expect(list).toBeTruthy(); expect(screen.getByText('Antes de ordenar plantillas')).toBeTruthy();
    expect(screen.queryByText(/session completed|pre routine dedupe/i)).toBeNull();
  });
});
