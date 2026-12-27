// @vitest-environment jsdom
// Correcciones de la zona 1 (1er uso real) · punto 4 (M2, M3): la pestaña de la sesión vuelve a su ícono (en negrita mientras hay sesión, sin el tiempo); durante el descanso
// aparece un botón redondo grande al centro de la barra, algo elevado, con el tiempo en volt; tocarlo abre la hoja. En los últimos 10 s pasa a rojo con un ícono de terminar
// (cuadrado): un toque termina el descanso. Sin descanso no aparece. La fila «Descanso» de la tarjeta también va en rojo en los últimos 10 s.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, beforeEach, afterAll, vi } from 'vitest';
import { screen, within, cleanup } from '@testing-library/react';
import { requestGoToCurrent } from '../src/utils/goToCurrent.js';
import { boot, T0 } from './helpers/activeSessionHarness.js';

vi.mock('../src/features/restBackground', async (orig) => ({ ...(await orig()), startBackground: async () => {}, stopBackground: () => {}, bgPreAlert: async () => false, bgComplete: () => {}, bgHandlesAlarm: () => false, bgAlarming: () => false }));
vi.mock('../src/services/audioService.js', async (orig) => ({ ...(await orig()), playTacticalAlarm: () => {}, playPreAlert: () => {}, stopAlarm: () => {} }));

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...extra });
const routine = () => ({ id: null, name: 'LEGS', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 30, sets: [st('a1', { weight: '100', reps: '5' }), st('a2', { weight: '100', reps: '5' })] }] });
let designMod;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); designMod = await import('../src/stores/designStore.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => { const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js'); cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup(); designMod.useDesignStore.setState({ newDesign: false }); });
const bootN = (props = {}) => { designMod.useDesignStore.setState({ newDesign: true }); return boot({ routine: routine(), view: 'new', withRest: true, props }); };
const hecha = () => screen.getByRole('button', { name: /^HECHA/ });
const center = () => screen.queryByTestId('rest-center');
const nav = () => screen.getByTestId('bottom-nav-compact');
const row = () => screen.queryByRole('button', { name: /^Descanso \d/ });
const at = async (a, s) => { a.tick(s); await a.wait(330); };
const KEY = 'ironcmdr_active_timer';

describe('pestaña de la sesión y hueco central', () => {
  it('sin descanso: dos pestañas, el hueco y dos pestañas; dentro de la sesión ninguna va marcada', async () => {
    const a = await bootN();
    expect(center()).toBeNull(); expect(screen.getByTestId('go-current')).toBeTruthy(); // el botón central está siempre; sin descanso es el de la pesa rusa
    const kids = [...nav().firstChild.children];
    expect(kids).toHaveLength(4); expect(kids[1].getAttribute('aria-hidden')).toBe('true'); // [pestaña, hueco, pestaña] + el botón central absoluto (con las 4 de la app: 2 + hueco + 2)
    for (const name of ['Rutinas', 'Historial']) {
      const t = screen.getByRole('button', { name });
      expect(t.getAttribute('aria-current')).toBeNull(); expect(t.querySelector('svg').getAttribute('stroke-width')).toBe('1.8'); expect(t.textContent).toBe('');
    }
    a.stop();
  }, 60000);

  it('con descanso la pestaña de la sesión sigue siendo su ícono (el tiempo ya no va ahí)', async () => {
    const a = await bootN(); await a.click(hecha());
    const sesion = screen.getByRole('button', { name: 'Rutinas' }); expect(sesion.textContent).toBe(''); expect(sesion.querySelector('svg')).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('botón central sin descanso: «Ir a la serie en curso»', () => {
  const go = () => screen.getByRole('button', { name: 'Ir a la serie en curso' });
  const two = () => ({ id: null, name: 'LEGS', exercises: [
    { id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 30, sets: [st('a1', { weight: '100', reps: '5' })] },
    { id: 'e2', name: 'Prensa', equipment: 'machine', restSeconds: 30, sets: [st('b1', { weight: '180', reps: '10' })] },
  ] });
  const bootT = (rt = two, props = {}) => { designMod.useDesignStore.setState({ newDesign: true }); return boot({ routine: rt(), view: 'new', withRest: true, props }); };
  let scrolled;
  beforeEach(() => { scrolled = []; Element.prototype.scrollIntoView = function (o) { scrolled.push({ el: this, o }); }; });
  afterEach(() => { delete Element.prototype.scrollIntoView; });

  it('mismo círculo y mismo lugar que el del descanso (104 px, absoluto, abajo al centro), en ic-surface con borde ic-line y una pesa rusa en ic-muted; sin animaciones decorativas', async () => {
    const a = await bootT();
    const b = go();
    for (const c of ['absolute', 'left-1/2', 'bottom-0', 'w-[104px]', 'h-[104px]', 'rounded-full', 'bg-ic-surface', 'border-ic-line', 'text-ic-muted']) expect(b.className, c).toContain(c);
    expect(b.className).not.toMatch(/animate-|transition|duration/); expect(b.textContent).toBe('');
    const svg = b.querySelector('svg'); expect(svg.getAttribute('aria-hidden')).toBe('true'); expect(svg.querySelectorAll('path').length).toBe(1); expect(svg.querySelectorAll('circle').length).toBe(1); expect(svg.querySelectorAll('rect').length).toBe(1); // manilla, cuerpo redondo y base
    await a.click(hecha()); expect(center().className).toContain('absolute'); expect(center().className).toContain('w-[104px]'); // el del descanso, en el mismo sitio
    a.stop();
  }, 60000);

  it('tocarlo abre el ejercicio EN CURSO (suelta la elección manual) y baja hasta su tarjeta, sin animación', async () => {
    const a = await bootT();
    await a.click(screen.getByRole('button', { name: /Prensa/ })); expect(screen.getByRole('heading', { name: 'Prensa' })).toBeTruthy(); // se abrió a mano otro
    scrolled.length = 0;
    await a.click(go());
    expect(screen.getByRole('heading', { name: 'Sentadilla' })).toBeTruthy(); expect(screen.queryByRole('heading', { name: 'Prensa' })).toBeNull();
    expect(scrolled).toHaveLength(1); expect(scrolled[0].el.hasAttribute('data-open-card')).toBe(true); expect(scrolled[0].el.textContent).toContain('Sentadilla'); expect(scrolled[0].o).toEqual({ block: 'start', behavior: 'auto' });
    a.stop();
  }, 60000);

  it('con el en curso ya abierto igual baja hasta su tarjeta; con un superset en curso baja a la tarjeta del grupo', async () => {
    const a = await bootT(() => ({ id: null, name: 'G', exercises: [
      { id: 'g1', name: 'Curl', equipment: 'dumbbell', restSeconds: 30, supersetId: 's', sets: [st('c1', { weight: '20', reps: '10' })] },
      { id: 'g2', name: 'Extensión', equipment: 'cable', restSeconds: 30, supersetId: 's', sets: [st('d1', { weight: '18', reps: '10' })] },
    ] }));
    await a.click(go());
    expect(scrolled).toHaveLength(1); expect(scrolled[0].el.textContent).toContain('DUETO');
    a.stop();
  }, 60000);

  it('la tarjeta que se quedaba abierta tras la última serie se suelta: va al ejercicio en curso de verdad', async () => {
    const a = await bootT(); // Sentadilla (1 serie): HECHA arranca el descanso y la tarjeta sigue abierta; el botón es el del descanso
    await a.click(hecha()); await a.click(center()); await a.click(screen.getByRole('button', { name: 'TERMINAR DESCANSO' }));
    await a.click(go()); expect(screen.getByRole('heading', { name: 'Prensa' })).toBeTruthy();
    a.stop();
  }, 60000);

  it('fuera de la sesión, el botón entra a ella y deja la marca: la vista, al montarse, la consume y baja', async () => {
    let entradas = 0;
    const a = await bootT(two, { navTab: 'history', onEntrar: () => { entradas += 1; } });
    expect(screen.queryByTestId('go-current')).toBeNull();
    await a.click(screen.getByRole('button', { name: 'Volver a la sesión' })); expect(entradas).toBe(1);
    a.stop(); scrolled.length = 0;
    requestGoToCurrent(); // la marca pendiente (la vista aún no estaba montada)
    const b = await bootT(); await b.settle();
    expect(scrolled).toHaveLength(1); expect(scrolled[0].el.textContent).toContain('Sentadilla');
    b.stop();
  }, 90000);

  it('sin ejercicio en curso (todo hecho) no falla ni baja a ningún lado', async () => {
    const a = await bootT(() => ({ id: null, name: 'U', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', restSeconds: 0, sets: [st('a1', { weight: '100', reps: '5' })] }] }));
    await a.click(hecha()); scrolled.length = 0;
    await a.click(go()); expect(scrolled).toHaveLength(0); expect(screen.getByRole('button', { name: 'FINALIZAR SESIÓN' })).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('botón central del descanso', () => {
  it('aparece al empezar el descanso: redondo, elevado, centrado entre las pestañas, con el tiempo en volt y borde volt', async () => {
    const a = await bootN(); expect(center()).toBeNull();
    await a.click(hecha());
    const b = center(); expect(b).toBeTruthy(); expect(b.getAttribute('aria-label')).toMatch(/^Hoja del descanso 0:\d\d$/);
    expect(b.className).toContain('rounded-full'); expect(b.className).toContain('absolute'); expect(b.className).toContain('w-[104px]'); expect(b.className).toContain('border-volt');
    expect(within(b).getByTestId('nav-rest-time').className).toContain('text-volt'); expect(within(b).getByTestId('nav-rest-time').textContent).toMatch(/^0:\d\d$/);
    expect(within(b).queryByTestId('rest-end-icon')).toBeNull(); expect(b.getAttribute('data-ending')).toBe('false');
    expect(b.parentElement).toBe(nav().firstChild); // dentro de la barra, sobre el hueco
    a.stop();
  }, 60000);

  it('dentro de la sesión abre la hoja del descanso; fuera, el tiempo vuelve a la sesión y no abre nada', async () => {
    const a = await bootN(); await a.click(hecha());
    await a.click(center());
    expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeTruthy();
    a.stop();
    let entradas = 0;
    const b = await bootN({ navTab: 'history', onEntrar: () => { entradas += 1; } }); await b.click(hecha());
    const fuera = screen.getByTestId('volver-sesion');
    expect(within(fuera).getByTestId('nav-rest-time').className).toContain('text-volt'); expect(fuera.className).toContain('border-volt');
    await b.click(fuera);
    expect(entradas).toBe(1); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull();
    b.stop();
  }, 90000);

  it('sin descanso no es el del descanso; al terminar el descanso vuelve la pesa rusa', async () => {
    const a = await bootN(); expect(center()).toBeNull(); await a.click(hecha()); expect(center()).toBeTruthy(); expect(screen.queryByTestId('go-current')).toBeNull();
    await at(a, 40); await a.settle(); expect(center()).toBeNull(); expect(screen.getByTestId('go-current')).toBeTruthy();
    a.stop();
  }, 60000);
});

describe('últimos 10 s: rojo y terminar de un toque', () => {
  it('a más de 10 s: volt y abre la hoja; en los últimos 10 s: rojo con el cuadrado de terminar (y el tiempo en blanco)', async () => {
    const a = await bootN(); await a.click(hecha());
    expect(center().getAttribute('data-ending')).toBe('false');
    await at(a, 22);
    const b = center(); expect(b.getAttribute('data-ending')).toBe('true'); expect(b.className).toContain('bg-int-red'); expect(b.className).not.toContain('border-volt');
    expect(within(b).getByTestId('rest-end-icon')).toBeTruthy(); expect(within(b).getByTestId('nav-rest-time').className).toContain('text-white');
    expect(b.getAttribute('aria-label')).toMatch(/^Terminar descanso 0:\d\d$/);
    a.stop();
  }, 60000);

  it('un toque en rojo TERMINA el descanso (no abre la hoja): fila, botón y clave desaparecen', async () => {
    const a = await bootN(); await a.click(hecha()); await at(a, 22);
    await a.click(center());
    expect(center()).toBeNull(); expect(row()).toBeNull(); expect(localStorage.getItem(KEY)).toBeNull(); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull(); expect(screen.getByTestId('go-current')).toBeTruthy();
    a.stop();
  }, 60000);

  it('con la hoja abierta, terminar desde el botón rojo la cierra también', async () => {
    const a = await bootN(); await a.click(hecha()); await a.click(center()); expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeTruthy();
    await at(a, 22);
    // la hoja cubre la pantalla: el botón de la barra sigue en el DOM y termina el descanso
    await a.click(center()); expect(screen.queryByRole('dialog', { name: 'Descanso' })).toBeNull(); expect(center()).toBeNull();
    a.stop();
  }, 60000);

  it('la fila «Descanso» de la tarjeta también va en rojo en los últimos 10 s (tiempo y barra); antes, en volt', async () => {
    const a = await bootN(); await a.click(hecha());
    expect(row().innerHTML).toContain('text-volt'); expect(row().innerHTML).not.toContain('text-int-red'); expect(row().querySelector('[data-rest-bar]').className).toContain('bg-volt');
    await at(a, 22);
    expect(row().innerHTML).toContain('text-int-red'); expect(row().innerHTML).not.toContain('text-volt'); expect(row().querySelector('[data-rest-bar]').className).toContain('bg-int-red');
    a.stop();
  }, 60000);
});
