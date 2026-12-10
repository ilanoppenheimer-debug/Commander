// @vitest-environment jsdom
// PR "detalle de sesión": equivalencia del detalle de sesión respecto de main (golden capturado ANTES de tocar código,
// tests/golden/sessionDetail.golden.js) + los cambios intencionales, afirmados aparte y listados en el PR.
// Con SNAP_OUT=<ruta> no compara: escribe la salida cruda (así se capturó desde main).
import 'fake-indexeddb/auto';
import { it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { createElement as h } from 'react';
import fs from 'fs';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import golden from './golden/sessionDetail.golden.js';

let SessionDetailModal, db;
beforeAll(async () => {
  SessionDetailModal = (await import('../src/components/history/SessionDetailModal.jsx')).default;
  ({ db } = await import('../src/db/database.js'));
});
const out = {};
afterAll(() => { if (process.env.SNAP_OUT) fs.writeFileSync(process.env.SNAP_OUT, JSON.stringify(out, null, 1)); });

const st = (w, r) => ({ id: `s${w}${r}`, type: 'normal', weight: w, reps: r, rpe: 8, completed: true });
const SESSION = {
  historyId: 'h1', name: 'LEGS', completedAt: '2026-11-27T22:02:48Z', durationSec: 3600,
  exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: [st(140, 5), st(125, 6)] },
    { id: 'e2', name: 'Prensa 45°', equipment: 'machine', tag: 'secondary', sets: [st(220, 10), st(220, 10), st(220, 10)] },
  ],
};
const reset = async () => { cleanup(); await Promise.all(db.tables.map((t) => t.clear())); };
beforeEach(reset);

const open = async (session = SESSION, extra = {}) => {
  const props = { session, onClose: vi.fn(), onDeleted: vi.fn(), onEdit: vi.fn(), onOpenTrend: vi.fn(), onGoToRoutines: vi.fn(), ...extra };
  render(h(SessionDetailModal, props));
  await screen.findByText(session.name || 'Entrenamiento Libre');
  return props;
};
const headerDate = () => document.querySelector('span.text-accent-500.font-mono')?.textContent;
const iconBtns = () => [...document.querySelectorAll('button[title]')].map((b) => [b.getAttribute('title'), b.querySelector('svg')?.getAttribute('class')?.match(/lucide-[a-z0-9-]+/)?.[0] ?? null]);
const norm = (rows) => rows.map(({ _id, id, routineId, createdAt, updatedAt, ...r }) => ({
  ...r, id: /^routine-[0-9a-f-]{36}$/.test(id ?? routineId ?? '') ? 'routine-<uuid>' : (id ?? routineId),
  exercises: r.exercises.map((e) => ({ ...e, id: e.id.replace(/\d{10,}/, '<ts>') })),
  createdAt: createdAt ? '<fecha>' : undefined, updatedAt: updatedAt ? '<fecha>' : undefined,
}));

it('textos y botones del detalle (sin plantillas guardadas)', async () => {
  await open();
  out.volumen = [...document.body.querySelectorAll('span.font-mono:not(.text-accent-500)')].map((e) => e.textContent).filter((t) => /^\d/.test(t) && !t.includes('/'));
  out.total = [...document.querySelectorAll('div.text-2xl')].map((e) => e.textContent);
  out.fecha_cabecera = headerDate();
  out.botones_sin_plantillas = iconBtns();
  expect(out.total.length).toBeGreaterThan(0);
});

it('botones del detalle con una plantilla guardada', async () => {
  await db.routines.add({ routineId: 'r-x', id: 'r-x', name: 'Otra', exercises: [] });
  await open();
  await waitFor(() => expect(iconBtns().length).toBeGreaterThan(2));
  out.botones_con_plantillas = iconBtns();
});

it('Guardar como plantilla: lo que se escribe, a dónde navega y cuántas filas quedan', async () => {
  const props = await open();
  fireEvent.click(screen.getByTitle('Guardar como plantilla'));
  await waitFor(() => expect(props.onGoToRoutines).toHaveBeenCalled());
  out.guardar_navega = props.onGoToRoutines.mock.calls;
  out.guardar_cierra = props.onClose.mock.calls.length;
  out.guardar_filas = norm(await db.routines.toArray());
});

it('Guardar como plantilla con el mismo nombre ya existente, y doble toque', async () => {
  await db.routines.add({ routineId: 'r-1', id: 'r-1', name: 'LEGS (Plantilla)', exercises: [], lastPerformed: null });
  const props = await open();
  fireEvent.click(screen.getByTitle('Guardar como plantilla'));
  fireEvent.click(screen.getByTitle('Guardar como plantilla'));
  await waitFor(() => expect(props.onGoToRoutines).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 200));
  out.colision_doble_toque = { nombres: (await db.routines.toArray()).map((r) => r.name).sort(), navega: props.onGoToRoutines.mock.calls.map((c) => c[0]) };
});

it('compara con main: lo que no debe cambiar queda igual y lo que cambia está afirmado', async () => {
  if (process.env.SNAP_OUT) return;
  const g = golden;
  // Sin cambio de comportamiento:
  expect(out.volumen.length).toBe(g.volumen.length);
  expect(out.guardar_cierra).toEqual(g.guardar_cierra);
  expect(out.guardar_filas?.[0]?.exercises).toEqual(g.guardar_filas[0].exercises);
  expect(out.guardar_filas?.[0]?.lastPerformed).toEqual(g.guardar_filas[0].lastPerformed);
  expect(out.guardar_filas?.[0]?.name).toEqual(g.guardar_filas[0].name); // "LEGS (Plantilla)" cuando no hay choque
  expect(out.guardar_navega).toEqual(g.guardar_navega);
  // Cambios intencionales (ver el PR):
  expect(g.volumen).toEqual(['1,450', '6,600']); expect(g.total).toEqual(['5', '8,050']);   // main: separador según el idioma del dispositivo (aquí en-US)
  expect(out.volumen).toEqual(['1.450', '6.600']); expect(out.total).toEqual(['5', '8.050']); // ahora siempre es-CL
  expect(g.fecha_cabecera).toMatch(/^27\/11\/2026, 07:02:48$/);
  expect(out.fecha_cabecera).toBe('27-11-2026, 19:02:48');
  expect(g.botones_sin_plantillas.map((b) => b[0])).not.toContain('Actualizar plantilla con esta sesión');
  expect(g.botones_con_plantillas.find((b) => b[0] === 'Actualizar plantilla origen')?.[1]).toBe('lucide-refresh-cw');
  const nuevo = out.botones_con_plantillas.find((b) => b[0] === 'Actualizar plantilla con esta sesión');
  expect(nuevo?.[1]).toBe('lucide-file-pen-line');
  expect(out.botones_con_plantillas.some((b) => b[0] === 'Actualizar plantilla origen')).toBe(false);
  expect(g.colision_doble_toque.nombres).toEqual(['LEGS (Plantilla)', 'LEGS (Plantilla)', 'LEGS (Plantilla)']);
  expect(out.colision_doble_toque.nombres).toEqual(['LEGS (Plantilla 2)', 'LEGS (Plantilla)']);
  expect(out.colision_doble_toque.navega).toEqual(['LEGS (Plantilla 2)']);
});
