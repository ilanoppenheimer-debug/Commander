// @vitest-environment jsdom
// E7: el orden de arranque de la app (migraciones, purga de la Papelera, carga de ajustes, sesión activa, persistencia y
// auto-backup) es una traza ordenada de llamadas. Se capturó de App.jsx ANTES de mover los efectos a hooks
// (tests/golden/boot.golden.js) y debe seguir idéntica: cada llamada se registra al entrar (">") y al resolver ("<"), así
// que también queda fijado cómo se intercalan las que corren en paralelo.
import 'fake-indexeddb/auto';
import { it, expect, vi, beforeAll, afterEach } from 'vitest';
import React from 'react';
import fs from 'fs';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import golden from './golden/boot.golden.js';

const L = vi.hoisted(() => ({ log: [], signedIn: false }));
const wrap = (mod, names, tag = '', withValue = false) => {
  const o = { ...mod };
  for (const n of names) {
    const f = mod[n];
    o[n] = (...a) => {
      const k = `${tag}${n}${n === 'getSetting' || n === 'setSetting' ? `(${a[0]}${withValue && n === 'setSetting' ? '=' + JSON.stringify(a[1]) : ''})` : ''}`;
      L.log.push('> ' + k);
      const r = f(...a);
      if (r && typeof r.then === 'function') return r.then((v) => { L.log.push('< ' + k); return v; });
      L.log.push('< ' + k + ' (sync)');
      return r;
    };
  }
  return o;
};
vi.mock('../src/db/migrations.js', async (io) => wrap(await io(), ['migrateFromLocalStorageIfNeeded', 'fixHardcodedRoutineIds', 'sanitizeInvalidSetValues']));
vi.mock('../src/db/migrations/migrateLegacyModes', async (io) => wrap(await io(), ['migrateLegacyModes']));
vi.mock('../src/db/migrations/migrateMainLiftTags', async (io) => wrap(await io(), ['migrateMainLiftTags']));
vi.mock('../src/db/migrations/migrateAddNotesFields', async (io) => wrap(await io(), ['migrateAddNotesFields']));
vi.mock('../src/db/migrations/migrateMuscleGroups', async (io) => wrap(await io(), ['migrateMuscleGroups']));
vi.mock('../src/db/migrations/migrateBackfillBlock2A', async (io) => wrap(await io(), ['migrateBackfillBlock2A']));
vi.mock('../src/db/migrations/migrateCleanupResidualBlocks', async (io) => wrap(await io(), ['migrateCleanupResidualBlocks']));
vi.mock('../src/db/trash', async (io) => wrap(await io(), ['purgeExpiredTrash']));
vi.mock('../src/db/repository', async (io) => wrap(await io(), ['getSetting', 'setSetting'], '', true));
vi.mock('../src/features/restBackground', async (io) => wrap(await io(), ['setBackgroundMode']));
vi.mock('../src/services/backupService', async (io) => wrap(await io(), ['createBackup']));
// Drive no se toca: se reemplaza por un doble que solo deja rastro (sin red y sin leer el token real).
vi.mock('../src/services/googleDriveService', async (io) => ({
  ...(await io()),
  isSignedIn: async () => { L.log.push('> isSignedIn'); await Promise.resolve(); L.log.push('< isSignedIn'); return L.signedIn; },
  performDriveBackup: async () => { L.log.push('> performDriveBackup'); await Promise.resolve(); L.log.push('< performDriveBackup'); },
}));

let App; let rawSet;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); ({ setSetting: rawSet } = await import('../src/db/repository.js')); });
afterEach(cleanup);
const traces = {};
const clearAll = async () => {
  cleanup(); localStorage.clear();
  const { db } = await import('../src/db/database.js'); await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, encendido a propósito
  const sm = await import('../src/stores/sessionStore.js'); sm.cancelPendingSessionPersist(); sm.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
};
// rawSet está envuelto por el mock: se descarta lo que registre al sembrar
const seed = async (pairs) => { for (const [k, v] of pairs) await rawSet(k, v); };
const boot = async (name, { strict = false, seedPairs = [], signedIn = false, after } = {}) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  await clearAll(); await seed(seedPairs); L.signedIn = signedIn;
  L.log.length = 0;
  const Wrapper = strict ? React.StrictMode : React.Fragment;
  render(React.createElement(Wrapper, null, React.createElement(App)));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 300));
  if (after) { await after(); await new Promise((r) => setTimeout(r, 200)); }
  // el acento queda aplicado en <html> (lo lee el CSS): se agrega al final de la traza
  L.log.push(`<html data-accent=${document.documentElement.dataset.accent}>`);
  traces[name] = [...L.log];
  vi.useRealTimers();
};
// Varios ajustes distintos del valor por defecto A LA VEZ: al terminar la carga se escriben todos en el mismo commit, así que el
// orden de las escrituras de vuelta es el orden de declaración de los efectos de persistencia.
const saved = [['accent', 'blue'], ['restBackgroundMode', 'full'], ['activeTab', 'history'], ['barUnit', 'lb'], ['barWeight', 25],
  ['historyMode', 'stats'], ['showPreSessionPreview', true], ['globalIncrementOverrides', { weight: { barbell: { small: 1, large: 5 } } }],
  ['inventory', { kg: { 20: 6 }, lb: { 45: 2 } }],
  ['activeSession', { id: 's', name: 'X', exercises: [], startTime: '2026-11-29T11:00:00.000Z' }]];
const staleBackup = [['lastBackupDate', '2026-11-01T00:00:00.000Z']];

// Cambia cada ajuste desde la UI y deja el rastro de lo que se escribe
const changeEverything = async () => {
  const settings = () => document.querySelector('body > div.fixed');
  fireEvent.click(screen.getByTitle(/Configuraci/i)); await screen.findByText('Configuración');
  fireEvent.click(screen.getByRole('button', { name: 'Equipo' }));
  fireEvent.change(settings().querySelector('input[type=number]'), { target: { value: '15' } });
  fireEvent.click(screen.getByRole('button', { name: 'LB' }));
  fireEvent.click(screen.getByText('Inventario de discos')); fireEvent.click(screen.getAllByText('+2')[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Apariencia' }));
  fireEvent.click(settings().querySelector('button.w-10.h-10.rounded-full:not(.scale-110)'));
  fireEvent.click([...settings().querySelectorAll('button[type=button]')].find((b) => b.className.includes('inline-flex')));
  const radios = screen.getAllByRole('radio'); fireEvent.click(radios[radios.length - 1]);
  fireEvent.click(screen.getByRole('button', { name: 'Teclado' }));
  const sel = settings().querySelectorAll('select')[0]; fireEvent.change(sel, { target: { value: sel.options[sel.options.length - 1].value } });
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
  fireEvent.click(screen.getByRole('button', { name: /^Historial$/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Tendencias' }));
};

it('arranque con la base vacía', async () => { await boot('vacio'); });
it('arranque con ajustes guardados y una sesión activa', async () => { await boot('guardados', { seedPairs: saved }); });
it('arranque con un modo de descanso viejo y el backup de Drive vencido (con sesión de Drive simulada)', async () => {
  await boot('legacy_y_backup_vencido', { seedPairs: [['restBackgroundMode', 'pip'], ...staleBackup], signedIn: true });
});
it('arranque en StrictMode (como main.jsx) con ajustes guardados', async () => { await boot('strict_guardados', { strict: true, seedPairs: saved }); });
it('arranque en StrictMode con la base vacía', async () => { await boot('strict_vacio', { strict: true }); });
it('cambiar cada ajuste desde la UI escribe lo mismo y en el mismo orden', async () => { await boot('cambios', { after: changeEverything }); });

// StrictMode (solo dev) monta los efectos dos veces: dos cadenas de migración solapadas cuyo entrelazado depende de cómo
// agenda sus tareas fake-indexeddb (cambia bajo carga). Ahí no se fija el entrelazado: se comprueba que se llame lo mismo el
// mismo número de veces y que CADA cadena conserve su orden (la j-ésima aparición de un paso va antes de la j-ésima del siguiente).
// Las escrituras de vuelta (setSetting) quedan fuera del conteo: que ocurran depende de si el render batcheado cae antes o después
// de que alguna de las dos cadenas ponga isSettingsLoaded en true (varía bajo carga). Sin StrictMode son deterministas y los goldens
// exactos las cubren.
const counts = (t) => t.filter((l) => !/setSetting\(/.test(l)).reduce((m, l) => { m[l] = (m[l] || 0) + 1; return m; }, {});
const CADENA_ARRANQUE = [
  '> migrateFromLocalStorageIfNeeded', '< migrateFromLocalStorageIfNeeded', '> fixHardcodedRoutineIds', '< fixHardcodedRoutineIds',
  '> sanitizeInvalidSetValues', '< sanitizeInvalidSetValues', '> migrateLegacyModes', '< migrateLegacyModes',
  '> migrateMainLiftTags', '< migrateMainLiftTags (sync)', '> migrateAddNotesFields', '< migrateAddNotesFields',
  '> migrateMuscleGroups', '< migrateMuscleGroups', '> migrateBackfillBlock2A', '< migrateBackfillBlock2A',
  '> migrateCleanupResidualBlocks', '< migrateCleanupResidualBlocks', '> purgeExpiredTrash', '> getSetting(barWeight)',
];
const CADENA_AJUSTES = ['> purgeExpiredTrash', '< purgeExpiredTrash'];
const CADENA_LECTURAS = ['> getSetting(globalIncrementOverrides)', '< getSetting(globalIncrementOverrides)', '> getSetting(activeSession)', '< getSetting(activeSession)'];
const ordenPorCadena = (t, cadena) => {
  const pos = (l) => t.map((x, i) => (x === l ? i : -1)).filter((i) => i >= 0);
  const malos = [];
  for (let i = 0; i + 1 < cadena.length; i++) {
    const a = pos(cadena[i]); const b = pos(cadena[i + 1]);
    if (a.length !== b.length) { malos.push(`${cadena[i]} (${a.length}) / ${cadena[i + 1]} (${b.length})`); continue; }
    a.forEach((x, j) => { if (!(x < b[j])) malos.push(`${cadena[i]} #${j + 1} no va antes de ${cadena[i + 1]} #${j + 1}`); });
  }
  return malos;
};

it('las trazas de arranque son idénticas a las capturadas antes de mover los efectos', () => {
  if (process.env.BOOT_OUT) fs.writeFileSync(process.env.BOOT_OUT, JSON.stringify(traces, null, 1));
  expect(Object.keys(traces).sort()).toEqual(Object.keys(golden).sort());
  for (const k of Object.keys(golden)) {
    if (k.startsWith('strict_')) continue; // se verifican abajo
    expect(traces[k], k).toEqual(golden[k]); // sin StrictMode: orden exacto, incluidas las llamadas que corren en paralelo
  }
});

it('StrictMode: mismas llamadas, mismo número de veces, y cada cadena de arranque conserva su orden', () => {
  for (const k of Object.keys(golden).filter((x) => x.startsWith('strict_'))) {
    expect(counts(traces[k]), k).toEqual(golden[k].counts);
    for (const cadena of [CADENA_ARRANQUE, CADENA_AJUSTES, CADENA_LECTURAS]) expect(ordenPorCadena(traces[k], cadena), k).toEqual([]);
  }
});
