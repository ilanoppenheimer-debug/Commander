// @vitest-environment jsdom
// Equivalencia del refactor E4: monta <App/> entero, recorre la pestaña Fuerza (Mis 1RM, Calculadora, Placas) y compara
// el HTML con el golden capturado ANTES de extraerla (tests/golden/strength.golden.js, huellas sha256 del HTML).
import 'fake-indexeddb/auto';
import { it, expect, beforeAll, vi, beforeEach } from 'vitest';
import React from 'react';
import { createHash } from 'crypto';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import golden from './golden/strength.golden.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
const out = {};
const grab = (k, el) => { out[k] = el ? el.outerHTML.replace(/ value="[^"]*"/g, '') : '(no está)'; }; // el atributo value de un input controlado depende del timing de React: se compara la propiedad aparte
const mount = async () => { render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 }); };
const q = (sel) => document.querySelector(sel);
const main = () => document.querySelector('main');
const goFuerza = () => fireEvent.click(screen.getByRole('button', { name: /^Fuerza$/i, hidden: false }));
const sub = (n) => fireEvent.click(within(main()).getByRole('button', { name: n }));
const reset = async () => { cleanup(); localStorage.clear(); const { db } = await import('../src/db/database.js'); await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); };
const sets = (...rows) => rows.map(([w, r, rpe], i) => ({ id: `s${i}`, type: i === 0 ? 'top' : 'normal', weight: w, reps: r, rpe: String(rpe), completed: true }));
const hist = () => [
  { historyId: 'h1', name: 'LEGS', completedAt: '2026-11-24T10:00:00Z', exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: sets([140, 5, 8], [125, 6, 8]) },
    { id: 'e2', name: 'Press Banca', equipment: 'barbell', tag: 'main_lift', sets: sets([100, 5, 8]) }] },
  { historyId: 'h2', name: 'LEGS', completedAt: '2026-11-17T10:00:00Z', exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: sets([135, 5, 8], [120, 6, 7.5]) },
    { id: 'e3', name: 'Curl de Bíceps', equipment: 'dumbbell', tag: 'isolation', sets: sets([20, 10, 8]) }] },
  { historyId: 'h3', name: 'TORSO', completedAt: '2026-11-10T10:00:00Z', exercises: [
    { id: 'e2', name: 'Press Banca', equipment: 'barbell', tag: 'main_lift', sets: sets([97.5, 5, 8], [90, 8, 8]) },
    { id: 'e4', name: 'Jalón al Pecho', equipment: 'cable', tag: 'secondary', sets: sets([60, 10, 8]) }] },
];

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

it('el HTML de la pestaña Fuerza (Mis 1RM, Calculadora y Placas) es idéntico al de antes de extraerla', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  const { db } = await import('../src/db/database.js');
  // ── sin datos ──
  await mount(); goFuerza();
  grab('sin_datos_mis1rm', main());
  sub('Calculadora'); grab('sin_datos_calculadora_vacia', main());
  sub('Mis 1RM'); fireEvent.click(screen.getByText('Editar')); grab('sin_datos_modo_edicion', main());
  fireEvent.click(screen.getByText('Listo'));
  sub('Placas'); grab('placas_cargar_inicial', main());
  const peso = main().querySelector('input[type=number]');
  fireEvent.change(peso, { target: { value: '142.5' } }); grab('placas_cargar_142_5', main()); out.placas_cargar_value = peso.value;
  fireEvent.click(within(main()).getByRole('button', { name: 'LB' })); grab('placas_cargar_lb', main());
  fireEvent.click(within(main()).getByRole('button', { name: 'KG' }));
  fireEvent.click(within(main()).getByText('Solo un tipo')); grab('placas_cargar_combinando', main()); fireEvent.click(within(main()).getByText('Combinando (Kg + Lb)'));
  sub('Sumar'); grab('placas_sumar_inicial', main());
  const plateBtns = [...main().querySelectorAll('button')].filter((b) => /^\d+(\.\d+)?$/.test(b.textContent.trim()));
  out.placas_sumar_botones = String(plateBtns.length);
  if (plateBtns.length >= 3) { fireEvent.click(plateBtns[0]); fireEvent.click(plateBtns[2]); grab('placas_sumar_con_discos', main()); const quitar = within(main()).queryByText('Quitar último'); if (quitar) { fireEvent.click(quitar); grab('placas_sumar_quitar_ultimo', main()); } }
  // los sub-tabs de App persisten al cambiar de pestaña principal
  fireEvent.click(screen.getByRole('button', { name: /^Rutinas$/i })); expect(q('main')).toBeTruthy();
  goFuerza(); grab('vuelve_a_placas_sumar', main());
  sub('Fuerza'); grab('vuelve_a_fuerza_mis1rm_reiniciado', main());
  await reset();

  // ── con datos ──
  await db.history.bulkAdd(hist());
  await mount(); goFuerza();
  await waitFor(() => expect(within(main()).queryAllByText(/Sentadilla/).length).toBeGreaterThan(0));
  grab('con_datos_mis1rm_default', main());
  fireEvent.click(screen.getByText('Editar')); grab('con_datos_modo_edicion', main());
  const card = (re) => within(main()).getAllByText(re)[0].closest('[class*="rounded-xl"]');
  fireEvent.click(card(/Jalón al Pecho/)); grab('con_datos_edicion_agrego_jalon', main());
  fireEvent.click(card(/Curl de Bíceps/)); grab('con_datos_edicion_saco_curl', main());
  for (const label of ['A-Z', 'Recientes', '1RM']) { const b = within(main()).queryAllByText(label)[0]; if (b) { fireEvent.click(b); grab('con_datos_orden_' + label, main()); } }
  fireEvent.click(screen.getByText('Listo')); grab('con_datos_tras_editar', main());
  fireEvent.click(within(main()).getAllByText(/Jalón al Pecho/)[0]); grab('con_datos_detalle_jalon', main());
  sub('Calculadora'); grab('con_datos_calculadora_vacia', main());
  const inputs = main().querySelectorAll('input');
  out.calc_n_inputs = String(inputs.length);
  const txt = [...main().querySelectorAll('input')].filter((i) => i.type !== 'number' && i.getAttribute('inputmode') == null);
  const exIn = main().querySelector('input[type=text], input:not([inputmode])');
  if (exIn) { fireEvent.change(exIn, { target: { value: 'Sentadilla' } }); grab('con_datos_calc_buscando', main()); }
  const nums = [...main().querySelectorAll('input[inputmode]')];
  if (nums.length >= 3) {
    fireEvent.change(nums[0], { target: { value: '140' } }); fireEvent.change(nums[1], { target: { value: '5' } }); fireEvent.change(nums[2], { target: { value: '8' } });
    grab('con_datos_calc_con_calculo', main()); out.calc_values = nums.map((n) => n.value).join(',');
  }
  sub('Mis 1RM'); fireEvent.click(within(main()).getAllByText(/Jalón al Pecho/)[0]);
  fireEvent.click(within(main()).getByText('Calcular series de trabajo')); grab('con_datos_desde_detalle_a_calculadora', main());
  const ni = [...main().querySelectorAll('input[inputmode]')]; out.calc_precargada = ni.map((n) => n.value).join(',');
  expect(Object.keys(out).sort()).toEqual(Object.keys(golden).sort());
  const fingerprint = (v) => (v.length > 40 ? `sha256:${createHash('sha256').update(v).digest('hex')}:${v.length}` : v);
  for (const k of Object.keys(golden)) expect(fingerprint(out[k]), k).toBe(golden[k]);
});
