// @vitest-environment jsdom
// Equivalencia del refactor E6: monta <App/> entero, recorre la pestaña Rutinas (plantillas, menú ⋮, editar nombre, clonar,
// archivar, borrar, iniciar) y compara el HTML con el golden capturado ANTES de extraerla
// (tests/golden/routines.golden.js, huellas sha256 del HTML).
import 'fake-indexeddb/auto';
import { it, expect, beforeAll, vi, beforeEach } from 'vitest';
import React from 'react';
import { createHash } from 'crypto';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import golden from './golden/routines.golden.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
const out = {};
const grab = (k, el) => { out[k] = el ? el.outerHTML.replace(/ value="[^"]*"/g, '').replace(/, \d{1,2}:\d{2}:\d{2}[^<]*/g, ', <hora>').replace(/>\d+(<\/div><div class="text-\[10px\][^>]*>Logs)/g, '>N$1') : '(no está)'; }; // el atributo value de un input controlado depende del timing de React: se compara la propiedad aparte; la hora y el contador de Logs se normalizan igual que al capturar
const mount = async () => { render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 }); };
const main = () => document.querySelector('main');
const portal = () => document.querySelector('body > div.fixed');
const toast = () => document.querySelector('div.fixed.top-4');
const reset = async () => { cleanup(); localStorage.clear(); const sm = await import('../src/stores/sessionStore.js'); sm.cancelPendingSessionPersist(); sm.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null }); const { db } = await import('../src/db/database.js'); await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); };
const st = (w, r, type = 'normal') => ({ id: `s${w}${r}`, type, weight: w, reps: r, rpe: '8', completed: true });
const ex = (id, name, equipment, sets) => ({ id, name, equipment, tag: 'main_lift', sets });
const rt = (id, name, extra = {}) => ({ routineId: id, id, name, exercises: [ex('x1', 'Sentadilla', 'barbell', [{ id: 'a', type: 'top', weight: 100, reps: 5, rpe: '8', completed: false }]), ex('x2', 'Press Banca', 'barbell', [{ id: 'b', type: 'normal', weight: 80, reps: 8, rpe: '', completed: false }])], archived: false, lastPerformed: null, ...extra });
const seed = async (db) => {
  await db.routines.bulkAdd([rt('r1', 'LEGS', { lastPerformed: '2026-11-27T10:00:00Z' }), rt('r2', 'TORSO'), rt('r3', 'DL VIEJA', { archived: true }), rt('r4', 'TORSO', { archived: true })]);
  await db.blocks.add({ id: 'blk1', name: 'Bloque 3A — Intensificación', status: 'active', fase: 'intensificacion_pura', color: '#ef4444', params: { repsRange: [3, 6], rpeRange: [7.5, 8.5] }, sessionsTarget: 8, appliesTo: ['main_lift'], startedAt: '2026-11-01T00:00:00Z' });
  await db.history.bulkAdd([
    { historyId: 'h1', name: 'LEGS', completedAt: '2026-11-27T10:00:00Z', durationSec: 3600, blockIds: ['blk1'], exercises: [ex('x1', 'Sentadilla', 'barbell', [st(140, 5, 'top'), st(125, 6)])] },
    { historyId: 'h2', name: 'TORSO', completedAt: '2026-11-24T10:00:00Z', blockIds: ['blk1'], exercises: [ex('x3', 'Press Banca', 'barbell', [st(100, 5, 'top')])] }]);
};
const rows = () => [...main().querySelectorAll('div.bg-slate-900\\/60.relative')];
// La lista se actualiza por una consulta en vivo de Dexie, DESPUÉS del aviso: antes de mirarla o de actuar sobre una fila se espera a que
// el cambio ya esté en pantalla (sin esto, bajo carga se veía la lista anterior).
const has = (name) => rows().some((x) => (x.querySelector('.truncate')?.textContent ?? '') === name);
const until = (cond) => waitFor(() => expect(cond()).toBe(true), { timeout: 10000 });
const row = (name) => { const r = rows().find((x) => (x.querySelector('.truncate')?.textContent ?? '') === name || x.querySelector('input')?.value === name); if (!r) throw new Error('fila no encontrada: ' + name + ' | filas: ' + rows().map((x) => x.querySelector('.truncate')?.textContent).join(',')); return r; };
const menuOf = (name) => row(name).querySelector('button.w-9');
const openMenu = (name) => fireEvent.click(menuOf(name));
const waitToast = async (txt) => { await screen.findByText(txt); };

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

it('el HTML de la pestaña Rutinas (plantillas, menú, editar, clonar, archivar, borrar, iniciar) es idéntico al de antes de extraerla', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  const { db } = await import('../src/db/database.js');
  URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {};
  // ── vacío ──
  await mount(); grab('vacio_inicial', main());
  fireEvent.click(within(main()).getByText(/Mis plantillas \(0\)/)); grab('vacio_acordeon_abierto', main());
  fireEvent.click(within(main()).getByText(/Archivadas \(0\)/)); grab('vacio_archivadas', main());
  fireEvent.click(within(main()).getByText('Activas'));
  fireEvent.click(within(main()).getByText('Nueva')); await waitFor(() => expect(portal()).toBeTruthy()); grab('nueva_abre_editor_previo', portal());
  out.nueva_en_db = String(await db.routines.count());
  fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(portal()).toBeNull());
  grab('vacio_tras_nueva', main());
  fireEvent.click(within(main()).getByText('Contexto para el Coach')); await waitFor(() => expect(portal()?.querySelector('textarea')).toBeTruthy()); grab('modal_contexto_coach', portal()); // espera al texto cargado (antes se podía capturar el "Leyendo datos locales…")
  fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(portal()).toBeNull());
  fireEvent.click(within(main()).getByText('Importar rutina del Coach')); await waitFor(() => expect(portal()).toBeTruthy()); grab('modal_importar', portal());
  fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(portal()).toBeNull());
  fireEvent.click(within(main()).getByText(/Respaldo completo/)); await screen.findByText('Respaldo descargado'); grab('backup_toast', toast());
  await reset();

  // ── con plantillas, historial y bloque ──
  await seed(db);
  await mount(); await screen.findByText(/Bloque 3A/);
  grab('datos_inicial', main());
  fireEvent.click(within(main()).getByText(/Bloque 3A/)); const bk = () => document.querySelector('div.fixed.inset-0.bg-black\\/70'); await waitFor(() => expect(bk()).toBeTruthy()); await screen.findByText(/Reporte/i).catch(() => {}); grab('bloque_reporte', bk().nextElementSibling);
  fireEvent.click(bk()); await waitFor(() => expect(bk()).toBeNull());
  fireEvent.click(within(main()).getByText(/Mis plantillas \(2\)/)); grab('datos_activas', main());
  fireEvent.click(within(main()).getByText(/Archivadas \(2\)/)); grab('datos_archivadas', main());
  fireEvent.click(within(main()).getByText('Activas'));
  // menú ⋮ (abre hacia abajo / hacia arriba)
  openMenu('LEGS'); grab('menu_abierto_abajo', row('LEGS'));
  fireEvent.click(menuOf('LEGS')); // cerrar (toggle)
  grab('menu_cerrado_con_boton', row('LEGS'));
  const rect = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { return { bottom: 700, top: 660, left: 0, right: 0, width: 0, height: 40 }; };
  openMenu('LEGS'); grab('menu_abierto_arriba', row('LEGS')); Element.prototype.getBoundingClientRect = rect;
  fireEvent.click(menuOf('LEGS'));
  // editar nombre
  openMenu('LEGS'); fireEvent.click(within(row('LEGS')).getByText('Editar nombre')); grab('editar_nombre_abierto', row('LEGS'));
  const inp = row('LEGS').querySelector('input'); out.editar_nombre_value = inp.value;
  fireEvent.change(inp, { target: { value: 'TORSO' } }); // duplicado de una activa
  fireEvent.click(main().querySelector('input').closest('div.relative').querySelector('button.p-1\\.5')); await screen.findByText(/Ya hay una plantilla activa llamada "TORSO"/); grab('editar_nombre_duplicado_toast', toast()); grab('editar_nombre_sigue_abierto', main().querySelector('input').closest('div.bg-slate-900\\/60'));
  fireEvent.change(inp, { target: { value: 'LEGS NUEVA' } }); fireEvent.click(main().querySelector('input').closest('div.relative').querySelector('button.p-1\\.5'));
  await screen.findByText('Nombre actualizado.'); await until(() => has('LEGS NUEVA')); grab('editar_nombre_guardado', main());
  // clonar
  openMenu('LEGS NUEVA'); fireEvent.click(within(row('LEGS NUEVA')).getByText('Clonar')); await screen.findByText('Plantilla clonada'); await until(() => has('LEGS NUEVA (copia)')); grab('clonar_toast', toast()); grab('clonar_lista', main());
  out.clon_en_db = String(await db.routines.count());
  // archivar
  openMenu('LEGS NUEVA'); fireEvent.click(within(row('LEGS NUEVA')).getByText('Archivar')); await screen.findByText('Plantilla archivada.'); await until(() => !has('LEGS NUEVA')); grab('archivar_lista', main());
  fireEvent.click(within(main()).getByText(/Archivadas \(3\)/)); grab('archivadas_con_la_nueva', main());
  // desarchivar con nombre repetido de una activa (TORSO está activa y archivada)
  openMenu('TORSO'); out.filas_archivadas = rows().map((x) => x.querySelector('.truncate')?.textContent).join('|');
  fireEvent.click(within(row('TORSO')).getByText('Desarchivar')); await screen.findByText(/Ya hay una plantilla activa «TORSO»/); grab('desarchivar_repetido_toast', toast());
  // desarchivar OK
  openMenu('DL VIEJA'); fireEvent.click(within(row('DL VIEJA')).getByText('Desarchivar')); await screen.findByText('Plantilla restaurada.'); await until(() => !has('DL VIEJA')); grab('desarchivar_ok_lista', main());
  // borrar → Papelera
  fireEvent.click(within(main()).getByText('Activas')); await until(() => has('DL VIEJA'));
  openMenu('DL VIEJA'); fireEvent.click(within(row('DL VIEJA')).getByText('Borrar')); await waitFor(() => expect(portal()).toBeTruthy()); grab('borrar_dialogo', portal());
  fireEvent.click(within(portal()).getByText('Cancelar')); await waitFor(() => expect(portal()).toBeNull()); grab('borrar_cancelado_lista', main());
  openMenu('DL VIEJA'); fireEvent.click(within(row('DL VIEJA')).getByText('Borrar')); await waitFor(() => expect(portal()).toBeTruthy());
  fireEvent.click(within(portal()).getByText('Confirmar')); await screen.findByText('Plantilla enviada a la Papelera (30 días).'); await until(() => !has('DL VIEJA')); grab('borrar_toast', toast()); grab('borrar_lista', main());
  out.trash_count = String(await db.trash.count()); out.routines_count = String(await db.routines.count());
  // iniciar desde plantilla: con editor previo activado
  const { setSetting } = await import('../src/db/repository.js');
  fireEvent.click(within(row('TORSO')).getByTitle('Iniciar'));
  await screen.findByRole('button', { name: /Finalizar sesión/i }); grab('iniciar_directo_header', document.querySelector('header')); out.iniciar_directo = 'ok';
  await reset();
  await seed(db); await setSetting('showPreSessionPreview', true);
  await mount(); await screen.findByText(/Bloque 3A/);
  fireEvent.click(within(main()).getByText(/Mis plantillas \(2\)/));
  fireEvent.click(within(row('TORSO')).getByTitle('Iniciar')); await waitFor(() => expect(portal()).toBeTruthy()); grab('iniciar_con_editor_previo', portal());
  fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(portal()).toBeNull());
  fireEvent.click(within(main()).getByText('Entrenamiento Libre')); await screen.findByRole('button', { name: /Finalizar sesión/i }); out.libre_inicia = 'ok'; grab('libre_header', document.querySelector('header'));
  expect(Object.keys(out).sort()).toEqual(Object.keys(golden).sort());
  const fingerprint = (v) => (v.length > 40 ? `sha256:${createHash('sha256').update(v).digest('hex')}:${v.length}` : v);
  for (const k of Object.keys(golden)) expect(fingerprint(out[k]), k).toBe(golden[k]);
});
