// @vitest-environment jsdom
// Descanso del «Diseño nuevo» (zona 1 · D2): UNA instancia (contexto en App), SIN burbuja; la fila «Descanso · 1:42» bajo HECHA (tarjeta abierta y superset), la hoja (sin pausa ni
// atajos), el tiempo en volt en la pestaña de la sesión y la alerta de fin con los tokens nuevos. Paridad con la vista actual en el gesto de PiP/audio (dentro del toque de HECHA),
// el evento de descanso, la clave guardada y la cancelación por un hold.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { fireEvent, screen, within, cleanup, act } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';

const BG = []; let bgParams = null;
vi.mock('../src/features/restBackground', async (orig) => ({
  ...(await orig()),
  startBackground: async (p) => { bgParams = p; BG.push('start'); },
  stopBackground: () => { BG.push('stop'); }, bgPreAlert: async () => false, bgComplete: () => { BG.push('complete'); }, bgHandlesAlarm: () => false, bgAlarming: () => false,
}));
vi.mock('../src/services/audioService.js', async (orig) => ({ ...(await orig()), playTacticalAlarm: () => {}, playPreAlert: () => {}, stopAlarm: () => {} }));

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', seconds: '', companionValue: '', completed: false, ...extra });
const KEY = 'ironcmdr_active_timer';
const routine = () => ({ id: null, name: 'LEGS', exercises: [
  { id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 60, sets: [st('a1', { weight: '100', reps: '5' }), st('a2', { weight: '100', reps: '5' })] },
  { id: 'e2', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('b1', { weight: '10', reps: '6' })] },
] });
const grupo = () => ({ id: null, name: 'ACC', exercises: [
  { id: 'g1', name: 'Curl Bayesiano', equipment: 'dumbbell', restSeconds: 45, supersetId: 'ss', sets: [st('c1', { weight: '20', reps: '10' }), st('c2', { weight: '20', reps: '10' })] },
  { id: 'g2', name: 'Extensión Katana', equipment: 'cable', restSeconds: 75, supersetId: 'ss', sets: [st('d1', { weight: '18', reps: '10' }), st('d2', { weight: '18', reps: '10' })] },
] });
let designMod;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); designMod = await import('../src/stores/designStore.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup(); designMod.useDesignStore.setState({ newDesign: false });
});
const bootN = async (rt = routine, extra = {}) => { designMod.useDesignStore.setState({ newDesign: true }); BG.length = 0; bgParams = null; return boot({ routine: rt(), view: 'new', withRest: true, ...extra }); };
const bootO = async () => { designMod.useDesignStore.setState({ newDesign: false }); BG.length = 0; bgParams = null; return boot({ routine: routine(), view: 'old', withRest: true }); };
const hecha = () => screen.getByRole('button', { name: /^HECHA/ });
const row = () => screen.queryByRole('button', { name: /^Descanso \d/ });
const bubble = () => document.querySelector('div.fixed.top-0.left-0');
const stored = () => JSON.parse(localStorage.getItem(KEY) || 'null');
const at = async (a, s) => { a.tick(s); await a.wait(330); };

describe('descanso nuevo: una instancia, sin burbuja', () => {
  it('no se dibuja la burbuja; sin descanso no hay fila ni hoja; el ícono de la sesión es el normal', async () => {
    const a = await bootN();
    expect(bubble()).toBeNull(); expect(row()).toBeNull(); expect(screen.getByRole('button', { name: 'Rutinas' })).toBeTruthy(); expect(screen.queryByTestId('nav-rest-time')).toBeNull();
    a.stop();
  }, 60000);

  it('HECHA arranca el descanso: la fila «Descanso · 1:00» con su barra aparece bajo HECHA y baja con el tiempo; nada flota', async () => {
    const a = await bootN();
    await a.click(hecha());
    expect(row()).toBeTruthy(); expect(row().textContent).toContain('1:00'); expect(bubble()).toBeNull();
    expect(hecha().compareDocumentPosition(row()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); // bajo HECHA
    const w0 = parseFloat(row().querySelector('[data-rest-bar]').style.width); expect(w0).toBeGreaterThan(90);
    await at(a, 20);
    expect(row().textContent).toMatch(/0:3\d|0:4\d/); expect(parseFloat(row().querySelector('[data-rest-bar]').style.width)).toBeLessThan(w0);
    a.stop();
  }, 60000);

  it('en el superset: la fila va bajo HECHA · SIGUE y solo tras el último miembro (reps)', async () => {
    const a = await bootN(grupo);
    await a.click(hecha()); expect(row()).toBeNull(); // A no es el último: sin descanso
    await a.click(hecha()); expect(row()).toBeTruthy(); expect(row().textContent).toContain('1:15');
    expect(hecha().compareDocumentPosition(row()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    a.stop();
  }, 60000);

  it('un hold que arranca cancela el descanso (la fila desaparece y la clave se borra)', async () => {
    const a = await bootN();
    await a.click(hecha()); expect(row()).toBeTruthy();
    await a.act(async () => { window.dispatchEvent(new CustomEvent('iron-cmdr:cancel-rest-timer')); }); await a.settle();
    expect(row()).toBeNull(); expect(stored()).toBeNull();
    a.stop();
  }, 60000);

  it('restaurar tras recargar: un descanso guardado vuelve a mostrarse en la fila', async () => {
    const a = await bootN();
    localStorage.setItem(KEY, JSON.stringify({ startedAt: Date.now() - 20000, duration: 90, accumulatedMs: 0, adjustSecs: 0, exerciseName: 'Sentadilla', next: null }));
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    cleanup(); // simula la recarga: se vuelve a montar con la sesión ya cargada
    const b = await bootN(); localStorage.setItem(KEY, JSON.stringify({ startedAt: Date.now() - 20000, duration: 90, accumulatedMs: 0, adjustSecs: 0, exerciseName: 'Sentadilla', next: null }));
    await b.act(async () => { useSessionStore.setState({ hydrated: false }); }); await b.act(async () => { useSessionStore.setState({ hydrated: true }); }); await b.settle();
    expect(row()).toBeTruthy(); expect(row().textContent).toContain('1:1');
    b.stop(); void a;
  }, 60000);
});

describe('paridad del gesto de PiP / audio y del evento con la vista actual', () => {
  it('HECHA llama a startBackground DENTRO del mismo toque (síncrono) con onStop / onDismiss / getSnapshot, igual que en la vista actual', async () => {
    const run = async (view) => {
      const a = view === 'new' ? await bootN() : await bootO();
      const btn = view === 'new' ? hecha() : within(a.card('Sentadilla')).getAllByLabelText(/^(Completar|Desmarcar)$/)[0];
      a.tick(); fireEvent.click(btn); // sin await: lo que no ocurre dentro del toque no cuenta como «dentro del gesto»
      const sync = { calls: BG.filter((x) => x === 'start').length, shape: Object.keys(bgParams || {}).sort(), key: stored() && { dur: stored().duration, ex: stored().exerciseName, next: stored().next } };
      await a.settle(); a.stop(); return sync;
    };
    const o = await run('old'); const n = await run('new');
    expect(n).toEqual(o); expect(n.calls).toBe(1); expect(n.shape).toEqual(['getSnapshot', 'onDismiss', 'onStop']); expect(n.key).toEqual({ dur: 60, ex: 'Sentadilla', next: 'Sentadilla · serie 2' });
  }, 90000);

  it('el PiP lee el tema de la instantánea: newDesign true con el diseño nuevo y false con el actual (el resto de la instantánea igual)', async () => {
    const snap = async (view) => { const a = view === 'new' ? await bootN() : await bootO(); const b = view === 'new' ? hecha() : within(a.card('Sentadilla')).getAllByLabelText(/^(Completar|Desmarcar)$/)[0]; await a.click(b); const x = bgParams.getSnapshot(); a.stop(); return x; };
    const n = await snap('new'); const o = await snap('old');
    expect(n.newDesign).toBe(true); expect(o.newDesign).toBe(false);
    expect(Object.keys(n).sort()).toEqual(['name', 'newDesign', 'next', 'remainingSecs', 'totalSecs']); expect({ ...n, newDesign: 0 }).toEqual({ ...o, newDesign: 0 });
  }, 90000);

  it('onStop (saltar el descanso desde el PiP / notificación) quita la fila', async () => {
    const a = await bootN();
    await a.click(hecha()); await a.act(async () => { bgParams.onStop(); }); await a.settle(); expect(row()).toBeNull();
    a.stop();
  }, 60000);
});

describe('hoja del descanso (sin pausa ni atajos)', () => {
  it('tocar la fila abre la hoja: tiempo grande, barra, −15/+15 y TERMINAR DESCANSO; sin Pausar, Iniciar, atajos ni «Cambiar»', async () => {
    const a = await bootN();
    await a.click(hecha()); await a.click(row());
    const sheet = screen.getByRole('dialog', { name: 'Descanso' });
    expect(within(sheet).getByText(/Descanso · Sentadilla/)).toBeTruthy(); expect(within(sheet).getByLabelText(/^Quedan 0:5/)).toBeTruthy(); expect(within(sheet).getByRole('progressbar')).toBeTruthy();
    ['Restar 15 segundos', 'Sumar 15 segundos'].forEach((n) => expect(within(sheet).getByRole('button', { name: n })).toBeTruthy());
    expect(within(sheet).getByRole('button', { name: 'TERMINAR DESCANSO' })).toBeTruthy();
    ['Pausar', 'Iniciar', 'Reiniciar'].forEach((n) => expect(within(sheet).queryByRole('button', { name: n })).toBeNull());
    ['30s', '1m', '1m30', '2m', '3m', '4m', '0:30', '1:00', '1:30'].forEach((t) => expect(within(sheet).queryByText(t, { selector: 'button' })).toBeNull());
    expect(within(sheet).queryByText('Cambiar')).toBeNull();
    a.stop();
  }, 60000);

  it('±15 suma y resta (y lo guarda en la clave); TERMINAR DESCANSO lo termina, cierra la hoja y borra la clave; ✕ cierra sin terminar', async () => {
    const a = await bootN();
    await a.click(hecha()); await a.click(row());
    await a.click(screen.getByRole('button', { name: 'Sumar 15 segundos' })); expect(stored().adjustSecs).toBe(15); expect(screen.getByLabelText(/^Quedan 1:1/)).toBeTruthy();
    await a.click(screen.getByRole('button', { name: 'Restar 15 segundos' })); expect(stored().adjustSecs).toBe(0);
    await a.click(screen.getByRole('button', { name: 'Cerrar' })); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull(); expect(row()).toBeTruthy();
    await a.click(row()); await a.click(screen.getByRole('button', { name: 'TERMINAR DESCANSO' }));
    expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull(); expect(row()).toBeNull(); expect(stored()).toBeNull();
    a.stop();
  }, 60000);

  it('en los últimos 10 s el tiempo de la hoja pasa a rojo; al terminar la hoja se cierra sola', async () => {
    const a = await bootN();
    await a.click(hecha()); await a.click(row()); await at(a, 52);
    expect(screen.getByLabelText(/^Quedan 0:0/).className).toContain('text-int-red');
    await at(a, 15); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull(); expect(screen.getByRole('alertdialog', { name: 'Descanso terminado' })).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('fila en las tarjetas de tiempo y la hoja que no reaparece', () => {
  const timedRt = () => ({ id: null, name: 'T', exercises: [{ id: 'e-pl', name: 'Plancha', equipment: 'bodyweight', restSeconds: 45, sets: [st('p1', { targetSeconds: 45 }), st('p2', { targetSeconds: 45 })] }] });
  const meta = async () => { const m = await import('../src/constants/exerciseMetadata.js'); m.setMeasurement('Plancha', 'time'); m.setCompanion('Plancha', 'difficulty'); };
  it('ejercicio de tiempo: HECHA con un tiempo guardado arranca el descanso y la fila va bajo el bloque del reloj', async () => {
    await meta(); const a = await bootN(timedRt);
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); useSessionStore.getState().updateSet('e-pl', 0, 'seconds', '40'); }); await a.settle();
    await a.click(hecha()); expect(row()).toBeTruthy(); expect(row().textContent).toContain('0:45');
    expect(hecha().compareDocumentPosition(row()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    a.stop();
  }, 60000);

  it('superset con un miembro de tiempo: tras el último de la ronda, la fila va bajo el bloque del reloj del que toca', async () => {
    await meta();
    const rt = () => ({ id: null, name: 'G', exercises: [
      { id: 'e-pl', name: 'Plancha', equipment: 'bodyweight', restSeconds: 50, supersetId: 'ss', sets: [st('p1', { targetSeconds: 45 }), st('p2', { targetSeconds: 45 })] },
      { id: 'g1', name: 'Curl Bayesiano', equipment: 'dumbbell', restSeconds: 45, supersetId: 'ss', sets: [st('c1', { weight: '20', reps: '10' }), st('c2', { weight: '20', reps: '10' })] },
    ] });
    const a = await bootN(rt);
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); useSessionStore.getState().updateSet('e-pl', 0, 'seconds', '40'); }); await a.settle();
    await a.click(hecha()); // Plancha hecha → toca Curl
    await a.click(hecha()); // Curl es el último: descanso; vuelve Plancha (ronda 2, tiempo)
    expect(screen.getByRole('heading', { name: 'Plancha' })).toBeTruthy(); expect(row()).toBeTruthy(); expect(row().textContent).toContain('0:45');
    expect(screen.getByLabelText('Iniciar timer').compareDocumentPosition(row()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    a.stop();
  }, 120000);

  it('una hoja abierta que se queda sin descanso (saltado desde el PiP) no reaparece con el descanso siguiente', async () => {
    const a = await bootN();
    await a.click(hecha()); await a.click(row()); expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeTruthy();
    await a.act(async () => { bgParams.onStop(); }); await a.settle(); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull();
    await a.click(hecha()); expect(row()).toBeTruthy(); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull();
    a.stop();
  }, 60000);

  it('un cronómetro que corría en la burbuja (vista actual) no se muestra como descanso (fila ni barra) al encender el diseño nuevo', async () => {
    designMod.useDesignStore.setState({ newDesign: false }); BG.length = 0;
    const a = await boot({ routine: routine(), view: 'new', withRest: true }); // la vista nueva con la burbuja todavía dibujada (interruptor apagado)
    await a.click(bubble()); await a.click(screen.getByRole('button', { name: 'Iniciar' })); expect(bubble()).not.toBeNull();
    await a.act(async () => { designMod.useDesignStore.setState({ newDesign: true }); }); await a.settle();
    expect(bubble()).toBeNull(); expect(row()).toBeNull(); expect(screen.queryByTestId('nav-rest-time')).toBeNull();
    a.stop();
  }, 60000);

  it('la barra de la hoja se vacía con el tiempo', async () => {
    const a = await bootN();
    await a.click(hecha()); await a.click(row()); await at(a, 20);
    const w = parseFloat(screen.getByRole('progressbar', { name: 'Descanso' }).firstChild.style.width); expect(w).toBeLessThan(75); expect(w).toBeGreaterThan(40);
    a.stop();
  }, 60000);

  it('la alerta dice «terminó hace…» solo pasados 5 s de haber terminado', async () => {
    const a = await bootN();
    await a.click(hecha()); await at(a, 63); const back = async () => { await a.act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); };
    await back(); expect(screen.getByRole('alertdialog').textContent).not.toContain('terminó hace');
    await at(a, 4); await back(); expect(screen.getByRole('alertdialog').textContent).not.toContain('terminó hace'); // 4 s
    await at(a, 4); await back(); expect(screen.getByRole('alertdialog').textContent).toContain('terminó hace');
    a.stop();
  }, 60000);
});

describe('sin tarjeta abierta con HECHA: la fila va igual en la pantalla (nunca el descanso solo en la barra)', () => {
  const finalizar = () => screen.getByRole('button', { name: 'FINALIZAR SESIÓN' });
  const store = async () => (await import('../src/stores/sessionStore.js')).useSessionStore;
  const one = () => ({ id: null, name: 'U', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 60, sets: [st('a1', { weight: '100', reps: '5' })] }] });
  const two = () => ({ id: null, name: 'D', exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 60, sets: [st('a1', { weight: '100', reps: '5' })] },
    { id: 'e2', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('b1', { weight: '10', reps: '6' })] },
  ] });
  it('todo hecho: la última HECHA arranca el descanso y la fila queda justo sobre FINALIZAR SESIÓN (una sola, y abre la hoja)', async () => {
    const a = await bootN(one);
    await a.click(hecha());
    expect(finalizar()).toBeTruthy(); expect(screen.getAllByRole('button', { name: /^Descanso \d/ })).toHaveLength(1);
    expect(row().compareDocumentPosition(finalizar()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); // la fila va antes (sobre) FINALIZAR
    expect(row().textContent).toContain('1:00'); expect(screen.getByTestId('nav-rest-time')).toBeTruthy();
    await a.click(row()); expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeTruthy();
    a.stop();
  }, 60000);

  it('un ejercicio ya terminado abierto a mano (sin HECHA): la fila va DENTRO de su tarjeta, arriba de su lista (una sola)', async () => {
    const a = await bootN(two);
    await a.click(hecha()); // Sentadilla hecha: sigue abierta mientras corre el descanso
    await a.click(screen.getByRole('button', { name: /Dominadas/ })); // la suelta
    await a.click(screen.getByRole('button', { name: /Sentadilla/ })); // abre a mano la terminada: sin HECHA
    expect(screen.queryByRole('button', { name: /^HECHA/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Descanso \d/ })).toHaveLength(1);
    const card = screen.getByRole('heading', { name: 'Sentadilla' }).closest('section');
    expect(card.contains(row())).toBe(true);
    expect(row().compareDocumentPosition(screen.getByLabelText('Editar serie 1')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); // arriba de su lista de series
    a.stop();
  }, 60000);

  it('un grupo ya terminado abierto a mano (hay otro ejercicio pendiente): sin HECHA, la fila va al final de la lista', async () => {
    const rt = () => ({ id: null, name: 'GP', exercises: [
      { id: 'g1', name: 'Curl Bayesiano', equipment: 'dumbbell', restSeconds: 45, supersetId: 'ss', sets: [st('c1', { weight: '20', reps: '10' })] },
      { id: 'g2', name: 'Extensión Katana', equipment: 'cable', restSeconds: 75, supersetId: 'ss', sets: [st('d1', { weight: '18', reps: '10' })] },
      { id: 'e3', name: 'Dominadas', equipment: 'bodyweight', restSeconds: 90, sets: [st('b1', { weight: '10', reps: '6' })] },
    ] });
    const a = await bootN(rt);
    await a.click(hecha()); await a.click(hecha()); // el grupo termina: descanso; pasa a Dominadas
    await a.click(screen.getByRole('button', { name: /Curl Bayesiano/ })); // abre a mano el grupo terminado
    expect(screen.queryByRole('button', { name: /^HECHA/ })).toBeNull(); expect(screen.getByText('DUETO', { exact: false })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Descanso \d/ })).toHaveLength(1);
    expect(row().compareDocumentPosition(screen.getByRole('button', { name: '+ Ejercicio' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    a.stop();
  }, 90000);

  it('la fila de una tarjeta lleva la superficie de la tarjeta (ic-bg); la suelta (grupo terminado abierto a mano) la suya (ic-surface)', async () => {
    const a = await bootN(two);
    await a.click(hecha()); expect(row().className).toContain('bg-ic-bg'); expect(row().className).not.toContain('bg-ic-surface');
    a.stop();
    const g = await bootN(grupo);
    for (let k = 0; k < 4; k++) await g.click(hecha());
    expect(row().className).toContain('bg-ic-surface'); expect(row().className).not.toContain('bg-ic-bg');
    g.stop();
  }, 90000);

  it('con una tarjeta con HECHA la fila va en ella y NO se duplica al final', async () => {
    const a = await bootN(() => ({ id: null, name: 'D2', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 60, sets: [st('a1', { weight: '100', reps: '5' }), st('a2', { weight: '100', reps: '5' })] }] }));
    await a.click(hecha());
    expect(screen.getAllByRole('button', { name: /^Descanso \d/ })).toHaveLength(1);
    expect(hecha().compareDocumentPosition(row()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    a.stop();
  }, 60000);

  it('un grupo terminado abierto: la fila al final; sin descanso en curso no hay fila en ningún lado', async () => {
    const a = await bootN(grupo);
    for (let k = 0; k < 4; k++) await a.click(hecha());
    expect(finalizar()).toBeTruthy(); expect(row()).toBeTruthy();
    await a.click(row()); await a.click(screen.getByRole('button', { name: 'TERMINAR DESCANSO' }));
    expect(row()).toBeNull();
    a.stop();
  }, 90000);
});

describe('ícono de la sesión en la barra', () => {
  it('con un descanso corriendo muestra el tiempo en volt en lugar del ícono; tocarlo en la sesión abre la hoja; desde otra pestaña lleva a la sesión', async () => {
    const picked = [];
    const a = await bootN(routine, { props: { onNavSelect: (id) => picked.push(id) } });
    await a.click(hecha());
    const t = screen.getByTestId('nav-rest-time'); expect(t.textContent).toBe('1:00'); expect(t.className).toContain('text-volt');
    await a.click(screen.getByRole('button', { name: /^Rutinas · descanso/ }));
    expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeTruthy(); expect(picked).toEqual([]);
    a.stop();
    const b = await bootN(routine, { props: { navTab: 'history', onNavSelect: (id) => picked.push(id) } });
    await b.click(hecha()); await b.click(screen.getByRole('button', { name: /^Rutinas · descanso/ }));
    expect(picked).toEqual(['routines']); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull();
    b.stop();
  }, 90000);

  it('sin descanso el ícono es el normal (sin temporizador libre); al terminar el descanso vuelve', async () => {
    const a = await bootN();
    await a.click(hecha()); await a.click(row()); await a.click(screen.getByRole('button', { name: 'TERMINAR DESCANSO' }));
    expect(screen.queryByTestId('nav-rest-time')).toBeNull(); expect(screen.getByRole('button', { name: 'Rutinas' })).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('alerta de fin con los tokens nuevos', () => {
  it('mismo texto y comportamiento que la actual; fondo volt (no ámbar); APAGAR y tocar la alerta la apagan; la vista actual sigue ámbar', async () => {
    const a = await bootN();
    await a.click(hecha()); await at(a, 66);
    const al = screen.getByRole('alertdialog', { name: 'Descanso terminado' });
    expect(al.className).toContain('bg-volt'); expect(al.className).not.toContain('amber');
    expect(al.textContent).toContain('DESCANSO'); expect(al.textContent).toContain('de Sentadilla'); expect(al.textContent).toContain('Sentadilla · serie 2'); expect(al.textContent).toContain('Toca para apagar');
    await a.click(within(al).getByRole('button', { name: 'APAGAR' })); expect(screen.queryByRole('alertdialog')).toBeNull();
    await a.click(hecha()); await at(a, 66); await a.click(screen.getByRole('alertdialog')); expect(screen.queryByRole('alertdialog')).toBeNull();
    a.stop();
    const o = await bootO();
    await o.click(within(o.card('Sentadilla')).getAllByLabelText(/^(Completar|Desmarcar)$/)[0]); await at(o, 66);
    expect(screen.getByRole('alertdialog', { name: 'Descanso terminado' }).className).toContain('bg-amber-500');
    o.stop();
  }, 120000);
});

describe('vista actual intacta', () => {
  it('con el interruptor apagado: burbuja y hoja de siempre, sin fila, sin ícono con tiempo', async () => {
    const a = await bootO();
    await a.click(within(a.card('Sentadilla')).getAllByLabelText(/^(Completar|Desmarcar)$/)[0]);
    expect(bubble()).not.toBeNull(); expect(row()).toBeNull(); expect(screen.queryByTestId('nav-rest-time')).toBeNull();
    a.stop();
  }, 60000);
});
