// Harness del golden de la SESIÓN ACTIVA (tests/activeSessionGolden.test.js). Monta <ActiveSession/> directo (sin App: sin header,
// nav ni alarmas), lo lleva por secuencias de acciones por la UI y, en cada estado, fija:
//   · html     huella sha256 del HTML de la vista (sin el atributo `value` de los inputs controlados, que depende del timing de React);
//   · portals  huella del HTML de lo que cuelga de <body> (teclado, modales, selector de ejercicios);
//   · store    la sesión del store, compacta y legible (ids estables: el reloj es falso y avanza 1 s por paso);
//   · events   los `iron-cmdr:start-rest-timer` despachados desde el estado anterior;
//   · toasts   los avisos de showNotify (mensaje, tipo, duración, etiqueta de la acción);
//   · calls    lo que recibieron onFinishMission / onDiscardSession;
//   · vibrate  cuántas veces vibró; timers: claves de timers de hold en localStorage.
// Datos SINTÉTICOS. Para ver un diff: GOLDEN_RAW=/ruta/raw.json npx vitest run tests/activeSessionGolden.test.js (volcado del HTML crudo por clave).
import React from 'react';
import fs from 'fs';
import { createHash } from 'crypto';
import { vi, expect } from 'vitest';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';

export const T0 = Date.parse('2026-12-14T15:00:00.000Z');
export const fp = (s) => (s && s.length > 40 ? `sha256:${createHash('sha256').update(s).digest('hex')}:${s.length}` : s);
// El reloj de la sesión (SessionTimer) cuenta con un setInterval REAL sobre un Date falso: su texto depende de cuántos segundos reales pasaron
// entre pasos (y de la carga de la máquina). Es un componente aparte y no se toca en el refactor: se enmascara su texto.
const clean = (html) => html.replace(/ value="[^"]*"/g, '').replace(/(<span class="text-\[11px\] text-slate-500 font-mono leading-none shrink-0">)[^<]*(<\/span>)/g, '$1(reloj)$2').replace(/(data-testid="session-clock">)[^<]*(<\/span>)/g, '$1(reloj)$2');
const wait = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });

// ── Compactado de la sesión del store ─────────────────────────────────────────────────────────────────────────────
// Legible y corto (el repo guarda este golden en un solo archivo bajo el límite de tamaño de tests/): ids sin el milisegundo, campos nulos omitidos,
// y cada estado guarda solo lo que cambió respecto del anterior de la misma secuencia (el primero lleva la sesión completa).
const short = (v) => (typeof v === 'string' ? v.replace(/imp-set-\d+-/g, 's').replace(/imp-ex-\d+-/g, 'x').replace(/(session|ss)-\d{10,}/g, '$1') : v);
const cset = (s) => {
  if (!s) return String(s);
  const bits = [short(s.id), s.type || 'normal', `${s.weight ?? ''}×${s.reps ?? ''}`];
  if (s.rpe !== undefined && s.rpe !== '') bits.push(`@${s.rpe}`);
  bits.push(s.completed ? '✓' : '·');
  if (s.seconds) bits.push(`${s.seconds}s`);
  if (s.targetSeconds) bits.push(`obj${s.targetSeconds}s`);
  if (s.planned) bits.push('plan');
  if (s.notes) bits.push(`"${s.notes}"`);
  return bits.join(' ');
};
const rel = (iso) => (iso ? `+${Math.round((Date.parse(iso) - T0) / 1000)}s` : undefined);
const cex = (e) => {
  const o = { id: short(e.id), name: e.name };
  const put = (k, v) => { if (v !== null && v !== undefined && v !== '') o[k] = v; };
  put('eq', e.equipment); put('tag', e.tag); put('ss', short(e.supersetId)); put('rest', e.restSeconds); put('fin', rel(e.finishedAt));
  put('note', e.exerciseNotes); put('from', e.replacedFrom?.name); put('plan', e.coachPlan?.length);
  o.sets = (e.sets || []).map(cset);
  return o;
};
export const compact = (session) => (session ? {
  id: short(session.id), name: session.name, routineId: session.routineId ?? null, start: rel(session.startTime), phase: (session.phaseEnabledExIds ?? []).map(short),
  exercises: (session.exercises || []).map(cex),
} : null);
const diffStore = (prev, cur) => {
  if (!cur) return null;
  if (!prev) return cur;
  const out = {};
  for (const k of ['id', 'name', 'routineId', 'start']) if (prev[k] !== cur[k]) out[k] = cur[k];
  if (JSON.stringify(prev.phase) !== JSON.stringify(cur.phase)) out.phase = cur.phase;
  const pid = prev.exercises.map((e) => e.id); const cid = cur.exercises.map((e) => e.id);
  if (JSON.stringify(pid) !== JSON.stringify(cid)) out.order = cid;
  const before = new Map(prev.exercises.map((e) => [e.id, JSON.stringify(e)]));
  const changed = cur.exercises.filter((e) => before.get(e.id) !== JSON.stringify(e));
  if (changed.length) out.changed = changed;
  return out;
};

// ── Arranque ─────────────────────────────────────────────────────────────────────────────────────────────────────
// `routine`: lo que recibe startSession. `dbRoutines` / `blocks`: filas de Dexie. `history`: la prop de la vista. `before()`: metadata (localStorage).
export const boot = async ({ routine, history = [], blocks = [], dbRoutines = [], before = () => {}, props = {}, syncRender = false, view = 'old', withRest = false }) => {
  const { db } = await import('../../src/db/database.js');
  const { useSessionStore, cancelPendingSessionPersist } = await import('../../src/stores/sessionStore.js');
  // view 'old' = ActiveSession.jsx (la del golden); view 'new' = ActiveSessionNew.jsx («Diseño nuevo», zona 1).
  const { default: ActiveSession } = await import(view === 'new' ? '../../src/components/ActiveSessionNew.jsx' : '../../src/components/ActiveSession.jsx');
  const { ConfirmProvider } = await import('../../src/components/ui/ConfirmDialog.jsx');
  cleanup(); cancelPendingSessionPersist();
  await Promise.all(db.tables.map((t) => t.clear()));
  if (view === 'old') (await import('../../src/stores/designStore.js')).useDesignStore.setState({ newDesign: false }); // diseño anterior, a propósito
  localStorage.clear();
  vi.setSystemTime(T0);
  await db.blocks.bulkAdd(blocks); await db.routines.bulkAdd(dbRoutines);
  before();
  useSessionStore.setState({ session: null, lastDeleted: null });
  useSessionStore.getState().startSession(routine);

  const events = []; const toasts = []; const calls = []; let vibrations = 0; let lastAction = null; let prevStore = null;
  const onRest = (e) => events.push({ ...e.detail });
  window.addEventListener('iron-cmdr:start-rest-timer', onRest);
  const prevVibrate = Object.getOwnPropertyDescriptor(navigator, 'vibrate'); // se restaura en stop()
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { vibrations += 1; return true; } });
  const showNotify = (message, type, opts) => { toasts.push([message, type, opts ? { duration: opts.duration, action: opts.action?.label } : undefined]); lastAction = opts?.action ?? null; };
  const onFinishMission = async (name, exercises, saveAsTemplate) => { calls.push(['finish', name, saveAsTemplate, (exercises || []).length]); };
  const onDiscardSession = () => { calls.push(['discard']); };
  const viewProps = {
    onFinishMission, onDiscardSession, history, customExercises: [], addCustomExercise: () => {}, removeCustomExercise: () => {},
    barUnit: 'kg', showNotify, globalIncrementOverrides: {}, ...props,
  };
  let sessionView = React.createElement(ActiveSession, viewProps);
  // Vista nueva: el cierre es la hoja que monta App (no la vista). Acá, el mismo montaje.
  if (view === 'new') {
    const { CloseSheet } = await import('../../src/components/session-new/CloseSheet.jsx');
    const { useRoutines } = await import('../../src/db/hooks.js');
    const Host = () => {
      const [open, setOpen] = React.useState(false);
      const session = useSessionStore((s) => s.session);
      const routines = useRoutines();
      return React.createElement(React.Fragment, null,
        React.createElement(ActiveSession, { ...viewProps, onRequestFinish: () => setOpen(true) }),
        open && session && React.createElement(CloseSheet, {
          session, routines: routines || [], onClose: () => setOpen(false), onDiscard: viewProps.onDiscardSession,
          onSave: async (name, exercises, saveAsTemplate) => { await viewProps.onFinishMission(name, exercises, saveAsTemplate); return { estado: 'guardada' }; },
        }));
    };
    sessionView = React.createElement(Host);
  }
  // `withRest`: como en App, UN proveedor del descanso con la burbuja / overlay (AdvancedTimer) y la barra inferior compacta al lado de la vista.
  let tree = sessionView;
  if (withRest) {
    const { RestTimerProvider } = await import('../../src/context/RestTimerContext.jsx');
    const { default: AdvancedTimer } = await import('../../src/features/AdvancedTimer.jsx');
    const { default: BottomNav } = await import('../../src/components/layout/BottomNav.jsx');
    const { ClipboardList, Clock } = await import('lucide-react');
    const tabs = [{ id: 'routines', label: 'Rutinas', icon: ClipboardList }, { id: 'history', label: 'Historial', icon: Clock }];
    tree = React.createElement(RestTimerProvider, null, React.createElement(AdvancedTimer), sessionView, React.createElement(BottomNav, { tabs, activeTab: props.navTab || 'routines', isTraining: true, onSelect: props.onNavSelect || (() => {}), nuevo: view === 'new', enSesion: view === 'new' && !props.navTab, onEntrar: props.onEntrar }));
  }
  const rendered = render(React.createElement(ConfirmProvider, null, tree));
  const container = rendered.container;
  // `syncRender`: cada cambio del store renderiza AL INSTANTE (flushSync desde un suscriptor registrado después del de React). En producción React agrupa
  // los renders hasta que termina el handler; con esto se vuelve visible el ORDEN de lo que un handler hace antes y después de escribir en el store.
  let unsub = () => {};
  if (syncRender) { const { flushSync } = await import('react-dom'); unsub = useSessionStore.subscribe(() => flushSync(() => {})); }
  const store = () => useSessionStore.getState().session;
  const settle = (ms = 80) => wait(ms);
  await settle(120); // useRoutines y useActiveBlocks (Dexie) cargan async: las primeras pasadas salen sin plantillas ni bloques

  const portals = () => [...document.body.children].filter((c) => c !== container).map((c) => c.outerHTML).join('');
  const timerKeys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => k?.startsWith('ironcmdr_timedset_timer_')).sort();
  const a = {
    container, events, toasts, calls, store, settle, wait, screen, within, fireEvent, act,
    tick: (s = 1) => vi.setSystemTime(Date.now() + s * 1000),
    // ── consultas de la UI ──
    card: (name) => screen.getAllByTitle('Cambiar ejercicio').find((b) => b.textContent.trim() === name).closest('div.bg-slate-800'),
    // ── acciones por la UI (cada una avanza el reloj 1 s) ──
    click: async (el) => { a.tick(); fireEvent.click(el); await settle(); },
    complete: (name, i) => a.click(within(a.card(name)).getAllByLabelText(/^(Completar|Desmarcar)$/)[i]),
    del: (name, i) => a.click(within(a.card(name)).getAllByLabelText('Borrar serie')[i]),
    addSet: (name) => a.click(within(a.card(name)).getByRole('button', { name: 'Serie' })),
    delEx: (name) => a.click(a.card(name).querySelector('div.p-3 button[class*="hover:text-red-500"]')),
    undo: async () => { a.tick(); await act(async () => { lastAction?.onClick(); }); await settle(); },
    move: (name, dir) => a.click(within(a.card(name)).getByLabelText(dir < 0 ? 'Subir ejercicio' : 'Bajar ejercicio')),
    link: (name) => a.click(within(a.card(name)).getByLabelText('Encadenar con el de abajo (superset)')),
    finishEx: (name) => a.click(within(a.card(name)).getByRole('button', { name: /Finalizar ejercicio|Finalizar superset|min$|Finalizado|Reabrir/ })),
    cycleType: (name, i) => a.click(within(a.card(name)).getAllByLabelText('Cambiar tipo de serie')[i]),
    rest: (name) => a.click(within(a.card(name)).getByTitle('Toca para cambiar descanso')),
    open: (name, label) => a.click(within(a.card(name)).getByLabelText(label)),
    // teclado
    field: (name, i, f) => a.click(within(a.card(name)).getAllByLabelText({ weight: 'Editar peso', reps: 'Editar reps', rpe: 'Editar RPE' }[f])[i]),
    type: async (digits) => { for (const d of String(digits)) { a.tick(0); fireEvent.keyDown(window, { key: d }); } await settle(); },
    backspace: async (n = 1) => { for (let k = 0; k < n; k++) fireEvent.keyDown(window, { key: 'Backspace' }); await settle(); },
    next: async () => { fireEvent.keyDown(window, { key: 'Tab' }); await settle(); },
    switchTo: async (label) => { fireEvent.click(within(document.body).getAllByText(label, { selector: 'div' }).find((e) => e.closest('button'))?.closest('button')); await settle(); },
    // vaciar el campo con la pulsación larga del ⌫ (600 ms)
    clearField: async () => { const bs = screen.queryByText('⌫') ?? screen.getByRole('button', { name: 'Borrar' }); /* diseño anterior / hoja nueva */ fireEvent.pointerDown(bs); await wait(700); fireEvent.pointerUp(bs); await settle(); },
    closeKeypad: async () => { fireEvent.keyDown(window, { key: 'Escape' }); await settle(320); },
    // modales
    text: (t, opts) => screen.getByText(t, opts),
    clickText: (t, opts) => a.click(screen.getByText(t, opts)),
    clickLast: (t, opts) => a.click(screen.getAllByText(t, opts).at(-1)),   // la opción de un picker (portal) es la última con ese texto
    clickRole: (name, opts = {}) => a.click(screen.getByRole('button', { name, ...opts })),
    // estado
    holdRunning: (on = true) => { localStorage.setItem('ironcmdr_timedset_timer_ghost_0', JSON.stringify(on ? { startedAt: Date.now() } : { startedAt: Date.now() - 5000, stoppedAt: Date.now() })); },
    // Espera a que el DOM deje de cambiar (Dexie y los efectos async terminan solos): dos lecturas iguales seguidas.
    quiet: async () => {
      let prev = null;
      for (let i = 0; i < 25; i++) {
        await settle(60);
        const now = container.innerHTML + portals();
        if (now === prev) return;
        prev = now;
      }
    },
    snap: async (key, { dexie = false } = {}) => {
      await a.quiet();
      const full = compact(store());
      const rec = {
        html: fp(clean(container.innerHTML)), portals: fp(clean(portals())), store: diffStore(prevStore, full),
        events: events.splice(0), toasts: toasts.splice(0), calls: calls.splice(0), vibrate: vibrations, timers: timerKeys(),
      };
      vibrations = 0; prevStore = full;
      if (!rec.portals) delete rec.portals;
      if (!rec.events.length) delete rec.events;
      if (!rec.toasts.length) delete rec.toasts;
      if (!rec.calls.length) delete rec.calls;
      if (!rec.timers.length) delete rec.timers;
      if (dexie) { // el store y Dexie dicen lo mismo (la escritura va con 500 ms de debounce)
        await wait(560);
        const { getSetting } = await import('../../src/db/repository.js');
        expect(compact(await getSetting('activeSession'))).toEqual(full);
        rec.dexie = 'igual al store';
      }
      if (process.env.GOLDEN_RAW) { RAW[key] = { html: clean(container.innerHTML), portals: clean(portals()) }; }
      return rec;
    },
    stop: () => {
      unsub(); window.removeEventListener('iron-cmdr:start-rest-timer', onRest); cleanup();
      if (prevVibrate) Object.defineProperty(navigator, 'vibrate', prevVibrate); else delete navigator.vibrate;
    },
  };
  return a;
};

const RAW = {};
export const writeRaw = () => { if (process.env.GOLDEN_RAW) fs.writeFileSync(process.env.GOLDEN_RAW, JSON.stringify(RAW)); };
