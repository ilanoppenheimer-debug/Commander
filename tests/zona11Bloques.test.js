// @vitest-environment jsdom
// Zona 11 · §3-4: la lista y la hoja de Bloques. Abrir no escribe; cada acción deja en Dexie lo mismo que el modal de
// siempre; el reporte copiado es idéntico. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import App from '../src/App.jsx';
import { BlockEditModal } from '../src/components/blocks/BlockEditModal.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { db } from '../src/db/database.js';
import { setSetting } from '../src/db/repository.js';
import * as sessions from '../src/stores/sessionStore.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { generateBlockReport } from '../src/utils/blockReport.js';
import { agruparBloques, fechasDeBloque, rangosDeBloque, sesionesPorBloque } from '../src/utils/bloquesVista.js';

const AHORA = new Date('2026-12-28T12:00:00-03:00').getTime();
const bloque = (id, name, status, extra = {}) => ({ id, coachId: id, name, status, type: 'custom', appliesTo: ['main_lift'], color: '#22c55e', createdAt: '2026-10-01T12:00:00Z', startedAt: '2026-12-21T12:00:00Z', completedAt: null, sessionsTarget: null, params: {}, ...extra });
const BLOQUES = [
  bloque('act', 'Bloque 6A — Intensificación', 'active', { params: { repsRange: [3, 6], rpeRange: [7.5, 8.5] } }),
  bloque('pau', 'Bloque 4A — Volumen', 'paused', { startedAt: '2026-10-05T12:00:00Z', sessionsTarget: 12 }),
  bloque('bor', 'Bloque 7A — Pico', 'draft', { startedAt: null }),
  bloque('c1', 'Bloque 5B — Base', 'completed', { startedAt: '2026-11-23T12:00:00Z', completedAt: '2026-12-19T12:00:00Z', color: '#3b82f6' }),
  bloque('c2', 'Bloque 5A — Descarga', 'completed', { startedAt: '2026-11-16T12:00:00Z', completedAt: '2026-11-22T12:00:00Z' }),
  bloque('vac', 'Bloque 1A — Sin nada', 'completed', { startedAt: '2025-03-02T12:00:00Z', completedAt: '2025-03-20T12:00:00Z' }),
];
const ses = (historyId, dia, blockId, name = 'TORSO') => ({ historyId, name, completedAt: `${dia}T18:00:00-03:00`, durationSec: 3600, blockIds: blockId ? [blockId] : [], exercises: [{ name: 'Press Banca', equipment: 'barbell', tag: 'main_lift', sets: [{ weight: 80, reps: 5, rpe: 8, completed: true }] }] });
const H = [ses('a', '2026-12-22', 'act'), ses('b', '2026-12-23', 'act', 'PIERNA'), ses('c', '2026-12-10', 'c1'), ses('d', '2026-11-18', 'c2'), ses('e', '2026-12-24', null, 'LIBRE'), ses('f', '2026-10-08', 'pau')];

const click = (el) => fireEvent.click(el);
const boton = (name) => screen.getByRole('button', { name });
const nav = () => screen.getAllByRole('navigation').at(-1);
const lista = () => screen.getByTestId('pantalla-bloques');
const filasDe = (region) => within(within(lista()).getByRole('region', { name: region })).queryAllByTestId('fila-bloque').map((f) => f.textContent);
const hoja = async (name) => (await screen.findAllByRole('dialog', { name }))[0]; // «⋯» lleva el mismo nombre, encima
const escrituras = () => {
  const n = { n: 0 };
  for (const t of db.tables) for (const hook of ['creating', 'updating', 'deleting']) t.hook(hook, () => { n.n += 1; });
  return n;
};
const sembrar = async ({ blocks = BLOQUES, history = H, routines = [] } = {}) => {
  await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
  if (blocks.length) await db.blocks.bulkPut(structuredClone(blocks));
  if (history.length) await db.history.bulkAdd(structuredClone(history));
  if (routines.length) await db.routines.bulkAdd(structuredClone(routines));
  await setSetting('newDesign', true);
};
const montar = async (opts) => {
  await sembrar(opts);
  useDesignStore.setState({ newDesign: false }); sessions.useSessionStore.setState({ session: null, lastDeleted: null });
  render(h(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
};
const abrirLista = async () => {
  click(within(nav()).getByRole('button', { name: 'Historial' }));
  click(await screen.findByRole('button', { name: 'Bloques' }));
  return lista();
};
const abrirDeLista = async (texto, nombre) => {
  click(await within(lista()).findByText(texto));
  return hoja(nombre);
};
const enBloques = async () => Object.fromEntries((await db.blocks.toArray()).map((b) => [b.id, b]));
const copia = () => { const writeText = vi.fn().mockResolvedValue(); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } }); return writeText; };
const confirmar = async (name) => click(within(await screen.findByTestId('confirm-dialog')).getByRole('button', { name }));
const menu = () => click(boton('Opciones del bloque'));
const opciones = (titulo) => within(screen.getAllByRole('dialog', { name: titulo }).at(-1)).getAllByRole('button').map((b) => b.getAttribute('aria-label') || b.textContent);

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('lo puro', () => {
  it('fechas: se omite lo que falta, el año solo si no es el actual, y una fecha sin hora es de ese día', () => {
    const f = (b) => fechasDeBloque(b, AHORA);
    expect(f({ status: 'active', startedAt: '2026-12-21' })).toBe('desde el 21 dic');
    expect(f({ status: 'completed', startedAt: '2026-11-23T12:00:00Z', completedAt: '2026-12-19T12:00:00Z' })).toBe('23 nov – 19 dic');
    expect(f({ status: 'completed', startedAt: '2026-11-16', completedAt: '2026-11-22' })).toBe('16 – 22 nov');
    expect(f({ status: 'completed', startedAt: '2025-12-20', completedAt: '2026-01-10' })).toBe('20 dic 2025 – 10 ene 2026');
    expect(f({ status: 'completed', startedAt: '2025-03-02', completedAt: '2025-03-20' })).toBe('2 – 20 mar 2025');
    expect(f({ status: 'completed', completedAt: '2026-12-19' })).toBe('hasta el 19 dic');
    expect(f({ status: 'archived', startedAt: '2026-12-01' })).toBe('inicio 1 dic');
    expect(f({ status: 'draft' })).toBe('');
  });
  it('reps y RPE, y los grupos de siempre', () => {
    expect(rangosDeBloque(BLOQUES[0])).toBe('3–6 reps · RPE 7,5–8,5');
    expect(rangosDeBloque({ params: { repsRange: [5, 5] } })).toBe('5 reps');
    expect(rangosDeBloque({})).toBe('');
    const g = agruparBloques(BLOQUES, sesionesPorBloque(H));
    expect(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((b) => b.id)]))).toEqual({ active: ['act'], paused: ['pau'], draft: ['bor'], completed: ['c1', 'c2'], archived: ['vac'] });
  });
});

describe('la lista', () => {
  it('En curso, Pausados, Borradores, Anteriores y Archivados plegado; con sus fechas y conteos', async () => {
    await montar();
    await abrirLista();
    await waitFor(() => expect(filasDe('En curso')).toEqual(['6A · Intensificacióndesde el 21 dic2 sesiones']));
    expect(filasDe('Pausados')).toEqual(['4A · Volumendesde el 5 oct1 de 12']);
    expect(filasDe('Borradores')).toEqual(['7A · Pico0 sesiones']);
    expect(filasDe('Anteriores')).toEqual(['5B · Base23 nov – 19 dic1 sesión', '5A · Descarga16 – 22 nov1 sesión']);
    expect(filasDe('Archivados')).toEqual([]);
    click(within(lista()).getByRole('button', { name: /Archivados/ }));
    expect(filasDe('Archivados')).toEqual(['1A · Sin nada2 – 20 mar 20250 sesiones']);
    click(within(lista()).getByRole('button', { name: 'Volver' }));
    expect(screen.queryByTestId('pantalla-bloques')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Historial' })).toBeTruthy();
  });

  it('la barra sigue a la vista y cualquier toque en ella cierra la lista', async () => {
    await montar();
    for (const pestana of ['Historial', 'Progreso', 'Ahora']) {
      await abrirLista();
      click(within(nav()).getByRole('button', { name: pestana }));
      expect(screen.queryByTestId('pantalla-bloques')).toBeNull();
    }
  });

  it('vacía', async () => {
    await montar({ blocks: [], history: [] });
    await abrirLista();
    expect(within(lista()).getByText('Sin bloques')).toBeTruthy();
  });

  it('abrir la lista, la hoja, el «⋯» y el reporte no escribe nada', async () => {
    await montar();
    await waitFor(() => expect(screen.getByTestId('bloque')).toBeTruthy());
    await new Promise((r) => setTimeout(r, 50));
    const antes = JSON.stringify(await db.blocks.toArray());
    const n = escrituras();
    await abrirLista();
    await new Promise((r) => setTimeout(r, 50));
    const despuesDeNavegar = n.n; // cambiar de pestaña guarda el ajuste, como siempre
    await abrirDeLista('6A · Intensificación', '6A · Intensificación');
    await waitFor(() => expect(boton('COPIAR REPORTE').disabled).toBe(false));
    menu(); await screen.findByRole('button', { name: 'Archivar' });
    click(boton('Ver reporte'));
    expect(screen.getByRole('textbox')).toBeTruthy();
    expect(n.n).toBe(despuesDeNavegar);
    expect(JSON.stringify(await db.blocks.toArray())).toBe(antes);
  });
});

describe('la hoja', () => {
  const texto = async (id) => generateBlockReport((await enBloques())[id], await db.history.toArray(), await db.blocks.toArray());

  it('desde «Ahora»: sesiones, fechas, reps y RPE; COPIAR REPORTE copia el texto de generateBlockReport tal cual', async () => {
    const writeText = copia();
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA);
    try {
      await montar();
      click(await screen.findByTestId('bloque'));
      const d = await hoja('6A · Intensificación');
      expect(d.textContent).toContain('2 sesiones · desde el 21 dic');
      expect(d.textContent).toContain('3–6 reps · RPE 7,5–8,5');
      await waitFor(() => expect(boton('COPIAR REPORTE').disabled).toBe(false));
      click(boton('COPIAR REPORTE'));
      await screen.findByRole('button', { name: 'COPIADO' });
      expect(writeText.mock.calls[0][0]).toBe(await texto('act'));
    } finally { vi.useRealTimers(); }
  });

  it('si copiar falla, se abre el texto', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('no')) } });
    await montar();
    click(await screen.findByTestId('bloque'));
    await hoja('6A · Intensificación');
    await waitFor(() => expect(boton('COPIAR REPORTE').disabled).toBe(false));
    click(boton('COPIAR REPORTE'));
    expect((await screen.findByRole('textbox')).value).toContain('Intensificación');
    expect(screen.getByRole('alert').textContent).toContain('No se pudo copiar');
  });

  it('abrir un bloque, cerrar y abrir otro rápido: mientras se genera no se puede copiar, y nunca el texto del otro', async () => {
    const writeText = copia();
    await montar();
    await abrirLista();
    // La generación del primero queda detenida; la del segundo también, hasta que se suelte.
    const soltar = [];
    const real = db.history.toArray.bind(db.history);
    vi.spyOn(db.history, 'toArray').mockImplementation(() => new Promise((res) => { soltar.push(() => real().then(res)); }));
    await abrirDeLista('6A · Intensificación', '6A · Intensificación');
    expect(boton('COPIAR REPORTE').disabled).toBe(true);
    click(screen.getByTestId('hoja-bloque'));
    await abrirDeLista('5B · Base', '5B · Base');
    expect(boton('COPIAR REPORTE').disabled).toBe(true);
    click(boton('COPIAR REPORTE'));
    await act(async () => { soltar[0](); await new Promise((r) => setTimeout(r, 30)); }); // llega tarde el del primero
    expect(boton('COPIAR REPORTE').disabled).toBe(true);
    expect(writeText).not.toHaveBeenCalled();
    await act(async () => { soltar.slice(1).forEach((f) => f()); await new Promise((r) => setTimeout(r, 30)); });
    await waitFor(() => expect(boton('COPIAR REPORTE').disabled).toBe(false));
    click(boton('COPIAR REPORTE'));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).toContain('5B — Base');
    expect(writeText.mock.calls[0][0]).not.toContain('6A — Intensificación');
  });

  it('sin sesiones no hay COPIAR REPORTE, «Ver sus sesiones» ni «Ver reporte»', async () => {
    await montar();
    await abrirLista();
    await abrirDeLista('7A · Pico', '7A · Pico');
    expect(screen.queryByRole('button', { name: /COPIAR|Ver sus sesiones/ })).toBeNull();
    menu();
    await screen.findByRole('button', { name: 'Borrar' });
    expect(opciones('7A · Pico')).not.toContain('Ver reporte');
  });

  it('el «⋯» según el estado', async () => {
    await montar();
    await abrirLista();
    const ver = async (fila, esperado, quitar) => {
      await abrirDeLista(fila, fila); menu();
      if (quitar) await screen.findByRole('button', { name: quitar });
      await waitFor(() => expect(opciones(fila).filter((t) => t !== 'Cerrar')).toEqual(expect.arrayContaining(esperado)));
      const vistas = opciones(fila);
      for (const t of ['Activar', 'Pausar', 'Reanudar', 'Completar', 'Archivar', 'Borrar']) expect(vistas.includes(t)).toBe(esperado.includes(t));
      click(within(screen.getAllByRole('dialog', { name: fila }).at(-1)).getByRole('button', { name: 'Cerrar' }));
      click(screen.getByTestId('hoja-bloque'));
      expect(screen.queryByRole('dialog', { name: fila })).toBeNull();
    };
    await ver('6A · Intensificación', ['Ver reporte', 'Pausar', 'Completar', 'Archivar'], 'Archivar');
    await ver('4A · Volumen', ['Ver reporte', 'Reanudar', 'Completar', 'Archivar'], 'Archivar');
    await ver('7A · Pico', ['Activar', 'Borrar'], 'Borrar');
    await ver('5B · Base', ['Ver reporte', 'Archivar'], 'Archivar');
  });

  it('un archivado con sesiones no ofrece «Archivar»: no haría nada', async () => {
    await montar({ blocks: [bloque('x', 'Viejo', 'archived')], history: [ses('a', '2026-12-22', 'x')] });
    await abrirLista();
    click(within(lista()).getByRole('button', { name: /Archivados/ }));
    await abrirDeLista('Viejo', 'Viejo'); menu();
    await new Promise((r) => setTimeout(r, 100));
    expect(screen.queryByRole('button', { name: /^(Archivar|Borrar)$/ })).toBeNull();
  });
});

describe('las acciones dejan en Dexie lo mismo que el modal de siempre', () => {
  const RUTINAS = [{ routineId: 'p1', id: 'p1', name: 'PULL', blockId: 'act', exercises: [{ id: 'e', name: 'Ej', sets: [] }], createdAt: '2026-10-01T00:00:00Z' }];
  // Sin los ids que la base numera sola (no vuelven a 1 entre una vuelta y otra).
  const estable = (v) => JSON.parse(JSON.stringify(v, (k, x) => (k === '_id' ? undefined : ['startedAt', 'completedAt', 'archivedAt', 'deletedAt'].includes(k) && x && x.startsWith('2026-12-28') ? 'AHORA' : x)));
  const foto = async () => estable({
    blocks: await db.blocks.toArray(), routines: await db.routines.toArray(), 
    trash: (await db.trash.toArray()).map(({ id, ...t }) => t), });
  // Los respaldos que dejó la acción (montar la app deja los de sus migraciones).
  const respaldos = async (antes) => (await db.backups.toArray()).slice(antes).map((b) => b.trigger);
  const conViejo = async (id, datos, pasos) => {
    await sembrar(datos);
    const block = (await enBloques())[id];
    const sesionesDe = sesionesPorBloque(await db.history.toArray()).get(id) || 0;
    let listo = false;
    render(h(ConfirmProvider, null, h(BlockEditModal, { block, sessionsLogged: sesionesDe, onClose: () => {}, onUpdated: () => { listo = true; } })));
    const antes = await db.backups.count();
    await pasos();
    await waitFor(() => expect(listo).toBe(true));
    const r = { ...(await foto()), backups: await respaldos(antes) }; cleanup(); return r;
  };
  const conNuevo = async (id, datos, fila, pasos, listo) => {
    await montar(datos);
    await abrirLista();
    await abrirDeLista(fila, fila); menu();
    const historial = await db.history.toArray();
    const antes = await db.backups.count();
    await pasos();
    await waitFor(listo);
    expect(await db.history.toArray()).toEqual(historial); // ninguna acción toca las sesiones
    const r = { ...(await foto()), backups: await respaldos(antes) }; cleanup(); return r;
  };
  const estado = (id, s) => async () => expect((await enBloques())[id]?.status).toBe(s);
  const casos = [
    ['Pausar', 'act', '6A · Intensificación', async () => click(boton('Pausar')), async () => click(boton('Pausar')), 'paused'],
    ['Reanudar', 'pau', '4A · Volumen', async () => click(boton('Reanudar')), async () => click(boton('Reanudar')), 'active'],
    ['Activar', 'bor', '7A · Pico', async () => click(boton('Activar')), async () => click(boton('Activar')), 'active'],
    ['Completar, con plantillas', 'act', '6A · Intensificación', async () => { click(boton('Completar')); await confirmar('Completar y archivar'); }, async () => { click(boton('Completar bloque')); await confirmar('Completar y archivar'); }, 'completed'],
    ['Archivar', 'act', '6A · Intensificación', async () => { click(await screen.findByRole('button', { name: 'Archivar' })); await confirmar('Archivar'); }, async () => { click(boton('Archivar')); await confirmar('Archivar'); }, 'archived'],
    ['Borrar', 'bor', '7A · Pico', async () => { click(await screen.findByRole('button', { name: 'Borrar' })); await confirmar('Mover a la Papelera'); }, async () => { click(boton('Borrar')); await confirmar('Mover a la Papelera'); }, undefined],
  ];
  it.each(casos)('%s', async (_, id, fila, nuevo, viejo, final) => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA);
    try {
      const datos = { routines: RUTINAS };
      const a = await conViejo(id, datos, viejo);
      const b = await conNuevo(id, datos, fila, nuevo, estado(id, final));
      expect(b.blocks).toEqual(a.blocks); expect(b.routines).toEqual(a.routines);
      expect(b.trash).toEqual(a.trash); expect(b.backups).toEqual(a.backups);
      if (final === 'completed') expect(b.backups).toContain('pre-block-close');
    } finally { vi.useRealTimers(); }
  });

  it('completar SIN plantillas también confirma, y cancelar no escribe nada', async () => {
    await montar();
    await abrirLista();
    await abrirDeLista('6A · Intensificación', '6A · Intensificación'); menu();
    click(boton('Completar'));
    const d = await screen.findByTestId('confirm-dialog');
    expect(d.getAttribute('aria-label')).toBe('¿Completar el bloque?');
    expect(within(d).queryByTestId('confirm-message')).toBeNull();
    const n = escrituras();
    await confirmar('Cancelar');
    await new Promise((r) => setTimeout(r, 50));
    expect(n.n).toBe(0);
    menu(); click(boton('Completar')); await confirmar('Completar');
    await waitFor(estado('act', 'completed'));
    expect((await db.backups.toArray()).map((b) => b.trigger)).toContain('pre-block-close');
  });
});

describe('todo queda al día sin recargar', () => {
  it('pausar, reanudar y completar: la hoja, la lista y «Ahora»', async () => {
    await montar();
    click(await screen.findByTestId('bloque'));
    await hoja('6A · Intensificación'); menu(); click(boton('Pausar'));
    await waitFor(() => expect(screen.queryByTestId('bloque')).toBeNull()); // «Ahora»
    menu(); click(await screen.findByRole('button', { name: 'Reanudar' })); // la misma hoja ya lo ve pausado
    await waitFor(() => expect(screen.getByTestId('bloque')).toBeTruthy());
    click(screen.getByTestId('hoja-bloque'));
    await abrirLista();
    await abrirDeLista('6A · Intensificación', '6A · Intensificación'); menu(); click(boton('Completar')); await confirmar('Completar');
    await waitFor(() => expect(filasDe('Anteriores')[0]).toContain('6A · Intensificación'));
    expect(within(lista()).queryByRole('region', { name: 'En curso' })).toBeNull();
  });

  it('un cambio en el bloque llega al cuadradito de Historial', async () => {
    await montar();
    click(within(nav()).getByRole('button', { name: 'Historial' }));
    const color = () => screen.getAllByTestId('fase')[0].style.backgroundColor;
    await waitFor(() => expect(screen.getAllByTestId('fase').length).toBeGreaterThan(0));
    await act(async () => { await db.blocks.update('act', { color: '#ff0000' }); });
    await waitFor(() => expect(color()).toBe('rgb(255, 0, 0)'));
  });
});

describe('«Ver sus sesiones»', () => {
  const filas = () => screen.getAllByTestId('sesion').map((f) => f.textContent);

  it('Historial filtrado por el bloque, sin búsqueda ni filtros previos; «Limpiar» lo deja sin ninguno; no se guarda', async () => {
    await montar();
    click(within(nav()).getByRole('button', { name: 'Historial' }));
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'libre' } });
    click(boton('Filtrar')); click(boton('Más antigua')); click(boton(/^Ver \d/));
    click(within(nav()).getByRole('button', { name: 'Ahora' }));
    click(await screen.findByTestId('bloque'));
    await hoja('6A · Intensificación');
    click(boton('Ver sus sesiones'));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Historial' })).toBeTruthy());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('searchbox').value).toBe('');
    expect(screen.getByTestId('aplicados').textContent).toBe('6A · IntensificaciónLimpiar');
    expect(filas()).toHaveLength(2);
    // convive con los demás
    click(boton('Filtrar (con filtros)')); click(boton('Más antigua')); click(boton('Ver 2 sesiones'));
    expect(screen.getByTestId('aplicados').textContent).toBe('6A · Intensificación · Más antiguaLimpiar');
    click(boton('Limpiar'));
    expect(screen.queryByTestId('aplicados')).toBeNull();
    expect(filas()).toHaveLength(H.length);
    const guardados = JSON.stringify(await db.settings.toArray());
    expect(guardados).not.toContain('Filtro'); expect(guardados).not.toContain('"block"');
  });

  it('desde la lista también, y la cierra', async () => {
    await montar();
    await abrirLista();
    await abrirDeLista('5B · Base', '5B · Base');
    click(boton('Ver sus sesiones'));
    expect(screen.queryByTestId('pantalla-bloques')).toBeNull();
    expect(screen.getByTestId('aplicados').textContent).toContain('5B · Base');
    expect(filas()).toHaveLength(1);
  });
});
