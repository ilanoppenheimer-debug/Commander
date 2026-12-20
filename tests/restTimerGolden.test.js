// @vitest-environment jsdom
// GOLDEN del DESCANSO (AdvancedTimer, la burbuja y su hoja) tal como está HOY: inicio por evento, cuenta atrás, ±15, pausa y reanudar, pre-aviso, fin con
// alarma repetida y alerta a pantalla completa, apagar, cancelar por un hold, nuevo descanso sobre la alerta, restaurar tras recargar, fin de sesión,
// modo cronómetro, atajos, esconder la burbuja con el teclado y las acciones de PiP/«Completo» (onStop / onDismiss). Se capturó ANTES de sacar su lógica a un hook (D1)
// y debe seguir en 0 líneas de diff con el interruptor apagado. Por estado: html (huella), lo visible (burbuja / hoja / alerta), la clave de localStorage (tiempos
// relativos al inicio) y el registro de audio, Wake Lock y fondo (PiP / audio). Reloj falso completo (Date + timers). Datos sintéticos.
import 'fake-indexeddb/auto';
import fs from 'fs';
import React from 'react';
import { describe, it, expect, afterAll, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, act, fireEvent, screen } from '@testing-library/react';
import { fp, T0 } from './helpers/activeSessionHarness.js';
import golden from './golden/restTimer.golden.js';

const LOG = []; let bgParams = null;
vi.mock('../src/services/audioService.js', async (orig) => ({
  ...(await orig()),
  playTacticalAlarm: () => { LOG.push('alarm'); }, playPreAlert: () => { LOG.push('pre-alert'); }, stopAlarm: () => { LOG.push('stop-alarm'); },
  vibrateAlarm: () => {}, stopVibration: () => {},
}));
vi.mock('../src/utils/wakeLock.js', async (orig) => {
  const m = await orig();
  return { ...m, acquireWakeLock: (o) => { LOG.push(`wake+ ${o}`); return m.acquireWakeLock(o); }, releaseWakeLock: (o) => { LOG.push(`wake- ${o}`); return m.releaseWakeLock(o); } };
});
vi.mock('../src/features/restBackground', async (orig) => ({
  ...(await orig()),
  startBackground: async (p) => { bgParams = p; LOG.push('bg:start'); },
  stopBackground: () => { LOG.push('bg:stop'); },
  bgPreAlert: async () => { LOG.push('bg:pre-alert'); return false; },
  bgComplete: () => { LOG.push('bg:complete'); },
  bgHandlesAlarm: () => false, bgAlarming: () => false,
}));

const out = {};
let AdvancedTimer; let useDesignStore; let useSessionStore;
const KEY = 'ironcmdr_active_timer';
const rel = (ms) => (ms == null ? null : `+${Math.round((ms - T0) / 1000)}s`);
const bubbleEl = () => document.querySelector('div.fixed.top-0.left-0');
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);
const stored = () => { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v ? { start: rel(v.startedAt), dur: v.duration, acc: v.accumulatedMs, adj: v.adjustSecs, ex: v.exerciseName, next: v.next } : null; };
const snap = (key) => {
  const b = bubbleEl();
  const dialogs = [...document.querySelectorAll('[role="alertdialog"]')].map(text);
  const sheet = document.querySelector('div.fixed.inset-0.z-\\[99\\]');
  out[key] = {
    html: fp(document.body.innerHTML),
    bubble: b ? { text: text(b.querySelector('div.rounded-full')), hidden: b.className.includes('opacity-0'), faded: b.className.includes('opacity-60'), red: !!b.querySelector('.text-red-500'), source: text(b.querySelector('[data-testid="timer-source"]')), endNow: !!b.querySelector('[data-testid="timer-end-now"]') } : null,
    sheet: sheet ? text(sheet) : null,
    alert: dialogs[0] ?? null,
    key: stored(), log: LOG.splice(0), vibrate: vib.n,
  };
  vib.n = 0;
};
const vib = { n: 0 };
const adv = async (ms) => { await act(async () => { vi.advanceTimersByTime(ms); }); };
const fire = async (seconds, exerciseName = 'Sentadilla', next = 'Sentadilla · serie 2') => { await act(async () => { window.dispatchEvent(new CustomEvent('iron-cmdr:start-rest-timer', { detail: { seconds, exerciseName, next } })); }); };
const press = async (el) => { await act(async () => { fireEvent.click(el); }); };
const btn = (name) => screen.getByRole('button', { name });
const openSheet = async () => { await press(bubbleEl()); };

beforeEach(async () => {
  vi.useFakeTimers(); vi.setSystemTime(T0);
  ({ default: AdvancedTimer } = await import('../src/features/AdvancedTimer.jsx'));
  ({ useDesignStore } = await import('../src/stores/designStore.js'));
  ({ useSessionStore } = await import('../src/stores/sessionStore.js'));
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 }); Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { vib.n += 1; return true; } });
  localStorage.clear(); LOG.length = 0; bgParams = null; vib.n = 0;
  useDesignStore.setState({ newDesign: false });
  useSessionStore.setState({ session: { id: 's', exercises: [] }, hydrated: true });
});
afterEach(() => { cleanup(); useSessionStore.setState({ session: null }); vi.useRealTimers(); });
afterAll(() => { if (process.env.GOLDEN_DUMP) fs.writeFileSync(process.env.GOLDEN_DUMP, JSON.stringify(out)); });
const mount = async () => { await act(async () => { render(React.createElement(AdvancedTimer)); }); };

describe('descanso: cuenta atrás', () => {
  it('inicio por evento (1:30): burbuja, hoja que se cierra sola a los 3 s, clave, Wake Lock y fondo; pasa el tiempo', async () => {
    await mount(); snap('reposo');
    await fire(90); snap('inicio_evento');
    await adv(3100); snap('hoja_se_cierra_sola');
    await adv(20000); snap('pasan_20s');
    await openSheet(); snap("hoja_abierta");
  });

  it('un atajo de la hoja arranca desde cero: no arrastra el ajuste del descanso anterior', async () => {
    await mount(); await fire(60); await adv(3100); await openSheet(); await press(btn('Sumar 15 segundos')); snap('antes_del_atajo_mas_15');
    await press(screen.getByText('30s')); snap('atajo_30s_sin_el_ajuste_anterior');
  });

  it('±15 sobre un descanso en curso: suma y resta, y no baja de 0 (se revierte); la clave guarda el ajuste', async () => {
    await mount(); await fire(30); await adv(3100); await openSheet();
    await press(btn('Sumar 15 segundos')); snap('mas_15');
    await press(btn('Restar 15 segundos')); await press(btn('Restar 15 segundos')); snap('menos_30');
    await adv(10000); await press(btn('Restar 15 segundos')); snap('resta_que_llegaria_a_0_se_revierte');
  });

  it('pausa y reanudar: la pausa suelta el Wake Lock y borra la clave; reanudar vuelve a persistir con lo acumulado', async () => {
    await mount(); await fire(60); await adv(3100); await adv(12000); await openSheet();
    await press(btn('Pausar')); snap('pausa');
    await adv(30000); snap('pausado_pasan_30s');
    await press(btn('Iniciar')); snap('reanuda');
    await adv(5000); snap('reanudado_pasan_5s');
  });

  it('pre-aviso en los últimos 10 s (una vez), estado rojo y «Terminar» a un toque; Terminar descarta el descanso', async () => {
    await mount(); await fire(30); await adv(3100); await adv(17000); snap('quedan_10_pre_aviso');
    await adv(5000); snap('quedan_5_rojo_con_terminar');
    await press(screen.getByTestId('timer-end-now')); snap('terminar_a_un_toque');
  });
});

describe('descanso: fin', () => {
  it('llega a 0: alarma, alerta a pantalla completa con el nombre y «Sigue»; la alarma se repite cada 5 s y se corta a las 6; «terminó hace…» tras 5 s; APAGAR', async () => {
    await mount(); await fire(20); await adv(3100); await adv(17000);
    snap('llega_a_0'); await adv(4900); snap('alarma_aun_no_repite_4_9s'); await adv(100); snap('alarma_repite_5s');
    await adv(25000); snap('alarma_tope_6');
    await press(btn('APAGAR')); snap('apagar');
  });

  it('«terminó hace…» solo pasados 5 s, y en minutos pasado el minuto', async () => {
    await mount(); await fire(15); await adv(3100); await adv(12000);
    // la alerta calcula «hace cuánto» al dibujarse: volver a la pestaña (visibilitychange) la redibuja
    const back = async () => { await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); };
    await adv(4000); await back(); snap('alerta_a_los_4s_sin_terminó_hace'); await adv(2000); await back(); snap('alerta_a_los_6s_con_terminó_hace');
    await adv(100000); await back(); snap('alerta_a_los_106s_en_minutos');
  });

  it('tocar la alerta (no solo APAGAR) también apaga', async () => {
    await mount(); await fire(15); await adv(3100); await adv(12000);
    await press(screen.getByRole('alertdialog')); snap('tocar_la_alerta_apaga');
  });

  it('un descanso nuevo sobre la alerta la quita (y apaga la alarma anterior)', async () => {
    await mount(); await fire(15); await adv(3100); await adv(12000); snap('alerta_arriba');
    await fire(45, 'Press Militar', 'Press Militar · serie 2'); snap('nuevo_descanso_sobre_la_alerta');
  });
});

describe('descanso: cancelar, sesión, restaurar', () => {
  it('un hold que arranca cancela el descanso en curso (sin alarma ni alerta) y también el ya terminado con su alerta', async () => {
    await mount(); await fire(60); await adv(3100); await adv(5000);
    await act(async () => { window.dispatchEvent(new CustomEvent('iron-cmdr:cancel-rest-timer')); }); snap('cancelado_en_curso');
    await fire(10); await adv(3100); await adv(8000); snap('terminado_con_alerta');
    await act(async () => { window.dispatchEvent(new CustomEvent('iron-cmdr:cancel-rest-timer')); }); snap('cancelado_terminado');
  });

  it('terminar la sesión resetea el descanso y borra la clave', async () => {
    await mount(); await fire(60); await adv(3100); snap('en_curso');
    await act(async () => { useSessionStore.setState({ session: null }); }); snap('sesion_terminada');
  });

  it('restaurar tras recargar: en curso (sigue corriendo, Wake Lock), vencido (se borra), y sin sesión (se descarta)', async () => {
    localStorage.setItem(KEY, JSON.stringify({ startedAt: T0 - 20000, duration: 90, accumulatedMs: 0, adjustSecs: 0, exerciseName: 'Sentadilla', next: 'Sentadilla · serie 2' }));
    await mount(); snap('restaurado_en_curso'); cleanup();
    localStorage.setItem(KEY, JSON.stringify({ startedAt: T0 - 20000, duration: 40, accumulatedMs: 0, adjustSecs: 15, exerciseName: 'Press Militar', next: 'Press Militar · serie 2' }));
    await mount(); snap('restaurado_con_ajuste_y_nombre'); await adv(35000); snap('restaurado_termina_con_nombre_y_siguiente'); cleanup(); LOG.length = 0;
    localStorage.setItem(KEY, JSON.stringify({ startedAt: T0 - 200000, duration: 90, accumulatedMs: 0, adjustSecs: 0, exerciseName: 'Sentadilla' }));
    await mount(); snap('restaurado_vencido'); cleanup();
    useSessionStore.setState({ session: null });
    localStorage.setItem(KEY, JSON.stringify({ startedAt: T0 - 20000, duration: 90 }));
    await mount(); snap('restaurado_sin_sesion');
  });

  it('un valor corrupto en la clave se descarta', async () => {
    localStorage.setItem(KEY, '{no es json'); await mount(); snap('clave_corrupta');
  });
});

describe('descanso: hoja, cronómetro y fondo', () => {
  it('«Cambiar» pasa a cronómetro (sube, sin atajos), iniciar/pausar/reiniciar; y de nuevo a temporizador (60 s) con atajos', async () => {
    await mount(); await openSheet(); snap('hoja_sin_descanso');
    await press(btn('Iniciar')); await adv(7000); snap('cronometro_7s');
    await press(btn('Pausar')); snap('cronometro_pausado');
    await press(btn('Reiniciar')); snap('cronometro_reiniciado');
    await press(screen.getByText('Cambiar')); snap('cambia_a_temporizador');
    await press(screen.getByText('1m30')); await adv(1000); snap('atajo_1m30');
    await openSheet(); snap('hoja_con_descanso_en_curso'); await press(btn('Terminar descanso')); snap('terminar_descanso_de_la_hoja');
  });

  it('cada atajo arranca su descanso (sin nombre de ejercicio)', async () => {
    await mount(); await openSheet(); await press(screen.getByText('Cambiar'));
    for (const t of ['30s', '1m', '1m30', '2m', '3m', '4m']) { await press(screen.getByText(t)); snap(`atajo_${t}`); if (!document.querySelector('div.fixed.inset-0.z-\\[99\\]')) await openSheet(); }
  });

  it('el teclado esconde la burbuja y la devuelve; con la hoja abierta no se esconde', async () => {
    await mount(); await fire(60); await adv(3100);
    await act(async () => { window.dispatchEvent(new CustomEvent('iron-cmdr:keypad-opened')); }); snap('teclado_abierto');
    await act(async () => { window.dispatchEvent(new CustomEvent('iron-cmdr:keypad-closed')); }); snap('teclado_cerrado');
  });

  it('PiP / «Completo»: onStop (saltar el descanso) y onDismiss (apagar la alarma) llegan al mismo reset y a la misma alerta', async () => {
    await mount(); await fire(40); await adv(3100); await act(async () => { bgParams.onStop(); }); snap('bg_onStop_salta_el_descanso');
    await fire(10); await adv(3100); await adv(8000); await act(async () => { bgParams.onDismiss(); }); snap('bg_onDismiss_apaga_alerta');
  });

  it('volver a la pestaña (visibilitychange) vuelve a leer el tiempo real', async () => {
    await mount(); await fire(60); await adv(3100);
    vi.setSystemTime(Date.now() + 20000); await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); snap('vuelve_a_la_pestana_20s_despues');
  });
});

describe('golden', () => {
  it('cada estado capturado coincide con tests/golden/restTimer.golden.js', () => {
    const keys = Object.keys(golden);
    expect(Object.keys(out).sort()).toEqual(keys.sort());
    for (const k of keys) expect(JSON.stringify(out[k], null, 1), k).toBe(JSON.stringify(golden[k], null, 1));
  });
});
