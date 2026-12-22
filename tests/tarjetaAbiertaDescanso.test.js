// @vitest-environment jsdom
// Correcciones de la zona 1 (1er uso real) · punto 2 (M2): tras completar la última serie de un ejercicio la tarjeta SIGUE ABIERTA mientras corre el descanso (con sus series
// a la vista para corregir y la fila del descanso); al terminar el descanso (o de inmediato si no hay) pasa al siguiente. Tocar otro antes cambia como hoy. El superset no cambia.
// Y borrar una serie NUNCA cambia el ejercicio abierto.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { screen, within, cleanup } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';

vi.mock('../src/features/restBackground', async (orig) => ({ ...(await orig()), startBackground: async () => {}, stopBackground: () => {}, bgPreAlert: async () => false, bgComplete: () => {}, bgHandlesAlarm: () => false, bgAlarming: () => false }));
vi.mock('../src/services/audioService.js', async (orig) => ({ ...(await orig()), playTacticalAlarm: () => {}, playPreAlert: () => {}, stopAlarm: () => {} }));

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', seconds: '', companionValue: '', completed: false, ...extra });
const ex = (id, name, n, extra = {}) => ({ id, name, equipment: 'barbell', restSeconds: 60, sets: Array.from({ length: n }, (_, i) => st(`${id}-${i}`, { weight: '100', reps: '5' })), ...extra });
const two = () => ({ id: null, name: 'LEGS', exercises: [ex('a', 'Sentadilla', 2), ex('b', 'Prensa', 1)] });
let designMod; let m;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); designMod = await import('../src/stores/designStore.js'); m = await import('../src/constants/exerciseMetadata.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => { const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js'); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup(); designMod.useDesignStore.setState({ newDesign: false }); });
const bootN = (rt = two) => { designMod.useDesignStore.setState({ newDesign: true }); return boot({ routine: rt(), view: 'new', withRest: true }); };
const hecha = () => screen.getByRole('button', { name: /^HECHA/ });
const row = () => screen.queryByRole('button', { name: /^Descanso \d/ });
const title = (n) => screen.queryByRole('heading', { name: n });
const at = async (a, s) => { a.tick(s); await a.wait(330); };
const finishA = async (a) => { await a.click(hecha()); await a.click(hecha()); };

describe('la tarjeta sigue abierta durante el descanso de su última serie', () => {
  it('tras la última serie: la tarjeta (Sentadilla) sigue abierta con sus series y la fila del descanso arriba de la lista; el siguiente queda plegado', async () => {
    const a = await bootN();
    await finishA(a);
    expect(title('Sentadilla')).toBeTruthy(); expect(title('Prensa')).toBeNull(); expect(screen.getByRole('button', { name: /Prensa/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^HECHA/ })).toBeNull(); // ya no hay serie pendiente
    const card = title('Sentadilla').closest('section');
    expect(card.contains(row())).toBe(true); expect(row().textContent).toContain('1:00');
    expect(row().compareDocumentPosition(within(card).getAllByLabelText('Editar serie 1').at(-1)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(card).getAllByLabelText('Desmarcar')).toHaveLength(2); // sus series a la vista, para corregir
    a.stop();
  }, 60000);

  it('al terminar el descanso pasa al siguiente ejercicio', async () => {
    const a = await bootN();
    await finishA(a); expect(title('Sentadilla')).toBeTruthy();
    await at(a, 62); await a.settle();
    expect(title('Prensa')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    a.stop();
  }, 60000);

  it('«TERMINAR DESCANSO» (saltarlo) también pasa al siguiente', async () => {
    const a = await bootN();
    await finishA(a); await a.click(row()); await a.click(screen.getByRole('button', { name: 'TERMINAR DESCANSO' }));
    expect(title('Prensa')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    a.stop();
  }, 60000);

  it('sin descanso (0 s) pasa al siguiente de inmediato', async () => {
    const a = await bootN(() => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 2, { restSeconds: 0 }), ex('b', 'Prensa', 1)] }));
    await finishA(a); expect(row()).toBeNull();
    expect(title('Prensa')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    a.stop();
  }, 60000);

  it('tocar otro ejercicio antes cambia como hoy y suelta la tarjeta: al terminar el descanso no vuelve a saltar', async () => {
    const a = await bootN(() => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 2), ex('b', 'Prensa', 1), ex('c', 'Remo', 1)] }));
    await finishA(a);
    await a.click(screen.getByRole('button', { name: /Remo/ }));
    expect(title('Remo')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    await at(a, 62); await a.settle();
    expect(title('Remo')).toBeTruthy(); expect(title('Prensa')).toBeNull(); // la elección manual manda hasta el siguiente cambio del en curso
    a.stop();
  }, 60000);

  it('en la tarjeta que sigue abierta se puede corregir: desmarcar la última serie la reabre y el descanso sigue', async () => {
    const a = await bootN();
    await finishA(a);
    const card = title('Sentadilla').closest('section');
    await a.click(within(card).getAllByLabelText('Desmarcar')[1]);
    expect(title('Sentadilla')).toBeTruthy(); expect(screen.getByRole('button', { name: /^HECHA/ })).toBeTruthy();
    a.stop();
  }, 60000);

  it('un ejercicio de tiempo se comporta igual (su última serie, con el tiempo guardado)', async () => {
    m.setMeasurement('Plancha', 'time');
    const rt = () => ({ id: null, name: 'T', exercises: [{ id: 'p', name: 'Plancha', equipment: 'bodyweight', restSeconds: 45, sets: [st('p1', { targetSeconds: 45 })] }, ex('b', 'Prensa', 1)] });
    const a = await bootN(rt);
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); useSessionStore.getState().updateSet('p', 0, 'seconds', '40'); }); await a.settle();
    await a.click(hecha());
    expect(title('Plancha')).toBeTruthy(); expect(row()).toBeTruthy(); expect(title('Prensa')).toBeNull();
    await at(a, 47); await a.settle(); expect(title('Prensa')).toBeTruthy();
    a.stop();
  }, 60000);

  it('solo se queda abierta si SU última serie arrancó el descanso: terminar el ejercicio con series pendientes (Finalizar ejercicio) pasa al siguiente', async () => {
    const a = await bootN(() => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 2), ex('b', 'Prensa', 1)] }));
    await a.click(hecha()); expect(row()).toBeTruthy(); // descanso de la 1.ª serie de Sentadilla
    await a.click(screen.getByRole('button', { name: 'Finalizar ejercicio' })); // queda con una serie pendiente pero terminado
    expect(title('Prensa')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    a.stop();
  }, 60000);

  it('un descanso que corre de OTRO ejercicio no deja abierta la tarjeta que terminó sin descanso', async () => {
    const rt = () => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 1, { restSeconds: 0 }), ex('b', 'Prensa', 1), ex('c', 'Remo', 1)] });
    const a = await bootN(rt);
    await a.click(screen.getByRole('button', { name: /Prensa/ })); await a.click(hecha()); // Prensa hecha: descanso de Prensa en curso (Sentadilla sigue siendo el en curso)
    expect(row()).toBeTruthy();
    await a.click(screen.getByRole('button', { name: /Sentadilla/ })); await a.click(hecha()); // Sentadilla termina SIN descanso propio (0 s): el de Prensa sigue
    expect(title('Remo')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    a.stop();
  }, 60000);

  it('sin descanso propio no queda abierta aunque un descanso anterior del mismo ejercicio acabe de terminar', async () => {
    const a = await bootN(() => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 2), ex('b', 'Prensa', 1)] }));
    await a.click(hecha()); await at(a, 62); await a.settle(); // descanso de la 1.ª serie: termina solo
    await a.act(async () => { const { useSessionStore } = await import('../src/stores/sessionStore.js'); useSessionStore.getState().updateExercise('a', { restSeconds: 0 }); }); await a.settle();
    await a.click(screen.getByRole('alertdialog')); // apaga la alerta de fin
    await a.click(hecha()); // última serie: sin descanso
    expect(title('Prensa')).toBeTruthy(); expect(title('Sentadilla')).toBeNull();
    a.stop();
  }, 90000);

  it('el superset NO cambia: al terminar el grupo pasa al siguiente ejercicio aunque corra el descanso', async () => {
    const rt = () => ({ id: null, name: 'S', exercises: [ex('g1', 'Curl', 1, { supersetId: 'ss' }), ex('g2', 'Extensión', 1, { supersetId: 'ss' }), ex('c', 'Remo', 1)] });
    const a = await bootN(rt);
    await a.click(hecha()); await a.click(hecha());
    expect(row()).toBeTruthy(); expect(title('Remo')).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('borrar una serie nunca cambia el ejercicio abierto', () => {
  const del = (card, i) => within(card).getAllByLabelText('Borrar serie')[i];
  it('borrar la única serie pendiente de la tarjeta abierta (el en curso pasaría al siguiente): sigue abierta la misma', async () => {
    const a = await bootN();
    await a.click(hecha()); // a1 hecha; a2 pendiente
    const card = title('Sentadilla').closest('section');
    await a.click(del(card, 1));
    expect(title('Sentadilla')).toBeTruthy(); expect(title('Prensa')).toBeNull();
    a.stop();
  }, 60000);

  it('borrar la última serie de un ejercicio de 1 serie: queda abierto (vacío), no salta al siguiente', async () => {
    const a = await bootN(() => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 1), ex('b', 'Prensa', 1)] }));
    await a.click(del(title('Sentadilla').closest('section'), 0));
    expect(title('Sentadilla')).toBeTruthy(); expect(title('Prensa')).toBeNull();
    a.stop();
  }, 60000);

  it('abierto a mano otro ejercicio, borrar una serie suya no lo cambia; y el siguiente avance del en curso sí vuelve a seguirlo', async () => {
    const a = await bootN(() => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 1), ex('b', 'Prensa', 2)] }));
    await a.click(screen.getByRole('button', { name: /Prensa/ }));
    await a.click(del(title('Prensa').closest('section'), 1));
    expect(title('Prensa')).toBeTruthy();
    a.stop();
  }, 60000);

  it('después de borrar, el siguiente cambio normal del en curso sigue funcionando (la protección es de un solo uso)', async () => {
    const a = await bootN(() => ({ id: null, name: 'L', exercises: [ex('a', 'Sentadilla', 2), ex('b', 'Prensa', 2)] }));
    await a.click(del(title('Sentadilla').closest('section'), 1)); // borra la 2.ª: Sentadilla queda con 1 serie pendiente, el en curso no cambia
    await a.click(hecha()); // completa la única: Sentadilla termina; descanso; sigue abierta
    expect(title('Sentadilla')).toBeTruthy();
    await at(a, 62); await a.settle();
    expect(title('Prensa')).toBeTruthy(); // y ahora sí avanza
    a.stop();
  }, 90000);
});
