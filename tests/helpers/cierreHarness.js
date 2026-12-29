// Zona 3, C0: arnés de «lo que se guarda» al cerrar la sesión. Monta App entera, hace el cierre tocando la interfaz y devuelve SOLO datos
// (filas, orden de escrituras, backups, Drive). La interfaz entra por `ui` (un adaptador de verbos): C1 agrega el del diseño nuevo y corre
// los mismos escenarios contra el mismo golden (paridad). El archivo de test declara los dobles (Drive, logger, bloques, backups).
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { vi, expect } from 'vitest';

export const NOW = '2026-11-29T12:00:00Z';
export const START = '2026-11-29T11:15:00.000Z'; // 45 min antes
export const LARGA = '2026-11-28T20:00:00.000Z'; // 16 h: duración inusual

export const st = (id, weight, reps, completed, extra = {}) => ({ id, type: 'normal', weight, reps, rpe: '', completed, ...extra });
export const ex = (id, name, sets, extra = {}) => ({ id, name, equipment: 'barbell', tag: 'main_lift', restSeconds: 120, sets, ...extra });
export const session = (over = {}) => ({ id: 'session-1795953600000', name: 'LEGS', routineId: null, sessionNum: null, contextNotes: '', closingNotes: '',
  startTime: START, phaseEnabledExIds: [], exercises: [ex('e1', 'Sentadilla', [st('a', '100', '5', true), st('b', '90', '5', true)])], ...over });
export const routine = (id, name, exercises, over = {}) => ({ routineId: id, id, name, archived: false, lastPerformed: null,
  exercises: exercises ?? [ex('x1', 'Sentadilla', [st('s1', 80, 5, false), st('s2', 70, 5, false)], { notes: 'Nota del Coach' })], ...over });

// Diseño actual (FinishMissionModal + DurationAlarmModal).
export const UI_ACTUAL = {
  async seedUi(setSetting) { await setSetting('newDesign', false); }, // diseño anterior, encendido a propósito
  async abrir() { fireEvent.click(await screen.findByRole('button', { name: /Finalizar sesión/i })); await screen.findByText('Sesión completada'); },
  sesionAbierta: () => !!screen.queryByRole('button', { name: /Finalizar sesión/i }),
  guardar() { fireEvent.click(screen.getByRole('button', { name: /Guardar en Historial/ })); },
  descartar() { fireEvent.click(screen.getByRole('button', { name: /Descartar sesión/ })); },
  async plantillaNueva() { fireEvent.click(screen.getByText('Guardar como plantilla nueva')); },
  async actualizarPlantilla() { fireEvent.click(screen.getByText(/^Actualizar plantilla /)); },
  async duracionGuardarAsi() { fireEvent.click(await screen.findByText('Sí, guardar así')); },
  async duracionSinRegistrar() { fireEvent.click(await screen.findByText('No registrar duración')); },
  async duracionCorregir(min) {
    fireEvent.click(await screen.findByText('Corregir'));
    fireEvent.change(await screen.findByPlaceholderText('Minutos reales'), { target: { value: String(min) } });
    fireEvent.click(screen.getByText('Guardar con esta duración'));
  },
  async responderBloques(boton) { fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: boton })); },
};

// «Diseño nuevo»: la hoja «Antes de guardar» (C1). El interruptor se enciende con su setting (ver `seedUi`).
const hoja = () => within(screen.getByRole('dialog', { name: 'Antes de guardar' }));
export const UI_NUEVA = {
  async seedUi(setSetting) { await setSetting('newDesign', true); },
  async abrir() { fireEvent.click(await screen.findByRole('button', { name: 'Finalizar' })); await screen.findByRole('dialog', { name: 'Antes de guardar' }); },
  sesionAbierta: () => !!screen.queryByRole('button', { name: 'Finalizar' }),
  guardar() { fireEvent.click(hoja().getByRole('button', { name: 'GUARDAR' })); },
  descartar() { fireEvent.click(hoja().getByRole('button', { name: 'Descartar' })); },
  async plantillaNueva() { fireEvent.click(hoja().getByRole('button', { name: 'Plantilla' })); fireEvent.click(hoja().getByRole('menuitem', { name: 'Guardar como plantilla' })); },
  async actualizarPlantilla() {
    await waitFor(() => { if (!hoja().queryByRole('menuitem')) fireEvent.click(hoja().getByRole('button', { name: 'Plantilla' })); hoja().getByRole('menuitem', { name: /^Actualizar plantilla / }); });
    fireEvent.click(hoja().getByRole('menuitem'));
  },
  async duracionGuardarAsi() { fireEvent.click(await screen.findByRole('button', { name: 'Dejarla así' })); },
  async duracionSinRegistrar() { fireEvent.click(await screen.findByRole('button', { name: 'Guardar sin duración' })); },
  async duracionCorregir(min) {
    fireEvent.change(await screen.findByRole('spinbutton', { name: 'Minutos reales' }), { target: { value: String(min) } });
    fireEvent.click(screen.getByRole('button', { name: 'Usar' }));
  },
  async responderBloques(boton) { fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: boton })); },
};

const stable = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((q) => [q, x[q]])) : x)));
export const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

export async function cierre({ App, db, L, ui = UI_ACTUAL, seed = async () => {}, active = session(), failBlocks = false, fallar = null, drive, settle = 800 }) {
  const hooks = []; const writes = []; const rechazos = [];
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW));
  cleanup(); localStorage.clear(); L.failBlocks = false; L.drive.length = 0;
  const sm = await import('../../src/stores/sessionStore.js');
  sm.cancelPendingSessionPersist(); sm.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null, closeMemory: {} });
  await Promise.all(db.tables.map((t) => t.clear()));
  const { setSetting } = await import('../../src/db/repository.js');
  const previas = process.listeners('unhandledRejection'); process.removeAllListeners('unhandledRejection');
  process.on('unhandledRejection', (e) => rechazos.push(String(e?.message ?? e)));
  try {
    await seed();
    await setSetting('activeSession', active);
    await ui.seedUi?.(setSetting);
    render(createElement(App));
    await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
    await pausa(400); // lo del arranque (migraciones con sus backups)
    const antes = new Set((await db.backups.toArray()).map((b) => b.id));
    for (const t of ['history', 'routines', 'blocks', 'trash', 'backups']) { // no settings: la sesión activa se persiste con retardo
      const table = db[t];
      const c = (pk, obj) => { writes.push(`${t}:create${t === 'backups' ? `(${obj.trigger})` : ''}`); };
      const u = () => { writes.push(`${t}:update`); };
      const d = () => { writes.push(`${t}:delete`); };
      table.hook('creating', c); table.hook('updating', u); table.hook('deleting', d);
      hooks.push(() => { table.hook('creating').unsubscribe(c); table.hook('updating').unsubscribe(u); table.hook('deleting').unsubscribe(d); });
    }
    if (fallar) { // { tabla, op, nth }: la n-ésima escritura lanza, una sola vez
      let n = 0; const evento = fallar.op === 'create' ? 'creating' : 'updating';
      const f = () => { n += 1; if (n === fallar.nth) throw new Error('fallo inyectado'); };
      db[fallar.tabla].hook(evento, f); hooks.push(() => db[fallar.tabla].hook(evento).unsubscribe(f));
    }
    L.failBlocks = failBlocks; L.drive.length = 0;
    await ui.abrir();
    await drive(ui);
    await pausa(settle);
    const filas = async (t) => stable((await db[t].toArray()).map(({ _id, ...r }) => r));
    return {
      history: await filas('history'), routines: await filas('routines'), trash: await filas('trash'),
      backups: (await db.backups.orderBy('createdAt').toArray()).filter((b) => !antes.has(b.id))
        .map((b) => `${b.trigger} h${b.counts.history} r${b.counts.routines}`),
      writes, drive: [...L.drive], sesionAbierta: ui.sesionAbierta(), rechazos,
    };
  } finally {
    hooks.forEach((f) => f()); process.removeAllListeners('unhandledRejection'); previas.forEach((f) => process.on('unhandledRejection', f));
    vi.useRealTimers();
  }
}
