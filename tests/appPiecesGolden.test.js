// @vitest-environment jsdom
// Equivalencia del refactor E2: monta <App/> entero, lleva las piezas extraídas a estados reproducibles y compara su
// HTML con el golden capturado ANTES de moverlas (tests/golden/appPieces.golden.js).
import 'fake-indexeddb/auto';
import { it, expect, beforeAll, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { oldActiveSession } from './fixtures/oldActiveSession.js';
import golden from './golden/appPieces.golden.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
const out = {};
const grab = (k, el) => { out[k] = el ? el.outerHTML.replace(/ value="[^"]*"/g, '') : '(no está)'; }; // el atributo value de un input controlado depende del timing de React: se compara la propiedad aparte
const q = (sel) => document.querySelector(sel);
const mount = async () => { render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 }); };
const reset = async () => { cleanup(); const { db } = await import('../src/db/database.js'); await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); };

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

it('el HTML de header, nav, toast, banner y alarma de duración es idéntico al de antes de extraerlos', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  const { db } = await import('../src/db/database.js');
  const { setSetting } = await import('../src/db/repository.js');

  // 1) vacío
  await mount(); grab('header_vacio', q('header')); grab('nav_vacio', q('nav')); await reset();
  // 2) con historial
  await db.history.bulkAdd([{ historyId: 'a', name: 'A', completedAt: '2026-11-20T10:00:00Z', exercises: [] }, { historyId: 'b', name: 'B', completedAt: '2026-11-25T10:00:00Z', exercises: [] }]);
  await mount(); grab('header_con_historial', q('header')); await reset();
  // 3) sesión activa: header, nav (en Rutinas y en Historial), clic en logo
  await setSetting('activeSession', oldActiveSession());
  await mount(); await screen.findByText('Sesión activa');
  grab('header_entrenando', q('header')); grab('nav_entrenando_en_rutinas', q('nav'));
  fireEvent.click(screen.getByRole('button', { name: /^Historial$/i })); await waitFor(() => expect(screen.getByText(/Sin sesiones registradas/)).toBeTruthy());
  grab('nav_entrenando_en_historial', q('nav'));
  fireEvent.click(screen.getByRole('button', { name: /^Rutinas$/i }));
  // 4) toast con acción: borrar una serie
  await waitFor(() => expect(screen.getAllByLabelText('Borrar serie').length).toBeGreaterThan(0));
  fireEvent.click(screen.getAllByLabelText('Borrar serie')[0]);
  await waitFor(() => expect(screen.getByText('Serie borrada')).toBeTruthy());
  grab('toast_con_accion', screen.getByText('Serie borrada').closest('div.fixed'));
  fireEvent.click(screen.getByText('Serie borrada')); // tocar el texto lo cierra
  await waitFor(() => expect(screen.queryByText('Serie borrada')).toBeNull());
  out.toast_cerrado = 'ok';
  await reset();
  // 5) alarma de duración (sesión abierta hace 14 h) y 6) banner post-sesión
  await setSetting('activeSession', { ...oldActiveSession(), startTime: new Date(Date.now() - 14 * 3600000).toISOString() });
  await mount(); fireEvent.click(await screen.findByRole('button', { name: /Finalizar sesión/i }));
  fireEvent.click(await screen.findByRole('button', { name: /Guardar en Historial/i }));
  await screen.findByText('Duración inusual');
  grab('alarma_inicial', screen.getByText('Duración inusual').closest('div.fixed'));
  fireEvent.click(screen.getByText('Corregir'));
  await screen.findByPlaceholderText('Minutos reales');
  grab('alarma_corrigiendo', screen.getByText('Duración inusual').closest('div.fixed'));
  fireEvent.change(screen.getByPlaceholderText('Minutos reales'), { target: { value: '55' } });
  grab('alarma_con_minutos', screen.getByText('Duración inusual').closest('div.fixed')); out.alarma_minutos_value = screen.getByPlaceholderText('Minutos reales').value;
  fireEvent.click(screen.getByText('Volver'));
  await screen.findByText('Sí, guardar así');
  fireEvent.click(screen.getByText('Sí, guardar así'));
  await screen.findByText('¿Enviar el reporte al Coach?');
  grab('banner_post_sesion', screen.getByText('¿Enviar el reporte al Coach?').closest('div.fixed'));
  grab('nav_con_banner', q('nav'));
  fireEvent.click(screen.getByText('Enviar'));
  await waitFor(() => expect(screen.queryByText('¿Enviar el reporte al Coach?')).toBeNull());
  await screen.findByText('Compartir con coach'); // "Enviar" abre el reporte de la sesión recién guardada
  out.banner_enviar_abre_reporte = 'ok';
  expect(Object.keys(out).sort()).toEqual(Object.keys(golden).sort());
  for (const k of Object.keys(golden)) expect(out[k], k).toBe(golden[k]);
});
