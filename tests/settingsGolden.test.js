// @vitest-environment jsdom
// Equivalencia del refactor E3: monta <App/> entero, abre Ajustes, recorre sus 4 pestañas e interacciones y compara el
// HTML con el golden capturado ANTES de extraer el modal (tests/golden/settings.golden.js, huellas sha256 del HTML).
import 'fake-indexeddb/auto';
import { it, expect, beforeAll, vi, beforeEach } from 'vitest';
import React from 'react';
import { createHash } from 'crypto';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import golden from './golden/settings.golden.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
const out = {};
// Textos del interruptor cambiados a propósito al hacerse oficial el nuevo: se devuelven antes de comparar con lo capturado.
const textosCapturados = (html) => html.replace('>Diseño nuevo<', '>Diseño nuevo · en prueba<').replace('volver al anterior cuando', 'volver al actual cuando');
const grab = (k, el) => { out[k] = el ? textosCapturados(el.outerHTML).replace(/ value="[^"]*"/g, '').replace(/, \d{1,2}:\d{2}:\d{2}[^<]*/g, ', <hora>').replace(/>\d+(<\/div><div class="text-\[10px\][^>]*>Logs)/g, '>N$1') : '(no está)'; }; // value (timing de React: se compara la propiedad aparte), hora de los backups (zona horaria) y contador de logs (timing) se normalizan
const mount = async () => { render(React.createElement(App)); await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 }); };
const modal = () => screen.getByText('Configuración').closest('div.fixed');
const tabBtn = (n) => screen.getByRole('button', { name: n });
const openSettings = async () => { fireEvent.click(screen.getByTitle(/Configuraci/i)); await screen.findByText('Configuración'); };

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

it('el HTML del modal de Ajustes (4 pestañas e interacciones) es idéntico al de antes de extraerlo', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  const { db } = await import('../src/db/database.js');
  await mount(); await openSettings();
  // Apariencia
  grab('apariencia_inicial', modal());
  fireEvent.click(screen.getAllByRole('button').find((b) => b.getAttribute('title') && b.className.includes('rounded-full') && b.className.includes('w-10') && !b.className.includes('border-white')));
  grab('apariencia_acento_cambiado', modal());
  const toggle = [...modal().querySelectorAll('button[type=button]')].find((b) => b.className.includes('inline-flex'));
  fireEvent.click(toggle); grab('apariencia_editor_apagado', modal());
  fireEvent.click(toggle); grab('apariencia_editor_encendido', modal());
  const radios = screen.getAllByRole('radio');
  fireEvent.click(radios[radios.length - 1]); grab('apariencia_descanso_ultimo', modal());
  fireEvent.click(radios[0]); grab('apariencia_descanso_primero', modal());
  // Equipo
  fireEvent.click(tabBtn('Equipo')); grab('equipo_inicial', modal());
  const bw = modal().querySelector('input[type=number]');
  fireEvent.change(bw, { target: { value: '15' } }); grab('equipo_barra_15', modal()); out.equipo_barra_value = bw.value;
  fireEvent.click(screen.getByRole('button', { name: 'LB' })); grab('equipo_unidad_lb', modal());
  fireEvent.click(screen.getByRole('button', { name: 'KG' }));
  fireEvent.click(screen.getByText('Inventario de discos')); grab('equipo_inventario_abierto', modal());
  fireEvent.click(screen.getAllByText('+2')[0]); fireEvent.click(screen.getAllByText('+2')[0]); fireEvent.click(screen.getAllByText('+2')[3]);
  grab('equipo_mas_dos', modal());
  fireEvent.click(screen.getAllByText('-2')[0]); fireEvent.click(screen.getAllByText('-2')[0]); fireEvent.click(screen.getAllByText('-2')[0]); fireEvent.click(screen.getAllByText('-2')[0]);
  grab('equipo_menos_dos_y_piso', modal());
  fireEvent.click(screen.getAllByText('+2')[screen.getAllByText('+2').length - 1]); grab('equipo_mas_dos_lb', modal());
  // Teclado: estado persistente de "inventario abierto" al cambiar de pestaña
  fireEvent.click(tabBtn('Teclado')); grab('teclado_inicial', modal());
  const sels = modal().querySelectorAll('select');
  fireEvent.change(sels[0], { target: { value: sels[0].options[sels[0].options.length - 1].value } });
  fireEvent.change(sels[1], { target: { value: sels[1].options[0].value } });
  grab('teclado_barra_editada', modal()); out.teclado_values = [...modal().querySelectorAll('select')].map((s) => s.value).join(',');
  fireEvent.click(screen.getAllByText('Resetear')[0]); grab('teclado_barra_reseteada', modal());
  out.teclado_values_reset = [...modal().querySelectorAll('select')].map((s) => s.value).join(',');
  fireEvent.click(tabBtn('Equipo')); grab('equipo_tras_volver_inventario_sigue_abierto', modal());
  // Datos
  fireEvent.click(tabBtn('Datos')); await screen.findByText('Respaldos'); fireEvent.click(await screen.findByRole('button', { name: /Automáticos/ })); await screen.findAllByText('Antes de una migración'); // la lista de backups automáticos carga asíncrona
  grab('datos_vacio', modal());
  // Cerrar (X) y reabrir: pestaña inicial otra vez Apariencia, inventario cerrado
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar' })); await waitFor(() => expect(screen.queryByText('Configuración')).toBeNull());
  out.cerrar_guardar = 'ok';
  await openSettings(); grab('reabierto', modal());
  fireEvent.click(tabBtn('Equipo')); grab('reabierto_equipo_inventario_cerrado', modal());
  fireEvent.keyDown(document, { key: 'Escape' }); await waitFor(() => expect(screen.queryByText('Configuración')).toBeNull());
  out.cerrar_escape = 'ok';
  // Datos con una sesión y una plantilla; ir a Historial desde Datos si hay botón
  cleanup(); await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, encendido a propósito
  await db.history.bulkAdd([{ historyId: 'a', name: 'A', completedAt: '2026-11-20T10:00:00Z', exercises: [] }]);
  await db.routines.bulkAdd([{ routineId: 'r', id: 'r', name: 'R', exercises: [{ id: 'e1', name: 'Sentadilla', sets: [] }] }]);
  await mount(); await openSettings(); fireEvent.click(tabBtn('Datos')); await screen.findByText('Respaldos'); fireEvent.click(await screen.findByRole('button', { name: /Automáticos/ })); await screen.findAllByText('Antes de una migración');
  grab('datos_con_datos', modal());
  expect(Object.keys(out).sort()).toEqual(Object.keys(golden).sort());
  const fingerprint = (v) => (v.length > 40 ? `sha256:${createHash('sha256').update(v).digest('hex')}:${v.length}` : v);
  for (const k of Object.keys(golden)) expect(fingerprint(out[k]), k).toBe(golden[k]);
});
