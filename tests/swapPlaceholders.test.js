// @vitest-environment jsdom
// Caso real (sesión DL del 4-dic) por el MISMO camino que el teléfono: plantilla importada con el parser y el conversor (ids de serie
// `imp-set-<ms>-<n°>` que se REPITEN entre ejercicios), "Iniciar" desde la UI, tocar el nombre "Dominadas" y elegir Remo Mancuerna.
// Los 12.5 × 5 @7 eran VALORES (blanco), no placeholders (gris cursiva). Después del cambio: sin valores del plan en NINGUNA serie, implemento
// de la ficha (Mancuerna, aunque el historial tenga el Remo mal guardado como peso corporal), placeholders del último Remo y, al guardar,
// ninguna serie a medias en el reporte.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { parseRoutineMarkdown } from '../src/utils/routineImport/parser.js';
import { convertImportedToRoutine } from '../src/utils/routineImport/converter.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { routineMd, exBlock } from './fixtures/builders.js';

let App;
beforeAll(async () => { ({ default: App } = await import('../src/App.jsx')); });
afterEach(async () => {
  cleanup();
  const { db } = await import('../src/db/database.js');
  await Promise.all(db.tables.map((t) => t.clear())); await db.settings.put({ key: 'newDesign', value: false }); // diseño anterior, encendido a propósito
  const { cancelPendingSessionPersist, useSessionStore } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});

// DL: Dominadas (3 series PC+12.5 × 5 @7) PRIMERO y Peso Muerto (1 serie) después: sus ids de serie coinciden con los de Dominadas.
const dlRoutine = async () => {
  const md = routineMd({ header: 'nombre: DL\nfecha: 2026-12-04', exercises: [
    exBlock({ name: 'Dominadas', bullets: ['equipo: bodyweight', 'descanso: 120s'], rows: [['normal', 'PC+12.5', '5', '7', '120s'], ['normal', 'PC+12.5', '5', '7', '120s'], ['normal', 'PC+12.5', '5', '7', '120s']] }),
    exBlock({ name: 'Peso Muerto', bullets: ['equipo: barbell', 'descanso: 180s'], rows: [['top', '140', '5', '8', '180s']] }),
  ] });
  const parsed = parseRoutineMarkdown(md);
  expect(parsed.success).toBe(true);
  const r = await convertImportedToRoutine(parsed.routine, {}, {}, 'new', {});
  // El parser numera las series por ejercicio (`imp-set-<ms>-<n°>`): dentro del mismo milisegundo, DOS ejercicios comparten ids de serie. Aquí se fija
  // ese caso (si no, depende de en qué milisegundo cae cada ejercicio).
  r.exercises.forEach((e) => e.sets.forEach((st, i) => { st.id = `imp-set-1796699977341-${i}`; }));
  return r;
};
const remoSession = (equipment) => ({ historyId: 'hist-prev', name: 'DL', completedAt: '2026-12-04T15:00:00Z', exercises: [
  { id: 'e', name: 'Remo Mancuerna', equipment, tag: 'secondary', sets: [{ id: 'a', type: 'normal', weight: '50', reps: '10', rpe: '7', completed: true }, { id: 'b', type: 'normal', weight: '50', reps: '10', rpe: '7', completed: true }] }] });

const start = async ({ historia }) => {
  const { db } = await import('../src/db/database.js');
  const r = await dlRoutine();
  expect(new Set(r.exercises.flatMap((e) => e.sets.map((s) => s.id))).size).toBeLessThan(r.exercises.flatMap((e) => e.sets).length); // los ids de serie SE REPITEN (así viene del import)
  await db.routines.add({ ...r, routineId: r.id });
  if (historia) await db.history.add(remoSession(historia));
  render(React.createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (!screen.queryAllByTitle('Iniciar').length) fireEvent.click(await screen.findByText(/Mis plantillas/));   // el acordeón de plantillas arranca plegado
  fireEvent.click((await screen.findAllByTitle('Iniciar'))[0]);
  await screen.findAllByTitle('Cambiar ejercicio');
};
// Celdas de las series: valores reales (texto blanco) y placeholders (gris cursiva).
const reales = () => [...document.querySelectorAll('span.text-slate-100')].map((e) => e.textContent.trim());
const grises = () => [...document.querySelectorAll('span.italic')].map((e) => e.textContent.trim()).filter((t) => /^[\d.,@]+$/.test(t));
const nombres = () => screen.getAllByTitle('Cambiar ejercicio').map((e) => e.textContent.trim());
const cambiar = async (de, a) => {
  fireEvent.click(screen.getAllByTitle('Cambiar ejercicio').find((e) => e.textContent.trim() === de));   // tocar el nombre, como en el teléfono
  fireEvent.change(await screen.findByPlaceholderText('Buscar ejercicio...'), { target: { value: a } });
  fireEvent.click((await screen.findAllByText(a, { selector: 'span, div, p, button' })).filter((e) => !e.closest('[title="Cambiar ejercicio"]')).at(-1)); // el último: antes puede venir el encabezado de la familia
  await waitFor(() => expect(nombres()).toContain(a));
};
const implemento = () => { const sel = document.querySelectorAll('select')[0]; return sel.options[sel.selectedIndex]?.textContent; };
const sesion = async () => (await import('../src/stores/sessionStore.js')).useSessionStore.getState().session;

beforeEach(async () => { const { db } = await import('../src/db/database.js'); await db.settings.put({ key: 'newDesign', value: false }); }); // diseño anterior, a propósito

describe('Dominadas → Remo Mancuerna con la UI real y una plantilla importada', () => {
  it('antes: los 12.5 × 5 @7 son VALORES en las 3 series (blancos) y están el chip Coach y el implemento Peso Corporal', async () => {
    await start({ historia: 'dumbbell' });
    expect(reales().filter((t) => t === '12.5')).toHaveLength(3);
    expect(implemento()).toMatch(/Peso Corporal/i);
  });

  it('después: NINGUNA serie conserva 12.5 / 5 / @7 (aunque los ids de serie se repitan con Peso Muerto), implemento Mancuerna y la serie 1 sugiere el último Remo en gris', async () => {
    await start({ historia: 'dumbbell' });
    await cambiar('Dominadas', 'Remo Mancuerna');
    const s = await sesion();
    const remo = s.exercises[0];
    expect(remo).toMatchObject({ name: 'Remo Mancuerna', equipment: 'dumbbell', notes: '', decisionAdaptativa: null });
    for (const set of remo.sets) { expect(set.planned).toBeUndefined(); expect([set.weight, set.reps, set.rpe]).toEqual(['', '', '']); }
    expect(reales()).not.toContain('12.5');
    expect(reales()).toEqual(['140', '5', '@8']);              // lo único en blanco es Peso Muerto (su plan, intacto)
    expect(implemento()).toMatch(/Mancuerna/i);
    await waitFor(() => expect(grises()).toEqual(expect.arrayContaining(['50', '10', '@7'])));
    expect(grises()).not.toContain('12.5');
    expect(screen.queryByLabelText('Texto del Coach')).toBeNull();
    expect(screen.getByText(/Top Previo: 50kg x 10/)).toBeTruthy();
  });

  it('historial con el Remo MAL guardado como peso corporal (por el cambio de ejercicio de antes): el implemento es el de la ficha, no el "último usado"', async () => {
    await start({ historia: 'bodyweight' });
    await cambiar('Dominadas', 'Remo Mancuerna');
    expect((await sesion()).exercises[0].equipment).toBe('dumbbell');
    expect(implemento()).toMatch(/Mancuerna/i);
    expect(implemento()).not.toMatch(/Peso Corporal/i);
  });

  it('sin historial de Remo: las casillas quedan vacías (nada en gris) y no hay rastro del plan', async () => {
    await start({ historia: null });
    await cambiar('Dominadas', 'Remo Mancuerna');
    expect(grises()).toEqual([]);
    expect(reales()).toEqual(['140', '5', '@8']);
    expect(screen.queryByText(/Top Previo/)).toBeNull();
  });

  it('guardar: marcar series del Remo sin datos NO deja series a medias en el reporte (solo lo que tiene datos) ni "—"', async () => {
    const { db } = await import('../src/db/database.js');
    await start({ historia: null });
    await cambiar('Dominadas', 'Remo Mancuerna');
    const checks = screen.getAllByLabelText('Completar');
    fireEvent.click(checks[0]); fireEvent.click(checks[1]);    // dos series del Remo, sin valores
    fireEvent.click(screen.getAllByLabelText('Completar').at(-1)); // Peso Muerto: 140 × 5
    fireEvent.click(await screen.findByRole('button', { name: /Finalizar sesión/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Guardar en Historial/i }));
    await waitFor(async () => expect(await db.history.count()).toBe(1));
    const row = (await db.history.toArray())[0];
    expect(row.exercises.map((e) => e.name)).toEqual(['Peso Muerto']);   // el Remo sin datos no se guarda (isSavableSet exige datos)
    const rep = generateSessionReport(row);
    expect(rep).not.toMatch(/—/);
    expect(rep).toMatch(/Series de trabajo: 1|1 series?/i);
  });

  it('al volver a Dominadas vuelve todo lo de antes: 12.5 × 5 @7 en las 3 series, chip Coach, implemento Peso Corporal', async () => {
    await start({ historia: 'dumbbell' });
    await cambiar('Dominadas', 'Remo Mancuerna');
    await cambiar('Remo Mancuerna', 'Dominadas');
    expect(reales().filter((t) => t === '12.5')).toHaveLength(3);
    expect(reales().filter((t) => t === '@7')).toHaveLength(3);
    expect(implemento()).toMatch(/Peso Corporal/i);
    const ex = (await sesion()).exercises[0];
    expect(ex.replacedFrom).toBeUndefined(); expect(ex.sets[0].planned).toEqual({ weight: 'PC+12.5', reps: '5', rpeText: '7' });
  });
});
