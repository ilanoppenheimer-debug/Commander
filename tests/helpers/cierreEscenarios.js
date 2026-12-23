// Zona 3, C0: los casos del PLAN (docs/design/zona3-cierre/PLAN.md), como datos + verbos del adaptador. Sin textos de la interfaz acá.
import { vi } from 'vitest';
import { st, ex, session, routine, pausa, LARGA } from './cierreHarness.js';

const conTorso = (db) => async () => { await db.routines.add(routine('r-torso', 'TORSO')); };
const deTorso = (over = {}) => session({ name: 'TORSO', routineId: 'r-torso', exercises: [ex('x1', 'Sentadilla', [st('s1', '85', '5', true), st('s2', '75', '6', true)])], ...over });
const tiempo = () => session({ name: 'CORE', exercises: [
  ex('t1', 'Plancha', [st('a', '', '', true, { seconds: 45, targetSeconds: 60, goalSeconds: 50 }), st('b', '', '', true, { seconds: 70 }), st('c', '', '', false, { targetSeconds: 60 })], { equipment: 'bodyweight', tag: 'core' }),
] });
const guardar = async (ui) => ui.guardar();
const conDuracion = (verbo, ...args) => async (ui) => { ui.guardar(); await ui[verbo](...args); };

export const ESCENARIOS = {
  libre: () => ({ drive: guardar }),
  plantilla_de_origen: (db) => ({ seed: conTorso(db), active: deTorso(), drive: guardar }),
  guardar_como_plantilla: () => ({ drive: async (ui) => { await ui.plantillaNueva(); ui.guardar(); } }),
  actualizar_plantilla: (db) => ({ seed: conTorso(db), active: deTorso(), drive: async (ui) => { await ui.actualizarPlantilla(); ui.guardar(); } }),
  // Un ejercicio nuevo cuyo superset quedó de uno: la plantilla lo recibe ya suelto (la actualización usa la sesión podada, no la cruda).
  actualizar_plantilla_superset_roto: (db) => ({
    seed: conTorso(db),
    active: deTorso({ exercises: [
      ex('x1', 'Sentadilla', [st('s1', '85', '5', true)]),
      ex('n1', 'Curl', [st('c1', '20', '10', true)], { supersetId: 'Z' }), ex('n2', 'Remo', [st('r1', '60', '8', false)], { supersetId: 'Z' }),
    ] }),
    drive: async (ui) => { await ui.actualizarPlantilla(); ui.guardar(); },
  }),
  series_sin_marcar: () => ({
    active: session({ exercises: [
      ex('e1', 'Sentadilla', [st('a', '100', '5', true), st('b', '90', '5', false), st('c', '', '', true), st('d', '180', '', false)]),
      ex('e2', 'Press Banca', [st('f', '60', '8', false)]),
    ] }),
    drive: guardar,
  }),
  // «Cortado»: cerrado a mano con series pendientes (finishedAt propio). El último sin hora se cierra con la de la sesión.
  ejercicio_cortado: () => ({
    active: session({ exercises: [
      ex('e1', 'Sentadilla', [st('a', '100', '5', true), st('b', '100', '5', false)], { finishedAt: '2026-11-29T11:30:00.000Z' }),
      ex('e2', 'Remo', [st('c', '60', '8', true)]),
    ] }),
    drive: guardar,
  }),
  superset: () => ({
    active: session({ exercises: [
      ex('e1', 'Sentadilla', [st('a', '100', '5', true)], { supersetId: 'A' }), ex('e2', 'Remo', [st('b', '60', '8', false)], { supersetId: 'A' }),
      ex('e3', 'Press Banca', [st('c', '80', '5', true)], { supersetId: 'B' }), ex('e4', 'Dominadas', [st('d', '0', '8', true)], { supersetId: 'B' }),
    ] }),
    drive: guardar,
  }),
  tiempo: () => ({ active: tiempo(), drive: guardar }),
  tiempo_como_plantilla: () => ({ active: tiempo(), drive: async (ui) => { await ui.plantillaNueva(); ui.guardar(); } }),
  duracion_guardar_asi: () => ({ active: session({ startTime: LARGA }), drive: conDuracion('duracionGuardarAsi') }),
  duracion_sin_registrar: () => ({ active: session({ startTime: LARGA }), drive: conDuracion('duracionSinRegistrar') }),
  duracion_corregida: () => ({ active: session({ startTime: LARGA }), drive: conDuracion('duracionCorregir', 55) }),
  duracion_corregida_con_plantilla: (db) => ({
    seed: conTorso(db), active: deTorso({ startTime: LARGA }),
    drive: async (ui) => { await ui.actualizarPlantilla(); ui.guardar(); await ui.duracionCorregir(55); },
  }),
  bloques_ilegibles_guardar_sin_bloque: (db) => ({
    seed: async () => { await db.blocks.add({ id: 'b1', name: 'B1', status: 'active', appliesTo: ['main_lift'], startedAt: '2026-11-01T00:00:00Z' }); },
    failBlocks: true, drive: async (ui) => { ui.guardar(); await ui.responderBloques('Guardar sin bloque'); },
  }),
  bloques_ilegibles_volver: () => ({ failBlocks: true, drive: async (ui) => { ui.guardar(); await ui.responderBloques('Volver'); } }),
  // Falla a mitad (historial ya escrito, falla la plantilla): la sesión sigue abierta; el segundo toque completa sin duplicar.
  falla_a_mitad: (db) => ({ seed: conTorso(db), active: deTorso(), fallar: { tabla: 'routines', op: 'update', nth: 2 }, drive: async (ui) => { await ui.actualizarPlantilla(); ui.guardar(); } }),
  falla_a_mitad_y_reintento: (db) => ({
    seed: conTorso(db), active: deTorso(), fallar: { tabla: 'routines', op: 'update', nth: 2 },
    drive: async (ui) => { await ui.actualizarPlantilla(); ui.guardar(); await pausa(400); vi.setSystemTime(new Date('2026-11-29T12:00:05Z')); ui.guardar(); },
  }),
};
