// @vitest-environment jsdom
// Zona 4, R2: copiar contexto → pegar rutina (solo «Diseño nuevo»).
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { createElement } from 'react';
import { within, render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { cycleState, copiadoHace, copyText, readCopiedAt, COPIED_AT_KEY } from '../src/components/routines/copyCycle.js';

vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));
// El generador real, con un freno y un fallo a pedido.
const freno = vi.hoisted(() => ({ espera: null, falla: false, llamadas: 0 }));
vi.mock('../src/utils/routineImport/contextGenerator', async (orig) => {
  const real = await orig();
  return { ...real, generateCoachContext: async () => { freno.llamadas += 1; if (freno.espera) await freno.espera; if (freno.falla) throw new Error('boom'); return real.generateCoachContext(); } };
});

let App; let db; let setSetting; let sessions; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js'));
  ({ setSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});

const AHORA = Date.parse('2026-11-29T15:00:00Z');
const MIN = 60000; const HORA = 60 * MIN;
let portapapeles; let permitido; let viejoMetodo;
const preparar = () => {
  portapapeles = []; permitido = true; viejoMetodo = false;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { if (!permitido) throw new Error('NotAllowedError'); portapapeles.push(t); } } });
  document.execCommand = vi.fn(() => viejoMetodo);
  Object.assign(freno, { espera: null, falla: false, llamadas: 0 });
};
afterEach(() => { cleanup(); vi.useRealTimers(); design.setState({ newDesign: false }); });

const set = { id: 's1', type: 'top', weight: 100, reps: 5, rpe: '8', completed: true };
const ex = { id: 'x1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: [set] };
const DATOS = {
  routines: [{ routineId: 'r1', id: 'r1', name: 'LEGS', exercises: [ex], archived: false, lastPerformed: null }],
  blocks: [{ id: 'b1', name: 'Bloque 6A — Resiliencia', status: 'active', color: '#2563c9', appliesTo: ['main_lift'], startedAt: '2026-11-01T00:00:00Z' }],
  history: [{ historyId: 'h1', name: 'LEGS', completedAt: '2026-11-28T15:00:00Z', blockIds: ['b1'], exercises: [ex] }],
};

const montar = async ({ datos = DATOS, nuevo = true, conservar = false } = {}) => {
  if (!conservar) { // conservar = «recargar la app»: misma base y mismo localStorage
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA);
    localStorage.clear(); preparar();
    await Promise.all(db.tables.map((t) => t.clear()));
    for (const [t, filas] of Object.entries(datos)) await db[t].bulkAdd(structuredClone(filas));
    await setSetting('newDesign', nuevo);
  }
  sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
  render(createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (!nuevo) return;
  click(await screen.findByRole('button', { name: /^Iniciar entrenamiento/ }));
  await screen.findByRole('button', { name: /PEGAR RUTINA/ });
  if (datos.history?.length) await screen.findByTestId('total');
};
const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const volt = () => ['COPIAR CONTEXTO', 'PEGAR RUTINA'].filter((t) => screen.queryByText(t)?.closest('button')?.className.includes('bg-volt'));
const copiado = () => screen.queryByTestId('copiado');
const caja = () => document.querySelector('[role="dialog"] textarea') || document.querySelector('body > div.fixed textarea');
const hoja = () => screen.queryByRole('dialog', { name: 'Contexto' });
const verHoja = () => screen.findByRole('dialog', { name: 'Contexto' });
const pestaña = (name) => screen.getByRole('tab', { name });
const copiar = async () => { click(boton(/COPIAR CONTEXTO/)); await waitFor(() => expect(copiado()).toBeTruthy()); };
const cerrar = async () => { fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(hoja()).toBeNull()); };
const minutos = async (ms) => { vi.setSystemTime(Date.now() + ms); await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); };

describe('el ciclo (puro)', () => {
  const h = (ms) => [{ completedAt: new Date(ms).toISOString() }];
  const t = AHORA;
  it('qué paso va en volt', () => {
    expect(cycleState({ copiedAt: null, history: h(t - HORA), now: t })).toEqual({ copied: false, volt: 'copiar' });
    expect(cycleState({ copiedAt: null, history: [], now: t })).toEqual({ copied: false, volt: 'pegar' });
    expect(cycleState({ copiedAt: t - HORA, history: h(t - 2 * HORA), now: t })).toEqual({ copied: true, volt: 'pegar' });
    expect(cycleState({ copiedAt: t - HORA, history: h(t - MIN), now: t })).toEqual({ copied: false, volt: 'copiar' }); // sesión posterior
    expect(cycleState({ copiedAt: t - 24 * HORA + 1, history: h(t - 48 * HORA), now: t }).copied).toBe(true);
    expect(cycleState({ copiedAt: t - 24 * HORA, history: h(t - 48 * HORA), now: t })).toEqual({ copied: false, volt: 'copiar' });
    expect(cycleState({ copiedAt: t + HORA, history: [], now: t }).copied).toBe(false); // reloj cambiado
  });
  it('hace cuánto', () => {
    expect([0, 59 * 1000, MIN, 59 * MIN, HORA, 23 * HORA].map((d) => copiadoHace(t - d, t))).toEqual(['Hace un momento', 'Hace un momento', 'Hace 1 min', 'Hace 59 min', 'Hace 1 h', 'Hace 23 h']);
  });
  it('copiar dice la verdad', async () => {
    preparar(); expect(await copyText('a')).toBe(true); expect(portapapeles).toEqual(['a']);
    permitido = false; expect(await copyText('b')).toBe(false); expect(document.querySelector('textarea')).toBeNull();
    viejoMetodo = true; expect(await copyText('c')).toBe(true);
    document.execCommand = () => { throw new Error('x'); }; expect(await copyText('d')).toBe(false);
  });
  it('la hora guardada: sin almacenamiento o con basura, como si no hubiera', () => {
    localStorage.setItem(COPIED_AT_KEY, 'x'); expect(readCopiedAt()).toBeNull();
    const s = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    expect(readCopiedAt()).toBeNull(); s.mockRestore();
  });
});

describe('copiar con un toque', () => {
  it('copia sin abrir nada, pasa a «copiado» y el volt va a PEGAR', async () => {
    await montar();
    expect(volt()).toEqual(['COPIAR CONTEXTO']);
    await copiar();
    expect(hoja()).toBeNull();
    expect(portapapeles).toHaveLength(1);
    expect(copiado().textContent).toBe('CONTEXTO COPIADOHace un momento ·Ver'); expect(copiado().className).toContain('h-20'); // la pantalla no salta
    expect(volt()).toEqual(['PEGAR RUTINA']);
    expect(localStorage.getItem(COPIED_AT_KEY)).toBe(String(AHORA));
  });

  it('el texto copiado es idéntico al de hoy («Copiar todo» del diseño viejo, con los mismos datos)', async () => {
    await montar({ nuevo: false });
    click(screen.getByText('Contexto para el Coach')); await waitFor(() => expect(caja()?.value).toBeTruthy());
    click(boton('Copiar todo')); await waitFor(() => expect(portapapeles).toHaveLength(1));
    const hoy = portapapeles[0];
    cleanup();
    await montar(); await copiar();
    expect(portapapeles[0]).toBe(hoy);
    expect(hoy).toContain('=== CONTEXTO PARA COACH ===');
  });

  it('tocar de nuevo la tarjeta copia con los datos frescos', async () => {
    await montar(); await copiar();
    await db.history.add({ historyId: 'h0', name: 'TORSO', completedAt: '2026-11-20T15:00:00Z', exercises: [{ ...ex, name: 'Press Banca' }] });
    await minutos(2 * MIN);
    expect(copiado().textContent).toContain('Hace 2 min');
    click(boton('Copiar de nuevo'));
    await waitFor(() => expect(portapapeles).toHaveLength(2));
    expect(portapapeles[1]).not.toBe(portapapeles[0]); expect(portapapeles[1]).toContain('Press Banca');
    await waitFor(() => expect(copiado().textContent).toContain('Hace un momento'));
  });

  it('mientras genera: desactivado, no dice «copiado» y dos toques no generan dos veces', async () => {
    await montar();
    let soltar; freno.espera = new Promise((r) => { soltar = r; });
    const tarjeta = boton(/COPIAR CONTEXTO/);
    await act(async () => { tarjeta.click(); tarjeta.click(); }); // los dos antes de que React desactive el botón
    const espera = await waitFor(() => boton(/COPIANDO…/));
    expect(espera.disabled).toBe(true); expect(espera.className).toContain('h-20'); expect(screen.getByText('Un momento').className).toBe('sr-only'); expect(espera.getAttribute('aria-busy')).toBe('true');
    click(espera);
    expect(copiado()).toBeNull(); expect(portapapeles).toEqual([]); expect(freno.llamadas).toBe(1);
    // cambiar de pestaña no lo cancela
    click(boton('Historial')); soltar();
    await waitFor(() => expect(portapapeles).toHaveLength(1));
    click(boton('Ahora')); click(boton(/^Iniciar entrenamiento/)); await waitFor(() => expect(copiado()).toBeTruthy());
  });

  it('si no se puede generar: aviso y la tarjeta queda para reintentar', async () => {
    await montar(); freno.falla = true;
    click(boton(/COPIAR CONTEXTO/));
    await screen.findByText('No se pudo generar el contexto');
    expect(copiado()).toBeNull(); expect(volt()).toEqual(['COPIAR CONTEXTO']); expect(localStorage.getItem(COPIED_AT_KEY)).toBeNull();
    freno.falla = false; await copiar();
  });

  it('si no se puede copiar: abre el texto ya generado, sin decir «copiado»; copiar desde ahí marca el paso', async () => {
    await montar(); permitido = false;
    click(boton(/COPIAR CONTEXTO/));
    await verHoja();
    expect(caja().value).toContain('=== CONTEXTO PARA COACH ==='); expect(freno.llamadas).toBe(1);
    expect(screen.getByRole('alert').textContent).toBe('No se pudo copiar. Selecciona el texto y cópialo a mano.');
    expect(copiado()).toBeNull(); expect(localStorage.getItem(COPIED_AT_KEY)).toBeNull();
    click(boton('COPIAR')); await act(async () => {});
    expect(screen.queryByText('COPIADO')).toBeNull(); expect(screen.getByRole('alert')).toBeTruthy(); expect(copiado()).toBeNull();
    permitido = true; click(boton('COPIAR'));
    await screen.findByText('COPIADO');
    expect(screen.queryByRole('alert')).toBeNull(); expect(copiado()).toBeTruthy(); expect(volt()).toEqual(['PEGAR RUTINA']);
  });

  it('«Ver» abre el mismo texto que se copió, aunque los datos hayan cambiado; las otras pestañas del modal no marcan', async () => {
    await montar(); await copiar();
    await db.history.add({ historyId: 'h0', name: 'TORSO', completedAt: '2026-11-20T15:00:00Z', exercises: [{ ...ex, name: 'Press Banca' }] });
    click(boton('Ver')); await verHoja();
    expect(caja().value).toBe(portapapeles[0]); expect(freno.llamadas).toBe(1); expect(screen.queryByRole('alert')).toBeNull();
    await minutos(5 * MIN);
    click(pestaña('Tiempos')); await waitFor(() => expect(caja()?.value).toBeTruthy()); expect(caja().value).not.toBe(portapapeles[0]);
    click(boton('COPIAR')); await screen.findByText('COPIADO');
    expect(localStorage.getItem(COPIED_AT_KEY)).toBe(String(AHORA));
    click(pestaña('Contexto')); expect(caja().value).toBe(portapapeles[0]);
  });

  it('al recargar: sigue «copiado», y «Ver» genera el texto de nuevo', async () => {
    await montar(); await copiar(); cleanup();
    await db.history.add({ historyId: 'h0', name: 'TORSO', completedAt: '2026-11-20T15:00:00Z', exercises: [{ ...ex, name: 'Press Banca' }] });
    vi.setSystemTime(AHORA + 10 * MIN);
    await montar({ conservar: true });
    expect(copiado().textContent).toContain('Hace 10 min'); expect(volt()).toEqual(['PEGAR RUTINA']);
    click(boton('Ver')); await waitFor(() => expect(caja()?.value).toContain('Press Banca'));
    expect(document.body.textContent).not.toMatch(/que copiaste|¡Copiado!|COPIADO\b.*Selecciona/);
    expect(freno.llamadas).toBe(2);
  });

  it('la hoja: lo editado se copia tal cual, no se pierde al cambiar de pestaña, y un toque fuera no la cierra', async () => {
    await montar(); await copiar();
    click(boton('Ver')); await verHoja();
    const fuera = () => click(document.querySelector('[data-testid="report-backdrop"]'));
    fireEvent.change(caja(), { target: { value: 'mi contexto' } });
    click(pestaña('Tiempos')); await waitFor(() => expect(caja()?.getAttribute('aria-label')).toBe('Tiempos por ejercicio'));
    expect(caja().value).not.toBe('mi contexto');
    fuera(); expect(hoja()).toBeTruthy(); // hay algo editado, aunque sea en la otra pestaña
    click(pestaña('Contexto')); expect(caja().value).toBe('mi contexto');
    click(boton('COPIAR')); await screen.findByText('COPIADO');
    expect(portapapeles.at(-1)).toBe('mi contexto');
    expect(screen.queryByRole('button', { name: /Compartir|Regenerar/ })).toBeNull();
    click(within(hoja()).getByRole('button', { name: 'Cerrar' })); expect(hoja()).toBeNull();
    click(boton('Ver')); await verHoja(); expect(caja().value).toBe('mi contexto'); // «el mismo que se copió»
    fuera(); expect(hoja()).toBeNull(); // sin editar, tocar fuera cierra
  });

  it('copiar «Tiempos» no marca el ciclo', async () => {
    await montar(); permitido = false;
    click(boton(/COPIAR CONTEXTO/)); await verHoja();
    permitido = true;
    click(pestaña('Tiempos')); await waitFor(() => expect(boton('COPIAR').disabled).toBe(false));
    click(boton('COPIAR')); await screen.findByText('COPIADO');
    expect(localStorage.getItem(COPIED_AT_KEY)).toBeNull(); expect(copiado()).toBeNull();
  });

  it('a las 24 h vuelve a COPIAR', async () => {
    await montar(); await copiar();
    await minutos(23 * HORA); expect(copiado().textContent).toContain('Hace 23 h');
    await minutos(HORA);
    expect(copiado()).toBeNull(); expect(volt()).toEqual(['COPIAR CONTEXTO']);
  });

  it('al guardar una sesión posterior a la copia vuelve a COPIAR', async () => {
    await montar(); await copiar();
    await act(async () => { await db.history.add({ historyId: 'h9', name: 'TORSO', completedAt: new Date(AHORA + HORA).toISOString(), exercises: [ex] }); });
    await waitFor(() => expect(copiado()).toBeNull());
    expect(volt()).toEqual(['COPIAR CONTEXTO']);
  });

  it('sin historial el volt parte en PEGAR RUTINA', async () => {
    await montar({ datos: { routines: DATOS.routines } });
    expect(volt()).toEqual(['PEGAR RUTINA']);
  });

  it('el modal del diseño viejo sigue igual: dice «¡Copiado!» como siempre y no marca el ciclo', async () => {
    await montar({ nuevo: false }); permitido = false;
    click(screen.getByText('Contexto para el Coach')); await waitFor(() => expect(caja()?.value).toBeTruthy());
    click(boton('Copiar todo')); await screen.findByText('¡Copiado!');
    expect(screen.queryByRole('alert')).toBeNull(); expect(localStorage.getItem(COPIED_AT_KEY)).toBeNull();
  });
});
