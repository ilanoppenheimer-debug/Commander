// @vitest-environment jsdom
// GOLDEN de la SERIE DE TIEMPO (TimedSetRow + TimedHoldOverlay) en la vista actual: iniciar, cuenta de 5 s, cancelar, correr, ajustar el objetivo (±15 / ±60), modo
// temporizador/cronómetro, minimizar, detener (valor pendiente), confirmar, descartar, completar con el hold corriendo o pendiente, entrada manual y corrección, reiniciar con
// tiempo guardado, pitido al cruzar el objetivo, objetivo desde el Coach / el historial / por defecto / «máx», restaurar desde localStorage, compañero (dificultad y FC),
// Wake Lock, cancelación del descanso y claves de los holds al borrar/deshacer. Se capturó sobre main ANTES de sacar la lógica a un hook (F1); debe seguir en 0 líneas de diff.
// Por estado: html / portals (huellas), store (compacto), eventos, avisos, llamadas, vibración, claves de hold (tiempos relativos al inicio) y el registro de Wake Lock / pitido / cancelar-descanso.
import 'fake-indexeddb/auto';
import fs from 'fs';
import { describe, it, expect, afterAll, afterEach, beforeAll, vi } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import golden from './golden/timedSet.golden.js';
import { timerKey, markHoldMinimized } from '../src/utils/timedSetTimerStorage.js';

const LOG = [];
vi.mock('../src/utils/wakeLock.js', async (orig) => {
  const m = await orig();
  return { ...m, acquireWakeLock: (o) => { LOG.push(`wake+ ${o}`); return m.acquireWakeLock(o); }, releaseWakeLock: (o) => { LOG.push(`wake- ${o}`); return m.releaseWakeLock(o); } };
});
vi.mock('../src/services/audioService.js', async (orig) => {
  const m = await orig();
  return { ...m, playHoldTargetBeep: () => { LOG.push('beep'); } };
});

const PL = 'Plancha'; const BI = 'Bicicleta'; const MX = 'Plancha lateral'; const HO = 'Hollow hold'; const IS = 'Isométrico';
const PREFIX = 'ironcmdr_timedset_timer_';
const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', seconds: '', companionValue: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'TIEMPO', exercises: [
  { id: 'e-pl', name: PL, equipment: 'bodyweight', restSeconds: 60, sets: [st('p1', { targetSeconds: 45, planned: { reps: '45s' } }), st('p2', { targetSeconds: 45, planned: { reps: '45s' } }), st('p3', { targetSeconds: 45, planned: { reps: '45s' } })] },
  { id: 'e-bi', name: BI, equipment: 'machine', restSeconds: 60, sets: [st('b1'), st('b2')] },
  { id: 'e-mx', name: MX, equipment: 'bodyweight', restSeconds: 60, sets: [st('m1', { planned: { reps: 'máx s' } })] },
  { id: 'e-ho', name: HO, equipment: 'bodyweight', restSeconds: 60, sets: [st('h1')] },
  { id: 'e-is', name: IS, equipment: 'bodyweight', restSeconds: 60, sets: [st('i1', { targetSeconds: 179, planned: { reps: '179s' } }), st('i2', { targetSeconds: 180, planned: { reps: '3min' } })] },
] });
const HISTORY = [{ historyId: 'h-1', name: 'TIEMPO', completedAt: '2026-12-07T15:00:00.000Z', exercises: [
  { id: 'x1', name: BI, equipment: 'machine', sets: [{ type: 'normal', seconds: '600', companionValue: '128', completed: true }] },
] }];
let metaMod;
const meta = (timedMode) => () => { // síncrona: boot() llama a before() sin esperar, y los metadatos tienen que estar antes del primer render
  [PL, BI, MX, HO, IS].forEach((n) => metaMod.setMeasurement(n, 'time'));
  metaMod.setCompanion(PL, 'difficulty'); metaMod.setCompanion(BI, 'hr'); metaMod.setCompanion(MX, 'difficulty'); metaMod.setCompanion(HO, 'difficulty'); metaMod.setCompanion(IS, 'difficulty');
  if (timedMode) metaMod.setTimedMode(PL, timedMode);
};
const bootT = (extra = {}) => boot({ routine: routine(), history: HISTORY, before: meta(extra.timedMode), ...extra });

const out = {};
const rel = (ms) => (ms == null ? null : `+${Math.round((ms - T0) / 1000)}s`);
const holds = () => {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k?.startsWith(PREFIX)) continue;
    const v = JSON.parse(localStorage.getItem(k));
    o[k.slice(PREFIX.length)] = { start: rel(v.startedAt), ...(v.stoppedAt ? { stop: rel(v.stoppedAt) } : {}), ...(v.targetAdjust ? { adj: v.targetAdjust } : {}) };
  }
  return o;
};
const rec = async (a, key) => {
  const r = await a.snap(key);
  r.holds = holds(); r.log = LOG.splice(0);
  if (!Object.keys(r.holds).length) delete r.holds; if (!r.log.length) delete r.log;
  out[key] = r;
};
// avanza el reloj (falso) y deja pasar al menos un tick de 250 ms para que la fila vuelva a leer Date.now()
const at = async (a, s) => { a.tick(s); await a.wait(330); };
const cardOf = (a, n) => a.within(a.card(n));
const ctl = (a, n, i = 0) => cardOf(a, n).getAllByLabelText(/^(Iniciar timer|Cancelar timer|Detener timer|Descartar tiempo y reintentar|Editando tiempo)$/)[i];
const cell = (a, n, i = 0) => cardOf(a, n).getAllByLabelText(/^(Tiempo de la serie|Confirmar tiempo)$/)[i];
const check = (a, n, i = 0) => cardOf(a, n).getAllByLabelText(/^(Completar|Desmarcar)$/)[i];
const overlay = () => screen.getByRole('dialog', { name: 'Hold en curso' });
const padDigits = async (a, t) => { for (const d of t) await a.click(screen.getByRole('button', { name: d })); };

beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); metaMod = await import('../src/constants/exerciseMetadata.js'); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); localStorage.clear(); LOG.splice(0);
});
afterAll(() => { vi.useRealTimers(); if (process.env.GOLDEN_DUMP) fs.writeFileSync(process.env.GOLDEN_DUMP, JSON.stringify(out)); });

describe('ciclo completo de un hold', () => {
  it('iniciar → cuenta → corriendo → ajustar → modo → minimizar → reabrir → detener → confirmar', async () => {
    const a = await bootT({ timedMode: 'timer' });
    const cancelled = []; const onCancel = () => cancelled.push('cancel-rest'); window.addEventListener('iron-cmdr:cancel-rest-timer', onCancel);
    await rec(a, 'inicial');
    await a.click(ctl(a, PL)); LOG.push(...cancelled.splice(0)); await rec(a, 'inicio_cuenta');
    await at(a, 2); await rec(a, 'cuenta_pasan_2s');
    await at(a, 4); await rec(a, 'corriendo_overlay_temporizador');
    await a.click(within(overlay()).getByRole('button', { name: 'Sumar 15 segundos al objetivo' })); await rec(a, 'ajuste_mas_15');
    await a.click(within(overlay()).getByRole('button', { name: 'Restar 15 segundos al objetivo' }));
    await a.click(within(overlay()).getByRole('button', { name: 'Restar 15 segundos al objetivo' }));
    await a.click(within(overlay()).getByRole('button', { name: 'Restar 15 segundos al objetivo' })); await at(a, 0); await rec(a, 'ajuste_menos_45_total_16');
    for (let k = 0; k < 4; k++) await a.click(within(overlay()).getByRole('button', { name: 'Restar 15 segundos al objetivo' })); await at(a, 0); await rec(a, 'ajuste_hasta_el_piso_de_5s');
    await a.click(within(overlay()).getByRole('button', { name: 'Cronómetro' })); await rec(a, 'modo_cronometro');
    await a.click(within(overlay()).getByRole('button', { name: 'Temporizador' })); await rec(a, 'modo_temporizador');
    await a.click(within(overlay()).getByRole('button', { name: 'Minimizar' })); await rec(a, 'minimizado');
    await at(a, 3); await a.click(cell(a, PL)); await rec(a, 'reabierto_tocando_la_celda');
    await a.click(within(overlay()).getByRole('button', { name: 'Detener timer' })); await rec(a, 'detenido_valor_pendiente');
    await a.click(cell(a, PL)); await rec(a, 'confirmado_escribe_seconds');
    window.removeEventListener('iron-cmdr:cancel-rest-timer', onCancel); a.stop();
  }, 120000);

  it('cancelar en la cuenta (desde el overlay y desde el control de la fila) y descartar un valor pendiente', async () => {
    const a = await bootT();
    await a.click(ctl(a, PL)); await at(a, 2); await a.click(within(overlay()).getByRole('button', { name: 'Cancelar timer' })); await rec(a, 'cancelar_desde_overlay');
    await a.click(ctl(a, PL)); await a.click(ctl(a, PL)); await rec(a, 'cancelar_desde_la_fila');
    await a.click(ctl(a, PL)); await at(a, 8); await a.click(ctl(a, PL)); await rec(a, 'detener_desde_la_fila_pendiente');
    await a.click(ctl(a, PL)); await rec(a, 'descartar_pendiente_vuelve_a_idle');
    a.stop();
  }, 120000);
});

describe('completar y descanso', () => {
  it('completar con el hold corriendo, con el valor pendiente y sin timer; con un hold corriendo no arranca el descanso', async () => {
    const a = await bootT();
    await a.click(ctl(a, PL, 0)); await at(a, 9); await a.click(check(a, PL, 0)); await rec(a, 'completar_con_hold_corriendo');
    await a.click(ctl(a, PL, 1)); await at(a, 9); await a.click(ctl(a, PL, 1)); await rec(a, 'segundo_hold_pendiente');
    await a.click(check(a, PL, 1)); await rec(a, 'completar_con_valor_pendiente');
    await a.click(check(a, PL, 2)); await rec(a, 'completar_sin_tiempo');
    await a.click(check(a, PL, 2)); await rec(a, 'desmarcar');
    await a.click(ctl(a, BI, 0)); await at(a, 8); await a.click(check(a, PL, 2)); await rec(a, 'hold_corriendo_no_arranca_descanso');
    a.stop();
  }, 120000);
});

describe('tiempo escrito a mano', () => {
  it('entrada manual, corrección, y reiniciar con tiempo guardado (cancelar y aceptar)', async () => {
    const a = await bootT();
    await a.click(cell(a, PL)); await rec(a, 'pad_abierto_sin_valor');
    await padDigits(a, '75'); await a.click(screen.getByRole('button', { name: '✓' })); await rec(a, 'manual_75_guardado');
    await a.click(cell(a, PL)); await rec(a, 'corregir_pad_con_valor');
    await padDigits(a, '0'); await a.click(screen.getByRole('button', { name: '✓' })); await rec(a, 'corregido_750');
    await a.click(ctl(a, PL)); await rec(a, 'reiniciar_pide_confirmacion');
    await a.clickText('Cancelar'); await rec(a, 'reiniciar_cancelado_no_toca_nada');
    await a.click(ctl(a, PL)); await a.clickText('Reiniciar timer'); await rec(a, 'reiniciar_aceptado_inicia_cuenta');
    a.stop();
  }, 120000);
});

describe('objetivo y pitido', () => {
  it('pitido una sola vez, solo al cruzar el objetivo visto en vivo (no tras un salto largo)', async () => {
    const a = await bootT({ timedMode: 'timer' });
    await a.click(ctl(a, PL, 0)); await at(a, 6); await rec(a, 'corriendo_antes_del_objetivo');
    await at(a, 30); await rec(a, 'cerca_del_objetivo_armado');
    await at(a, 10); await rec(a, 'cruza_el_objetivo_suena');
    await at(a, 5); await rec(a, 'sigue_corriendo_sin_otro_pitido');
    await a.click(ctl(a, PL, 1)); await at(a, 6); await at(a, 200); await rec(a, 'salto_largo_no_suena');
    a.stop();
  }, 120000);

  it('el paso del ajuste cambia justo en 3:00 (179 s → ±15, 180 s → ±1 min) y los segundos corridos se truncan', async () => {
    const a = await bootT({ timedMode: 'timer' });
    await a.click(ctl(a, IS, 0)); await at(a, 6); await rec(a, 'objetivo_179_paso_15');
    await a.click(within(overlay()).getByRole('button', { name: 'Minimizar' })); await a.click(ctl(a, IS, 0));
    await a.click(ctl(a, IS, 1)); await at(a, 6); await rec(a, 'objetivo_180_paso_1_min');
    await a.click(ctl(a, IS, 1));
    await a.click(ctl(a, PL, 0)); await at(a, 11.7); await a.click(ctl(a, PL, 0)); await rec(a, 'segundos_fraccionarios_se_truncan');
    a.stop();
  }, 150000);

  it('objetivo del Coach, del historial (paso de 1 min), por defecto y «máx» (siempre cronómetro)', async () => {
    const a = await bootT({ timedMode: 'timer' });
    await a.click(ctl(a, PL, 0)); await at(a, 6); await rec(a, 'objetivo_coach_45');
    await a.click(within(overlay()).getByRole('button', { name: 'Minimizar' })); await a.click(ctl(a, PL, 0)); await rec(a, 'cancelar_para_seguir');
    await a.click(ctl(a, BI, 0)); await at(a, 6); await rec(a, 'objetivo_historial_600_paso_1_min');
    await a.click(within(overlay()).getByRole('button', { name: 'Sumar 1 minuto al objetivo' })); await rec(a, 'historial_mas_1_min');
    await a.click(ctl(a, BI, 0)); await a.click(ctl(a, MX, 0)); await at(a, 6); await rec(a, 'maximo_sin_objetivo_cronometro');
    await a.click(ctl(a, MX, 0)); await a.click(ctl(a, HO, 0)); await at(a, 6); await rec(a, 'objetivo_por_defecto_30');
    a.stop();
  }, 150000);
});

describe('restaurar desde localStorage', () => {
  it('corriendo, cuenta y pendiente se reconstruyen al montar; un hold minimizado no reabre el overlay', async () => {
    const a = await bootT({ timedMode: 'timer' });
    // startSession limpia los holds viejos, así que las claves se siembran DESPUÉS de montar y se fuerza el remontaje de las filas (+ Serie: la clave de la fila cambia)
    const t = (s) => Date.now() + s * 1000;
    localStorage.setItem(timerKey('e-pl', 1), JSON.stringify({ startedAt: t(-20), targetAdjust: 15 }));
    localStorage.setItem(timerKey('e-pl', 2), JSON.stringify({ startedAt: t(-30), stoppedAt: t(-5) }));
    localStorage.setItem(timerKey('e-pl', 3), JSON.stringify({ startedAt: t(-2) }));
    localStorage.setItem(timerKey('e-bi', 1), JSON.stringify({ startedAt: t(-50) })); markHoldMinimized('e-bi', t(-50));
    await a.addSet(PL); await a.addSet(BI); await rec(a, 'restaurados');
    expect(screen.getAllByRole('dialog', { name: 'Hold en curso' }).length).toBe(2);
    a.stop();
  }, 120000);

  it('un hold minimizado no vuelve a abrirse cuando la fila se remonta (+ Serie)', async () => {
    const a = await bootT({ timedMode: 'timer' });
    await a.click(ctl(a, PL)); await at(a, 7); await a.click(within(overlay()).getByRole('button', { name: 'Minimizar' })); await rec(a, 'minimizado');
    await a.addSet(PL); await rec(a, 'mas_serie_remonta_y_sigue_minimizado');
    a.stop();
  }, 120000);
});

describe('compañero y claves al borrar', () => {
  it('dificultad (1/2/3) y FC (input; vacío o 0 no guarda)', async () => {
    const a = await bootT();
    await a.click(cardOf(a, PL).getAllByLabelText('Dificultad 2')[0]); await rec(a, 'dificultad_2');
    await a.click(cardOf(a, PL).getAllByLabelText('Dificultad 3')[0]); await rec(a, 'dificultad_3');
    const hr = () => cardOf(a, BI).getAllByLabelText('Compañero (dificultad / FC)')[0];
    await a.click(hr()); const inp = () => document.querySelector('input[type=number]'); await rec(a, 'fc_input_abierto');
    fireEvent.change(inp(), { target: { value: '132' } }); fireEvent.keyDown(inp(), { key: 'Enter' }); await a.settle(); await rec(a, 'fc_132_guardada');
    await a.click(hr()); fireEvent.change(inp(), { target: { value: '0' } }); fireEvent.blur(inp()); await a.settle(); await rec(a, 'fc_0_no_guarda');
    a.stop();
  }, 120000);

  it('borrar un set corre las claves de los holds de los siguientes; deshacer las devuelve', async () => {
    const a = await bootT();
    await a.click(ctl(a, PL, 1)); await at(a, 8); await a.click(ctl(a, PL, 1)); await rec(a, 'pendiente_en_la_serie_2');
    await a.del(PL, 0); await rec(a, 'borrar_serie_1_la_clave_baja_a_la_1');
    await a.undo(); await rec(a, 'deshacer_la_clave_vuelve_a_la_2');
    a.stop();
  }, 120000);
});

describe('golden', () => {
  it('cada estado capturado coincide con tests/golden/timedSet.golden.js', () => {
    const keys = Object.keys(golden);
    expect(Object.keys(out).sort()).toEqual(keys.slice().sort());
    for (const k of keys) expect(JSON.stringify(out[k], null, 1), k).toBe(JSON.stringify(golden[k], null, 1));
  });
});
