// @vitest-environment jsdom
// Equivalencia del refactor E5: monta <App/> entero, recorre la pestaña Historial (sesiones, filtros, tendencias, detalle,
// compartir, editar, borrar, backup) y compara el HTML con el golden capturado ANTES de extraerla
// (tests/golden/history.golden.js, huellas sha256 del HTML).
import 'fake-indexeddb/auto';
import { it, expect, beforeAll, vi, beforeEach } from 'vitest';
import React from 'react';
import { createHash } from 'crypto';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import golden from './golden/history.golden.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
const out = {};
// Textos del interruptor cambiados a propósito al hacerse oficial el nuevo: se devuelven antes de comparar con lo capturado.
const textosCapturados = (html) => html.replace('>Diseño nuevo<', '>Diseño nuevo · en prueba<').replace('volver al anterior cuando', 'volver al actual cuando');
const grab = (k, el) => { out[k] = el ? textosCapturados(el.outerHTML).replace(/ value="[^"]*"/g, '').replace(/, \d{1,2}:\d{2}:\d{2}[^<]*/g, ', <hora>').replace(/>\d+(<\/div><div class="text-\[10px\][^>]*>Logs)/g, '>N$1') : '(no está)'; }; // el atributo value de un input controlado depende del timing de React: se compara la propiedad aparte; la hora y el contador de Logs se normalizan igual que al capturar
const mount = async () => { render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 }); };
const main = () => document.querySelector('main');
const portal = () => document.querySelector('body > div.fixed');
const goHist = () => fireEvent.click(screen.getByRole('button', { name: /^Historial$/i }));
const goTab = (n) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${n}$`, 'i') }));
const mode = (n) => fireEvent.click(within(main()).getByRole('button', { name: n }));
const reset = async () => { cleanup(); localStorage.clear(); const { db } = await import('../src/db/database.js'); await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); };
const st = (w, r, rpe = '8', type = 'normal') => ({ id: `s${w}${r}`, type, weight: w, reps: r, rpe, completed: true });
const hist = () => [
  { historyId: 'h1', name: 'LEGS', completedAt: '2026-11-27T10:00:00Z', durationSec: 3600, exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: [st(140, 5, '8', 'top'), st(125, 6)] },
    { id: 'e2', name: 'Prensa 45°', equipment: 'machine', tag: 'secondary', sets: [st(220, 10)] }] },
  { historyId: 'h2', name: 'TORSO', completedAt: '2026-11-24T10:00:00Z', durationSec: 3000, exercises: [
    { id: 'e3', name: 'Press Banca', equipment: 'barbell', tag: 'main_lift', sets: [st(100, 5, '8', 'top'), st(90, 8)] },
    { id: 'e4', name: 'Jalón al Pecho', equipment: 'cable', tag: 'secondary', sets: [st(60, 10)] }] },
  { historyId: 'h3', name: 'LEGS', completedAt: '2026-11-10T10:00:00Z', exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: [st(135, 5, '8', 'top')] }] },
  { historyId: 'h4', name: 'DL', completedAt: '2026-09-15T10:00:00Z', exercises: [
    { id: 'e5', name: 'Peso Muerto', equipment: 'barbell', tag: 'main_lift', sets: [st(180, 3, '8', 'top')] }] },
  { historyId: 'h5', name: 'ACCESORIOS', completedAt: '2025-08-01T10:00:00Z', exercises: [
    { id: 'e6', name: 'Curl de Bíceps', equipment: 'dumbbell', tag: 'isolation', sets: [st(20, 10)] }] },
];
const sel = (i) => main().querySelectorAll('select')[i];

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

it('el HTML de la pestaña Historial (sesiones, filtros, tendencias, detalle, editar, borrar, exportar) es idéntico al de antes de extraerla', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  const { db } = await import('../src/db/database.js');
  URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {};
  // ── sin sesiones ──
  await mount(); goHist(); await screen.findByText(/Sin sesiones registradas/);
  grab('vacio_sesiones', main());
  mode('Tendencias'); grab('vacio_tendencias', main()); mode('Sesiones');
  fireEvent.click(screen.getByText('Importar Strong')); await screen.findByText('Configuración'); grab('vacio_importar_strong_abre_ajustes', document.querySelector('body > div.fixed'));
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar' })); await waitFor(() => expect(screen.queryByText('Configuración')).toBeNull());
  fireEvent.click(screen.getByText('Iniciar')); await screen.findByRole('button', { name: /Finalizar sesión/i });
  out.vacio_empezar_inicia_sesion = 'ok'; grab('vacio_empezar_header', document.querySelector('header'));
  await reset();

  // ── con sesiones ──
  await db.history.bulkAdd(hist());
  await mount(); goHist(); await screen.findByText('5 sesiones');
  grab('lista_inicial', main());
  fireEvent.click(screen.getByTitle('Descargar respaldo (JSON)')); await screen.findByText('Respaldo descargado'); grab('exportar_backup_toast', screen.getByText('Respaldo descargado').closest('div.fixed'));
  await waitFor(() => expect(screen.queryByText('Respaldo descargado')).toBeNull(), { timeout: 5000 }).catch(() => {});
  const search = main().querySelector('input[type=text]');
  fireEvent.change(search, { target: { value: 'torso' } }); grab('filtro_busqueda_torso', main()); out.filtro_busqueda_value = search.value;
  fireEvent.change(search, { target: { value: 'zzz' } }); grab('filtro_sin_resultados', main());
  fireEvent.click(within(main()).getByText('Limpiar filtros')); grab('filtro_limpiado', main()); out.filtro_limpiado_value = search.value;
  fireEvent.change(sel(0), { target: { value: 'Sentadilla' } }); grab('filtro_ejercicio_sentadilla', main()); out.filtro_ex_value = sel(0).value;
  fireEvent.change(sel(1), { target: { value: 'week' } }); grab('filtro_ejercicio_y_semana', main());
  fireEvent.change(sel(1), { target: { value: 'month' } }); grab('filtro_ejercicio_y_mes', main());
  fireEvent.click(within(main()).getByText('Limpiar filtros'));
  for (const p of ['week', 'month', '3m', '6m', 'year']) { fireEvent.change(sel(1), { target: { value: p } }); grab('periodo_' + p, main()); }
  fireEvent.change(sel(1), { target: { value: 'all' } });
  for (const s of ['oldest', 'volume', 'newest']) { fireEvent.change(sel(2), { target: { value: s } }); grab('orden_' + s, main()); }
  out.opciones_ejercicio = [...sel(0).options].map((o) => o.value).join('|');
  // los filtros viven en App: sobreviven al cambio de pestaña
  fireEvent.change(sel(2), { target: { value: 'volume' } }); fireEvent.change(main().querySelector('input[type=text]'), { target: { value: 'legs' } });
  goTab('Rutinas'); goHist(); grab('filtros_persisten_tras_cambiar_pestana', main()); out.persist_values = [main().querySelector('input[type=text]').value, sel(0).value, sel(1).value, sel(2).value].join('|');
  fireEvent.click(within(main()).getByText('Limpiar filtros'));
  // tendencias
  mode('Tendencias'); grab('tendencias_lista', main());
  fireEvent.click(within(main()).getAllByText(/Sentadilla/)[0]); await waitFor(() => expect(portal()).toBeTruthy()); grab('tendencias_modal_sentadilla', portal());
  fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(portal()).toBeNull());
  goTab('Rutinas'); goHist(); grab('modo_persiste_en_tendencias', main()); mode('Sesiones');
  // tarjeta: menú
  const card = within(main()).getAllByText('LEGS')[0].closest('.cursor-pointer');
  fireEvent.click(card.querySelector('button')); grab('tarjeta_menu_abierto', card);
  fireEvent.click(within(card).getByText('Ver detalle')); await waitFor(() => expect(portal()).toBeTruthy()); grab('detalle_sesion', portal());
  // El modal "Compartir con coach" ahora va en su propio portal al <body> (antes anidado dentro del portal del detalle): el estado se arma con los dos portales.
  const exportPortal = () => [...document.querySelectorAll('body > div.fixed')].find((e) => e.textContent.includes('Compartir con coach'));
  fireEvent.click(within(portal()).getByText('Compartir')); await waitFor(() => expect(exportPortal()).toBeTruthy()); await waitFor(() => expect(within(exportPortal()).queryByText('Generando...')).toBeNull(), { timeout: 5000 });
  { const w = document.createElement('div'); w.append(portal().cloneNode(true), exportPortal().cloneNode(true)); grab('detalle_compartir_modal', w); }
  out.compartir_reporte = exportPortal().querySelector('textarea')?.value ?? '(sin textarea)';
  fireEvent.keyDown(document, { key: 'Escape' });
  grab('detalle_tras_cerrar_compartir', portal());
  if (!portal()) { const c = within(main()).getAllByText('LEGS')[0].closest('.cursor-pointer'); fireEvent.click(c.querySelector('button')); fireEvent.click(within(c).getByText('Ver detalle')); await waitFor(() => expect(portal()).toBeTruthy()); out.detalle_reabierto = 'ok'; }
  // editar desde el detalle
  fireEvent.click(within(portal()).getByText('Editar')); await waitFor(() => expect(document.body.textContent).toMatch(/Guardar|Cancelar/)); grab('editor_sesion', portal());
  fireEvent.click(screen.getByText('Cancelar')); await waitFor(() => expect(portal()).toBeNull()); grab('editor_cancelado_lista', main());
  // editar desde el menú de la tarjeta
  const card2 = within(main()).getAllByText('LEGS')[0].closest('.cursor-pointer');
  fireEvent.click(card2.querySelector('button')); fireEvent.click(within(card2).getByText('Editar')); await waitFor(() => expect(portal()).toBeTruthy()); grab('editor_desde_menu', portal());
  fireEvent.click(screen.getByText('Cancelar')); await waitFor(() => expect(portal()).toBeNull());
  // borrar desde el menú → abre el detalle; confirmar → Papelera
  const card3 = within(main()).getAllByText('TORSO')[0].closest('.cursor-pointer');
  fireEvent.click(card3.querySelector('button')); fireEvent.click(within(card3).getByText('Borrar')); await waitFor(() => expect(portal()).toBeTruthy()); grab('borrar_desde_menu_abre_detalle', portal());
  fireEvent.click(within(portal()).getByTitle('Borrar sesión')); grab('borrar_confirmacion', portal());
  fireEvent.click(within(portal()).getByText('Cancelar')); grab('borrar_cancelado', portal());
  fireEvent.click(within(portal()).getByTitle('Borrar sesión')); fireEvent.click(within(portal()).getByText('Confirmar'));
  await waitFor(() => expect(portal()).toBeNull(), { timeout: 5000 });
  await screen.findByText('4 sesiones'); grab('lista_tras_borrar', main()); out.trash_count = String(await db.trash.count()); out.history_count = String(await db.history.count());
  // Papelera en Ajustes › Datos
  fireEvent.click(screen.getByTitle(/Configuraci/i)); await screen.findByText('Configuración');
  fireEvent.click(screen.getByRole('button', { name: 'Datos' })); fireEvent.click(await screen.findByRole('button', { name: /Mantenimiento/ })); await screen.findByText(/Papelera/);
  grab('papelera_con_sesion_borrada', document.querySelector('body > div.fixed').querySelector('[data-testid=trash-panel]') || document.querySelector('body > div.fixed'));
  expect(Object.keys(out).sort()).toEqual(Object.keys(golden).sort());
  const fingerprint = (v) => (v.length > 40 ? `sha256:${createHash('sha256').update(v).digest('hex')}:${v.length}` : v);
  for (const k of Object.keys(golden)) expect(fingerprint(out[k]), k).toBe(golden[k]);
});
