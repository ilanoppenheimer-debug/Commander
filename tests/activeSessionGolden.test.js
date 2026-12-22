// @vitest-environment jsdom
// GOLDEN de la sesión activa (refactor de ActiveSession.jsx, frente 1): lleva <ActiveSession/> por secuencias de acciones por la UI y fija, en
// cada estado, el HTML de la vista, el estado del store, los eventos de descanso, los avisos y lo que recibe onFinishMission / onDiscardSession
// (ver tests/helpers/activeSessionHarness.js). Se capturó sobre `main` ANTES de tocar el componente; el refactor debe dejarlo en 0 líneas de diff.
// Incluye comportamiento actual que NO se corrige aquí (p. ej. cambiar ejercicio no limpia las ediciones de pesos derivados).
import 'fake-indexeddb/auto';
import fs from 'fs';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { act, fireEvent } from '@testing-library/react';
import { routineMd, exBlock } from './fixtures/builders.js';
import { boot, T0, writeRaw } from './helpers/activeSessionHarness.js';
import golden from './golden/activeSession.golden.js';

const PB = 'Press Banca'; const KA = 'Extensión Tríceps Katana'; const BA = 'Curl Bayesiano'; const LA = 'Laterales en Polea'; const PL = 'Plancha'; const DO = 'Dominadas';
const out = {};
const rec = async (a, key, opts) => { out[key] = await a.snap(key, opts); };

const BLOCK = { id: 'b1', name: 'Bloque 3A', type: 'intensification', status: 'active', appliesTo: ['main_lift'], color: '#a855f7', sessionsTarget: 12, startedAt: '2026-12-01T00:00:00.000Z', params: { backoffPctOfTop: 0.9, repsRange: [3, 6], rpeRange: [7.5, 8.5] } };
const HISTORY = [{ historyId: 'h-1', name: 'TORSO', completedAt: '2026-12-07T15:00:00.000Z', exercises: [
  { id: 'x1', name: PB, equipment: 'barbell', tag: 'main_lift', sets: [{ type: 'top', weight: '95', reps: '3', rpe: '8', completed: true }, { type: 'back', weight: '85', reps: '5', rpe: '8', completed: true }] },
  { id: 'x2', name: DO, equipment: 'bodyweight', sets: [{ type: 'normal', weight: '10', reps: '6', rpe: '7', completed: true }] },
  { id: 'x3', name: BA, equipment: 'dumbbell', sets: [{ type: 'normal', weight: '20', reps: '10', rpe: '8', completed: true }] },
] }];

let metaMod;
const meta = () => { // metadata de ejercicios (localStorage): el boot la limpia y la vuelve a aplicar
  metaMod.saveExerciseMeta(PB, { defaultTag: 'main_lift' });
  metaMod.saveExerciseMeta('Press Banca con Pausa', { defaultTag: 'main_lift' });
  metaMod.setMeasurement(PL, 'time');
};
const E = (name, equipo, rows, extra = []) => exBlock({ name, bullets: [`equipo: ${equipo}`, 'descanso: 120s', ...extra], rows });
const MD = routineMd({ header: 'nombre: TORSO\nfecha: 2026-12-14\ncontexto: Semana de intensidad', exercises: [
  E(PB, 'barbell', [['top', '100', '3', '8', '120s'], ['back', '-', '5', '8', '120s'], ['back', '-', '5', '8', '120s']], ['tag: main_lift', 'nota_ejercicio: Controla la bajada']),
  E(KA, 'dumbbell', [['normal', '18.25', '10-12', '7–8', '90s'], ['normal', '18.25', '10-12', '7–8', '90s'], ['normal', '18.25', '10-12', '7–8', '90s']], ['superset: A']),
  E(BA, 'dumbbell', [['normal', '21.75', '10', '8', '90s'], ['normal', '21.75', '10', '8', '90s'], ['normal', '21.75', '10', '8', '90s']], ['superset: A']),
  E(LA, 'cable', [['normal', '5', '12', '8', '60s'], ['normal', '5', '12', '8', '60s']], ['superset: A']),
  E(PL, 'bodyweight', [['normal', '-', '36s', '-', '60s'], ['normal', '-', '36s', '-', '60s']]),
  E(DO, 'bodyweight', [['normal', 'PC+12.5', '5', '7', '120s'], ['normal', 'PC+12.5', '5', '7', '120s']]),
] });
const imported = async () => {
  vi.setSystemTime(T0); meta();
  const { parseRoutineMarkdown } = await import('../src/utils/routineImport/parser.js');
  const { convertImportedToRoutine } = await import('../src/utils/routineImport/converter.js');
  const parsed = parseRoutineMarkdown(MD); expect(parsed.success).toBe(true);
  return { ...(await convertImportedToRoutine(parsed.routine, {}, {}, 'new', {})), id: 'r-torso', routineId: 'r-torso', isImported: true };
};
const bootImport = async (extra = {}) => {
  const r = await imported();
  return boot({ routine: r, history: HISTORY, blocks: [BLOCK], dbRoutines: [r], before: meta, ...extra });
};

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0);
  metaMod = await import('../src/constants/exerciseMetadata.js');
});
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null });
});
afterAll(() => {
  vi.useRealTimers();
  writeRaw();
  if (process.env.GOLDEN_DUMP) fs.writeFileSync(process.env.GOLDEN_DUMP, JSON.stringify(out));
});

describe('estados iniciales y plegables', () => {
  it('sesión vacía; importada con plan; Objetivo ▸, Coach ▸ y Plan del Coach abiertos', async () => {
    let a = await boot({ routine: { id: null, name: 'Entrenamiento Libre', exercises: [] } });
    await rec(a, 'inicial_vacia', { dexie: true }); a.stop();
    a = await bootImport();
    await rec(a, 'inicial_importada', { dexie: true });
    await a.open(PB, 'Objetivo por serie'); await rec(a, 'objetivo_pb_abierto');
    await a.open(KA, 'Objetivo por serie'); await rec(a, 'objetivo_ka_abierto');
    await a.open(PB, 'Texto del Coach'); await rec(a, 'coach_pb_abierto');
    await a.clickText(/Plan del Coach/); await rec(a, 'plan_del_coach_abierto');
    a.stop();
  }, 60000);
});

describe('completar series y descanso', () => {
  it('normal, no-último y último de superset, desmarcar, serie por tiempo y doble toque en el mismo tick', async () => {
    const a = await bootImport();
    await a.complete(DO, 0); await rec(a, 'completar_normal');
    await a.complete(KA, 0); await rec(a, 'completar_superset_no_ultimo');
    await a.complete(BA, 0); await rec(a, 'completar_superset_medio');
    await a.complete(LA, 0); await rec(a, 'completar_superset_ultimo');
    await a.complete(DO, 0); await rec(a, 'desmarcar');
    await a.complete(PL, 0); await rec(a, 'completar_por_tiempo');
    await a.complete(PB, 0); await rec(a, 'completar_top_con_placeholder');
    // dos toques dentro del mismo tick: el segundo usa el snapshot de render (sin lo que hizo el primero), no el store
    a.tick();
    await act(async () => {
      fireEvent.click(a.within(a.card(KA)).getAllByLabelText(/^(Completar|Desmarcar)$/)[2]);
      fireEvent.click(a.within(a.card(LA)).getAllByLabelText(/^(Completar|Desmarcar)$/)[1]);
    });
    await rec(a, 'doble_toque_mismo_tick');
    a.stop();
  }, 90000);

  it('con un hold corriendo no arranca el descanso; al detenerse, sí', async () => {
    const a = await bootImport();
    a.holdRunning(true);
    await a.complete(DO, 0); await rec(a, 'hold_corriendo_normal');
    await a.complete(PL, 0); await rec(a, 'hold_corriendo_por_tiempo');
    await a.complete(LA, 0); await rec(a, 'hold_corriendo_ultimo_superset');
    a.holdRunning(false);
    await a.complete(DO, 1); await rec(a, 'hold_detenido_normal');
    await a.complete(PL, 1); await rec(a, 'hold_detenido_por_tiempo');
    a.stop();
  }, 90000);
});

describe('serie por tiempo dentro de un superset', () => {
  it('la serie por tiempo que NO es la última del grupo no arranca el descanso; la última, sí', async () => {
    const a = await bootImport();
    await a.link(PL); await rec(a, 'timed_superset_encadenado');
    await a.complete(PL, 0); await rec(a, 'timed_superset_no_ultimo');
    await a.complete(DO, 0); await rec(a, 'timed_superset_ultimo');
    a.stop();
  }, 60000);

  it('doble toque en el mismo tick con la serie por tiempo como ÚLTIMA del grupo (usa el snapshot de render)', async () => {
    const a = await bootImport();
    await a.move(DO, -1); await a.link(DO); await rec(a, 'timed_ultimo_superset_armado');
    a.tick();
    await act(async () => {
      fireEvent.click(a.within(a.card(DO)).getAllByLabelText(/^(Completar|Desmarcar)$/)[1]);
      fireEvent.click(a.within(a.card(PL)).getAllByLabelText(/^(Completar|Desmarcar)$/)[0]);
    });
    await rec(a, 'timed_ultimo_doble_toque_mismo_tick');
    a.stop();
  }, 60000);
});

describe('back-off que sigue al top y pesos derivados', () => {
  it('el derivado se ve en el teclado sin escribirse, se congela al editarlo y no vuelve al vaciarlo', async () => {
    const a = await bootImport();
    await rec(a, 'backoff_inicial');
    await a.field(PB, 1, 'weight'); await rec(a, 'backoff_teclado_abre_derivado');
    await a.type('85'); await rec(a, 'backoff_escribe_sobre_el_derivado_visible'); // comportamiento actual: el teclado parte de lo visible ('90') y el dígito se agrega ('908')
    await a.backspace(3); await a.type('85'); await rec(a, 'backoff_editado_85');
    await a.closeKeypad();
    await a.field(PB, 0, 'weight'); await a.backspace(3); await a.type('110'); await a.closeKeypad();
    await rec(a, 'backoff_sigue_al_top'); // la serie editada (85) se queda; la otra sigue al top (99)
    await a.field(PB, 1, 'weight'); await a.backspace(2); await rec(a, 'backoff_editado_vaciado_no_vuelve_derivado');
    await a.closeKeypad();
    await a.field(PB, 2, 'reps'); await rec(a, 'backoff_abrir_otro_campo_no_congela');
    await a.closeKeypad();
    await a.complete(PB, 2); await rec(a, 'backoff_confirmar_escribe_derivado', { dexie: true });
    a.stop();
  }, 90000);

  it('el flag de «editado» se marca ANTES de escribir en el store (render síncrono dentro de la escritura)', async () => {
    const a = await bootImport({ syncRender: true });
    await a.field(PB, 1, 'weight'); await rec(a, 'orden_teclado_abre_derivado');
    await a.clearField(); await rec(a, 'orden_vaciar_derivado_no_deja_el_overlay');
    a.stop();
  }, 60000);
});

// El flag «editado» (editedDerivedWeightRef, `ejercicio:posición`) decide qué pasa al abrir el teclado en un back-off con peso vacío: SIN flag el derivado se
// muestra como overlay y NO se escribe; CON flag se trata como un placeholder normal y se escribe en el store. Por eso cada paso abre el teclado y se mira
// el store (qué serie quedó con el peso escrito) y el HTML.
describe('borrar y deshacer (reindexado del peso derivado editado)', () => {
  // Serie editada y vaciada con el teclado (peso '' pero CON flag), como punto de partida de cada prueba.
  const editarYVaciar = async (a, i) => { await a.field(PB, i, 'weight'); await a.backspace(2); await a.type('85'); await a.backspace(2); await a.closeKeypad(); };

  it('borrar una serie ANTES de la editada: el flag se corre a su nueva posición (se ve al abrir el teclado)', async () => {
    const a = await bootImport();
    await editarYVaciar(a, 2); await rec(a, 'borrar_serie_editada_y_vaciada');
    await a.del(PB, 1); await rec(a, 'borrar_serie', { dexie: true });
    await a.field(PB, 1, 'weight'); await rec(a, 'borrar_serie_abrir_la_editada_vaciada');
    a.stop();
  }, 90000);

  it('deshacer el borrado: el flag vuelve a su posición y la serie restaurada no hereda el de otra', async () => {
    const a = await bootImport();
    await editarYVaciar(a, 2);
    await a.del(PB, 1); await a.undo(); await rec(a, 'deshacer_serie');
    await a.field(PB, 2, 'weight'); await rec(a, 'deshacer_serie_abrir_la_editada_vaciada');
    await a.closeKeypad();
    await a.field(PB, 1, 'weight'); await rec(a, 'deshacer_serie_abrir_la_restaurada');
    a.stop();
  }, 90000);

  it('borrar la propia serie editada y deshacer: vuelve con su flag', async () => {
    const a = await bootImport();
    await editarYVaciar(a, 2);
    await a.del(PB, 2); await rec(a, 'borrar_la_editada');
    await a.undo(); await rec(a, 'borrar_la_editada_y_deshacer');
    await a.field(PB, 2, 'weight'); await rec(a, 'borrar_y_deshacer_abrir_la_editada');
    await a.closeKeypad();
    await a.del(PB, 2); await rec(a, 'borrar_ultima_serie');
    a.stop();
  }, 90000);

  it('borrar un ejercicio y deshacer (las ediciones de derivados vuelven)', async () => {
    const a = await bootImport();
    await a.field(PB, 2, 'weight'); await a.backspace(2); await a.type('85'); await a.backspace(2); await a.closeKeypad();
    await a.delEx(PB); await rec(a, 'borrar_ejercicio', { dexie: true });
    await a.undo(); await rec(a, 'deshacer_ejercicio');
    await a.field(PB, 2, 'weight'); await rec(a, 'deshacer_ejercicio_abrir_la_editada_vaciada');
    await a.closeKeypad();
    await a.delEx(KA); await rec(a, 'borrar_ejercicio_de_superset');
    await a.undo(); await rec(a, 'deshacer_ejercicio_de_superset');
    a.stop();
  }, 90000);

  it('cambiar ejercicio NO limpia las ediciones de derivados (comportamiento actual, hallazgo para un PR aparte)', async () => {
    const a = await bootImport();
    const pick = async (name) => {
      fireEvent.change(await a.screen.findByPlaceholderText('Buscar ejercicio...'), { target: { value: name } });
      await a.settle();
      // el último: si la familia tiene varias variantes, el primero es su encabezado
      await a.click((await a.screen.findAllByText(name, { selector: 'span, div, p, button' })).filter((e) => !e.closest('[title="Cambiar ejercicio"]')).at(-1));
    };
    await a.field(PB, 2, 'weight'); await a.backspace(2); await a.type('85'); await a.closeKeypad();
    await a.click(a.screen.getAllByTitle('Cambiar ejercicio').find((b) => b.textContent.trim() === PB)); await pick('Press Banca con Pausa');
    await rec(a, 'swap_derivados_cambiado');
    const PBP = 'Press Banca con Pausa';
    await a.field(PBP, 0, 'weight'); await a.type('120'); await a.closeKeypad();
    await a.field(PBP, 1, 'weight'); await rec(a, 'swap_serie_1_sin_flag');
    await a.closeKeypad();
    await a.field(PBP, 2, 'weight'); await a.backspace(3); await rec(a, 'swap_serie_2_hereda_el_flag_del_original');
    a.stop();
  }, 90000);
});

describe('agregar serie y ejercicio, cambiar ejercicio y volver', () => {
  it('+ Serie (reps, por tiempo, con tipo heredado)', async () => {
    const a = await bootImport();
    await a.addSet(DO); await rec(a, 'mas_serie_reps');
    await a.addSet(PL); await rec(a, 'mas_serie_tiempo');
    await a.addSet(PB); await rec(a, 'mas_serie_hereda_tipo', { dexie: true });
    a.stop();
  }, 60000);

  it('cambiar Dominadas por Remo Mancuerna y volver; agregar ejercicio (también uno ya presente)', async () => {
    const a = await bootImport();
    const pick = async (name) => {
      fireEvent.change(await a.screen.findByPlaceholderText('Buscar ejercicio...'), { target: { value: name } });
      await a.settle();
      // el último: si la familia tiene varias variantes, el primero es su encabezado
      await a.click((await a.screen.findAllByText(name, { selector: 'span, div, p, button' })).filter((e) => !e.closest('[title="Cambiar ejercicio"]')).at(-1));
    };
    await a.click(a.screen.getAllByTitle('Cambiar ejercicio').find((b) => b.textContent.trim() === DO)); await rec(a, 'selector_cambiar_abierto');
    await pick('Remo Mancuerna'); await rec(a, 'cambiar_remo', { dexie: true });
    await a.click(a.screen.getAllByTitle('Cambiar ejercicio').find((b) => b.textContent.trim() === 'Remo Mancuerna')); await pick(DO); await rec(a, 'cambiar_vuelve_a_dominadas');
    await a.clickText('+ Ejercicio'); await rec(a, 'selector_agregar_abierto');
    await pick('Hip Thrust'); await rec(a, 'agregar_hip_thrust');
    await a.clickText('+ Ejercicio'); await pick(DO); await rec(a, 'agregar_ya_presente');
    a.stop();
  }, 90000);
});

describe('teclado', () => {
  it('abrir, escribir, siguiente (campo y serie), cambiar de campo y cerrar', async () => {
    const a = await bootImport();
    await a.field(DO, 0, 'weight'); await rec(a, 'kp_abre_con_placeholder');
    await a.type('12'); await rec(a, 'kp_escribe_peso');
    await a.next(); await a.type('5'); await rec(a, 'kp_siguiente_reps');
    await a.next(); await a.type('7'); await rec(a, 'kp_siguiente_rpe');
    await a.next(); await rec(a, 'kp_siguiente_serie');
    await a.switchTo('RPE'); await rec(a, 'kp_cambia_a_rpe');
    await a.switchTo('REPS'); await rec(a, 'kp_cambia_a_reps');
    await a.next(); await a.next(); await a.settle(320); await rec(a, 'kp_cierra_al_final');
    await a.field(DO, 1, 'reps'); await a.closeKeypad(); await rec(a, 'kp_cierra_con_escape');
    a.stop();
  }, 90000);
});

describe('orden, superset, terminar ejercicio, descanso, tipo, notas y metadata', () => {
  it('mover, encadenar, terminar ejercicio y grupo, tipo de serie, descanso, nota', async () => {
    const a = await bootImport();
    await a.move(PB, 1); await rec(a, 'mover_abajo');
    await a.move(PB, -1); await rec(a, 'mover_arriba');
    await a.move(KA, -1); await rec(a, 'mover_miembro_de_superset_arriba');
    await a.move(KA, 1); await rec(a, 'mover_miembro_de_superset_abajo');
    await a.link(PL); await rec(a, 'encadenar_plancha_dominadas');
    await a.link(PL); await rec(a, 'desencadenar_plancha_dominadas');
    await a.finishEx(DO); await rec(a, 'terminar_ejercicio');
    await a.finishEx(LA); await rec(a, 'terminar_superset');
    await a.cycleType(DO, 0); await rec(a, 'tipo_de_serie_siguiente');
    await a.rest(PB); await rec(a, 'descanso_siguiente');
    await a.open(DO, 'Nota del ejercicio'); await rec(a, 'nota_ejercicio_abierta');
    const ta = document.querySelector('textarea');
    fireEvent.change(ta, { target: { value: 'Muñeca molesta' } }); await a.settle();
    await a.clickText('Guardar'); await rec(a, 'nota_ejercicio_guardada', { dexie: true });
    a.stop();
  }, 90000);

  it('tipo, medición y compañero van por la metadata (con refresco de la vista)', async () => {
    const a = await bootImport();
    await a.click(a.screen.getAllByText('Sin tipo')[0]); await rec(a, 'picker_tipo_abierto');
    await a.clickLast('Accesorio'); await rec(a, 'picker_tipo_elegido');
    await a.clickText('medición?'); await rec(a, 'picker_medicion_abierto');
    await a.clickLast('Tiempo'); await rec(a, 'picker_medicion_tiempo_abre_companero');
    await a.clickLast('Dificultad'); await rec(a, 'picker_companero_elegido');
    a.stop();
  }, 90000);
});

describe('finalizar sesión (FinishMissionModal)', () => {
  it('sesión de plantilla: con series sin marcar, actualizar plantilla y confirmar', async () => {
    let a = await bootImport();
    await a.complete(DO, 0); await a.complete(PB, 0);
    await a.clickText('Finalizar sesión', { selector: 'button' }); await rec(a, 'fin_origen_abierto');
    await a.clickText(/Actualizar plantilla TORSO/); await rec(a, 'fin_origen_actualizar_marcado');
    await a.clickText('Guardar en Historial'); await rec(a, 'fin_origen_confirmar_actualizando');
    a.stop();
    a = await bootImport();
    await a.complete(DO, 0);
    await a.clickText('Finalizar sesión', { selector: 'button' });
    await a.clickText('Guardar en Historial'); await rec(a, 'fin_origen_confirmar_sin_actualizar');
    a.stop();
    a = await bootImport();
    await a.complete(DO, 0);
    await a.clickText('Finalizar sesión', { selector: 'button' }); await a.clickText('Volver a entrenar'); await rec(a, 'fin_origen_volver');
    await a.clickText('Finalizar sesión', { selector: 'button' }); await a.clickText('Descartar sesión'); await rec(a, 'fin_origen_descartar');
    a.stop();
  }, 90000);

  it('sesión libre: nombre, plantilla nueva, conflicto de nombre y actualizar la existente', async () => {
    const ex = (id, name, eq, sets) => ({ id, name, equipment: eq, restSeconds: 90, sets });
    const routine = { id: null, name: 'LIBRE', exercises: [
      ex('e1', DO, 'bodyweight', [{ id: 's1', type: 'normal', weight: '10', reps: '5', rpe: '', completed: false }, { id: 's2', type: 'normal', weight: '10', reps: '5', rpe: '', completed: false }]),
    ] };
    const rows = [{ id: 'r-libre', routineId: 'r-libre', name: 'Libre', archived: false, exercises: [] }];
    let a = await boot({ routine, history: HISTORY, dbRoutines: rows });
    await a.complete(DO, 0); await a.complete(DO, 1);
    await a.clickText('Finalizar sesión', { selector: 'button' }); await rec(a, 'fin_libre_abierto');
    await a.clickText('Guardar como plantilla nueva'); await rec(a, 'fin_libre_plantilla_nueva_conflicto');
    await a.clickText('Actualizar la existente'); await rec(a, 'fin_libre_actualiza_existente');
    await a.clickText('Guardar en Historial'); await rec(a, 'fin_libre_confirmar_fusion');
    a.stop();
    a = await boot({ routine, history: HISTORY });
    await a.complete(DO, 0);
    await a.clickText('Finalizar sesión', { selector: 'button' }); await rec(a, 'fin_libre_con_series_sin_marcar');
    await a.clickText('Guardar como plantilla nueva');
    await a.clickText('Guardar en Historial'); await rec(a, 'fin_libre_confirmar_plantilla_nueva');
    a.stop();
  }, 90000);

  it('sin series completadas; plantilla de origen archivada', async () => {
    let a = await bootImport();
    await a.clickText('Finalizar sesión', { selector: 'button' }); await rec(a, 'fin_vacia_abierto');
    await a.clickText('Descartar sesión'); await rec(a, 'fin_vacia_descartar');
    a.stop();
    const r = await imported();
    a = await boot({ routine: r, history: HISTORY, blocks: [BLOCK], dbRoutines: [{ ...r, archived: true }], before: meta });
    await a.complete(DO, 0);
    await a.clickText('Finalizar sesión', { selector: 'button' }); await rec(a, 'fin_origen_archivada');
    a.stop();
  }, 90000);
});

describe('golden', () => {
  it('cada estado capturado coincide con tests/golden/activeSession.golden.js', () => {
    const keys = Object.keys(golden);
    expect(Object.keys(out).sort()).toEqual(keys.slice().sort());
    for (const k of keys) expect(JSON.stringify(out[k], null, 1), k).toBe(JSON.stringify(golden[k], null, 1));
  });
});
