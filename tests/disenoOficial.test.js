// @vitest-environment jsdom
// «Diseño nuevo» es el oficial: sin valor guardado se abre en él; solo un `false` guardado deja el anterior. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';

const L = vi.hoisted(() => ({ espera: null }));
vi.mock('../src/db/migrations.js', async (io) => {
  const m = await io();
  return { ...m, migrateFromLocalStorageIfNeeded: async (...a) => { await L.espera; return m.migrateFromLocalStorageIfNeeded(...a); } };
});

let App; let db; let useDesignStore; let useSessionStore;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx'));
  ({ db } = await import('../src/db/database.js'));
  ({ useDesignStore } = await import('../src/stores/designStore.js'));
  ({ useSessionStore } = await import('../src/stores/sessionStore.js'));
});
const fabrica = () => { useDesignStore.setState({ newDesign: true }); useSessionStore.setState({ session: null, hydrated: false }); delete document.documentElement.dataset.design; }; // como al recargar
beforeEach(async () => { cleanup(); await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear(); L.espera = null; fabrica(); });
afterEach(async () => { cleanup(); await new Promise((r) => setTimeout(r, 50)); });

const design = () => document.documentElement.dataset.design;
const cargando = () => screen.queryByText(/Iniciando base de datos/);
const abrir = async () => { render(h(App)); await waitFor(() => expect(cargando()).toBeNull(), { timeout: 10000 }); await new Promise((r) => setTimeout(r, 200)); };
const sembrar = (pares) => db.settings.bulkPut(Object.entries(pares).map(([key, value]) => ({ key, value })));
const ajustes = async () => Object.fromEntries((await db.settings.toArray()).map((r) => [r.key, r.value]));
const DATOS = { inventory: { kg: { 20: 2 }, lb: {} }, barWeight: 20, barUnit: 'kg', activeTab: 'blocks' };
const conHistorial = () => db.history.add({ historyId: 'a', name: 'LEGS', completedAt: '2026-11-20T10:00:00Z', exercises: [] });

describe('qué diseño abre', () => {
  it('instalación limpia: el nuevo, sin guardar la clave', async () => {
    await abrir();
    expect(design()).toBe('new'); expect(screen.getByRole('button', { name: 'Ahora' })).toBeTruthy();
    expect((await ajustes()).newDesign).toBeUndefined();
  });

  it('guardado en apagado: el anterior', async () => {
    await sembrar({ newDesign: false }); await abrir();
    expect(design()).toBeUndefined(); expect(screen.getByRole('button', { name: /^Rutinas$/i })).toBeTruthy();
    expect((await ajustes()).newDesign).toBe(false);
  });

  it('guardado en encendido: el nuevo', async () => {
    await sembrar({ newDesign: true }); await abrir(); expect(design()).toBe('new');
  });

  it('con datos y sin valor: el nuevo, y abrir no cambia ni agrega nada de lo guardado (inventario y pestaña incluidos)', async () => {
    await sembrar(DATOS); await conHistorial();
    await abrir(); // la primera vez las migraciones dejan sus marcas
    const antes = await ajustes();
    for (const [k, v] of Object.entries(DATOS)) expect(antes[k], k).toEqual(v);
    expect('newDesign' in antes).toBe(false); expect(design()).toBe('new');
    for (const k of ['accent', 'historyMode', 'modes', 'showPreSessionPreview', 'restBackgroundMode', 'globalIncrementOverrides', 'activeModeId']) expect(k in antes, k).toBe(false);
  });
});

describe('sin parpadeo del otro diseño al cargar', () => {
  const frenar = () => { let soltar; L.espera = new Promise((r) => { soltar = r; }); return () => soltar(); };

  it('antes de saber cuál va no se ve nada; con el anterior guardado, nunca aparece el nuevo', async () => {
    await sembrar({ newDesign: false }); const soltar = frenar();
    const vistos = []; const mo = new MutationObserver(() => vistos.push(design()));
    mo.observe(document.documentElement, { attributes: true });
    render(h(App));
    expect(cargando().parentElement.className).toBe('invisible');
    await waitFor(() => expect(cargando().parentElement.className).toContain('bg-slate-950'));
    soltar(); await waitFor(() => expect(cargando()).toBeNull(), { timeout: 10000 });
    mo.disconnect(); expect(vistos).not.toContain('new');
  });

  it('sin valor guardado, la carga ya es la del nuevo', async () => {
    const soltar = frenar(); render(h(App));
    expect(cargando().parentElement.className).toBe('invisible'); expect(design()).toBeUndefined();
    await waitFor(() => expect(cargando().parentElement.className).toContain('bg-ic-bg'));
    expect(design()).toBe('new');
    soltar(); await waitFor(() => expect(cargando()).toBeNull(), { timeout: 10000 });
  });
});

describe('volver al diseño anterior', () => {
  it('pide confirmación: cancelar no cambia; confirmar guarda apagado y deja volver al nuevo en el Ajustes viejo', async () => {
    await abrir();
    fireEvent.click(screen.getByTitle('Ajustes'));
    fireEvent.click(await screen.findByRole('button', { name: 'Más' }));
    const fila = () => screen.getByRole('button', { name: 'Volver al diseño anterior' });
    const dialogo = () => screen.queryByTestId('confirm-dialog');
    fireEvent.click(fila()); await waitFor(() => expect(dialogo().textContent).toContain('¿Volver al diseño anterior?'));
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(dialogo()).toBeNull()); expect(design()).toBe('new');
    fireEvent.click(fila()); fireEvent.click(within(await screen.findByTestId('confirm-dialog')).getByRole('button', { name: 'Volver' }));
    await waitFor(async () => expect((await ajustes()).newDesign).toBe(false));
    expect(design()).toBeUndefined();
    fireEvent.click(await screen.findByRole('switch', { name: 'Diseño nuevo' }));
    await waitFor(async () => expect((await ajustes()).newDesign).toBe(true));
  });
});
