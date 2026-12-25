// @vitest-environment jsdom
// La sesión activa se guarda 500 ms después de cada cambio; al pasar a segundo plano se escribe en el momento.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { db } from '../src/db/database.js';
import { useSessionStore, cancelPendingSessionPersist } from '../src/stores/sessionStore.js';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const guardada = async () => (await db.settings.get('activeSession'))?.value ?? null;
const visibilidad = (estado) => {
  Object.defineProperty(document, 'visibilityState', { value: estado, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
};
const salidas = { 'segundo plano': () => visibilidad('hidden'), pagehide: () => window.dispatchEvent(new Event('pagehide')) };
const store = () => useSessionStore.getState();
const rutina = { name: 'PIERNA', exercises: [{ id: 1, name: 'Sentadilla', equipment: 'barbell', sets: [{ id: 's1', weight: 100, reps: 5, rpe: 8, completed: false }] }] };

beforeEach(async () => {
  cancelPendingSessionPersist();
  await db.settings.clear();
  useSessionStore.setState({ session: null, lastDeleted: null });
});
afterEach(() => { vi.restoreAllMocks(); cancelPendingSessionPersist(); visibilidad('visible'); });

// Una sesión ya escrita en disco, para partir de ahí.
const enCurso = async () => { store().startSession(rutina); await espera(600); expect((await guardada()).name).toBe('PIERNA'); };

describe.each(Object.entries(salidas))('al salir por %s', (_, salir) => {
  it('lo escrito queda guardado sin esperar los 500 ms, igual que el estado en memoria', async () => {
    await enCurso();
    store().updateSet(1, 0, 'weight', 105);
    expect((await guardada()).exercises[0].sets[0].weight).toBe(100); // todavía pendiente
    salir(); await espera(20);
    expect(await guardada()).toEqual(JSON.parse(JSON.stringify(store().session)));
    expect((await guardada()).exercises[0].sets[0].weight).toBe(105);
  });
  it.each(['finishSession', 'discardSession'])('tras %s no revive la sesión, ni después', async (cerrar) => {
    await enCurso();
    store().updateSet(1, 0, 'reps', 6); // un cambio pendiente justo antes de cerrar
    store()[cerrar]();
    salir(); await espera(20);
    expect(await guardada()).toBeNull();
    await espera(600); expect(await guardada()).toBeNull();
  });
});

describe('solo si hay algo pendiente', () => {
  // Cuenta las escrituras: las de Dexie (a los 500 ms) y las transacciones directas (al salir).
  const espiar = () => {
    const nativa = db.backendDB();
    const original = nativa.transaction.bind(nativa);
    const escrituras = vi.fn();
    vi.spyOn(nativa, 'transaction').mockImplementation((...a) => { if (a[1] === 'readwrite') escrituras(); return original(...a); });
    for (const metodo of ['put', 'delete']) {
      const deDexie = db.settings[metodo].bind(db.settings);
      vi.spyOn(db.settings, metodo).mockImplementation((...a) => { escrituras(); return deDexie(...a); });
    }
    return escrituras;
  };
  it('sin cambios no escribe nada', async () => {
    await enCurso();
    const escrituras = espiar();
    visibilidad('hidden'); window.dispatchEvent(new Event('pagehide')); await espera(20);
    expect(escrituras).not.toHaveBeenCalled();
  });
  it('lo adelantado no se escribe otra vez al cumplirse los 500 ms', async () => {
    await enCurso();
    const escrituras = espiar();
    store().updateSet(1, 0, 'weight', 105);
    visibilidad('hidden'); window.dispatchEvent(new Event('pagehide')); await espera(600);
    expect(escrituras).toHaveBeenCalledTimes(1);
  });
  it('volver a primer plano no adelanta nada', async () => {
    await enCurso();
    const escrituras = espiar();
    store().updateSet(1, 0, 'weight', 105);
    visibilidad('visible'); await espera(20);
    expect(escrituras).not.toHaveBeenCalled();
    await espera(600); expect(escrituras).toHaveBeenCalledTimes(1);
  });
});

it('la escritura se pide y se confirma dentro del mismo evento (al salir no hay un turno siguiente)', async () => {
  await enCurso();
  const nativa = db.backendDB();
  const original = nativa.transaction.bind(nativa);
  const commit = vi.fn();
  vi.spyOn(nativa, 'transaction').mockImplementation((...a) => { const tx = original(...a); const c = tx.commit.bind(tx); tx.commit = () => { commit(); c(); }; return tx; });
  store().updateSet(1, 0, 'weight', 105);
  window.dispatchEvent(new Event('pagehide'));
  expect(commit).toHaveBeenCalledTimes(1); // sin ningún await de por medio
});

it('si la escritura directa falla, se escribe por el camino de siempre', async () => {
  await enCurso();
  store().updateSet(1, 0, 'weight', 105);
  vi.spyOn(db, 'backendDB').mockReturnValue(null);
  window.dispatchEvent(new Event('pagehide')); await espera(20);
  expect((await guardada()).exercises[0].sets[0].weight).toBe(105);
});
