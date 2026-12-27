// @vitest-environment jsdom
// Zona 8, corte A3: la portada «Ahora» (docs/design/zona8-ahora/PLAN.md, secciones 2 y 5). Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import { recordsDe, repsDelMaximo, resumenDeMarcas } from '../src/utils/marcas.js';
import { discosHasta, resumenListo, calcularResumen, textoMarca, textoAntes, fechaLarga } from '../src/utils/portada.js';
import { setTracked1RM } from '../src/constants/exerciseMetadata.js';

vi.mock('../src/services/googleDriveService', async (io) => ({ ...(await io()), isSignedIn: async () => false, performDriveBackup: async () => {} }));
vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

let App; let db; let setSetting; let sessions; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx'));
  ({ db } = await import('../src/db/database.js'));
  ({ setSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});

const DIA = 86400000;
const HOY = Date.now();
const s = (weight, reps, rpe = 8) => ({ id: `s${Math.random()}`, type: 'normal', weight, reps, rpe, completed: true });
const ex = (name, ...sets) => ({ id: name, name, equipment: 'barbell', sets });
const sesion = (dias, ...exercises) => ({ historyId: `h${dias}`, name: `Sesión ${dias}`, completedAt: new Date(HOY - dias * DIA).toISOString(), durationSec: 3600, blockIds: [], exercises });
const HISTORIA = [
  sesion(120, ex('Sentadilla', s(110, 5), s(120, 1)), ex('Press Banca', s(70, 5)), ex('Peso Muerto', s(150, 2))),
  sesion(60, ex('Sentadilla', s(125, 3), s(130, 1)), ex('Press Banca', s(75, 8), s(80, 6))),
  sesion(2, ex('Sentadilla', s(130, 4), s(140, 1)), ex('Press Banca', s(82.5, 5), s(95, 1)), ex('Peso Muerto', s(175, 1))),
];

let cw;
beforeEach(async () => {
  URL.createObjectURL ??= () => 'blob:x';
  cw = instalarCloseWatcher();
  localStorage.clear();
  sessions.cancelPendingSessionPersist();
  sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null, closeMemory: {} });
  await Promise.all(db.tables.map((t) => t.clear()));
});
afterEach(() => { cleanup(); cw.quitar(); design.setState({ newDesign: false }); });

const click = (el) => fireEvent.click(el);
const boton = (name) => screen.getByRole('button', { name });
const nav = () => screen.getByRole('navigation', { name: 'Secciones' });
const tab = (name) => within(nav()).getByRole('button', { name });
const dialogo = (name) => screen.queryByRole('dialog', { name });
const total = () => screen.getByTestId('total').textContent;
const barras = () => screen.getAllByTestId('levantamiento');
const discos = (el) => [...el.querySelectorAll('[data-plate]')].map((d) => Number(d.dataset.plate));

const montar = async ({ history = HISTORIA, blocks = [], nuevo = true } = {}) => {
  await setSetting('newDesign', nuevo);
  if (history.length) await db.history.bulkAdd(structuredClone(history));
  if (blocks.length) await db.blocks.bulkAdd(structuredClone(blocks));
  render(h(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (nuevo && history.length) await screen.findByTestId('total');
  else if (nuevo) await screen.findByText('Aquí verás tus marcas');
};

describe('lógica', () => {
  const lift = (history, name) => resumenDeMarcas(history).total.levantamientos.find((l) => l.name === name);

  // 180 × 3, 120 × 9 y 90 × 5, recientes: cada fila es de reps exactas.
  const EXACTAS = [sesion(20, ex('Sentadilla', s(180, 3))), sesion(10, ex('Sentadilla', s(120, 9))), sesion(2, ex('Sentadilla', s(90, 5)))];

  it('reps exactas: 180 en 3, 90 en 5, 120 en 9 y nada en las demás', () => {
    const sq = lift(EXACTAS, 'Sentadilla');
    const real = (reps) => recordsDe(sq, reps).at(-1)?.peso ?? null;
    expect([1, 2, 3, 4, 5, 9].map(real)).toEqual([null, null, 180, null, 90, 120]);
    expect(sq.peso).toBe(180); expect(repsDelMaximo(sq)).toBe(3);
  });

  it('récords a N reps exactas, desde el primero; repetir el peso no es récord; sin implemento cuenta como barra', () => {
    const h1 = [sesion(9, ex('Sentadilla', s(100, 3), s(100, 5))), sesion(5, ex('Sentadilla', s(100, 5), s(130, 8))), sesion(1, { name: 'Sentadilla', sets: [s(105, 5), { ...s(200, 5), type: 'warmup' }, { ...s(210, 5), completed: false }] })];
    expect(recordsDe(lift(h1, 'Sentadilla'), 5).map((r) => [r.peso, r.hechas, r.ultima])).toEqual([[100, 5, false], [105, 5, true]]);
    expect(recordsDe(lift(h1, 'Peso Muerto'), 1)).toEqual([]);
  });

  it('abre en las reps del máximo: con varias, la de más reps; con más de 12 o sin datos, en 1', () => {
    const con = (...series) => repsDelMaximo(lift([sesion(9, ex('Sentadilla', s(100, 1))), sesion(2, ex('Sentadilla', ...series))], 'Sentadilla'));
    expect(con(s(150, 2), s(150, 4))).toBe(4);
    expect(con(s(150, 4), s(150, 15))).toBe(1);
    expect(repsDelMaximo(lift([], 'Sentadilla'))).toBe(1);
  });

  it('máximo de hace más de 12 semanas: sigue en sus reps, aunque haya series recientes', () => {
    const viejo = lift([sesion(200, ex('Sentadilla', s(180, 3)))], 'Sentadilla');
    expect(recordsDe(viejo, 3).at(-1).peso).toBe(180); expect(repsDelMaximo(viejo)).toBe(3);
    const conReciente = lift([sesion(200, ex('Sentadilla', s(180, 3))), sesion(2, ex('Sentadilla', s(100, 5)))], 'Sentadilla');
    expect(recordsDe(conReciente, 3).at(-1).peso).toBe(180);
  });

  it('RPE del récord: el de su serie; con dos iguales el menor, y uno anotado gana a uno sin anotar', () => {
    const rpe = (...series) => recordsDe(lift([sesion(9, ex('Sentadilla', s(100, 3, 6))), sesion(2, ex('Sentadilla', ...series))], 'Sentadilla'), 3).at(-1).rpe;
    expect(rpe(s(130, 3, 9), s(120, 3, 7), s(130, 2, 5))).toBe(9); // ni otro peso ni otras reps
    expect(rpe(s(130, 3, 9), s(130, 3, '8.5'))).toBe(8.5);
    expect(rpe(s(130, 3, 0), s(130, 3, 9))).toBe(9); expect(rpe(s(130, 3, 9), s(130, 3, ''))).toBe(9);
    for (const sin of [0, '0', '', null]) expect(rpe(s(130, 3, sin))).toBeNull();
    expect(rpe({ ...s(130, 3, 5), type: 'warmup' }, { ...s(130, 3, 6), completed: false }, s(130, 3, 9))).toBe(9);
    // Repetir el récord en otra sesión con menos RPE no lo cambia.
    const h1 = [sesion(9, ex('Sentadilla', s(130, 3, 9))), sesion(2, ex('Sentadilla', s(130, 3, 7)))];
    expect(recordsDe(lift(h1, 'Sentadilla'), 3).map((r) => [r.peso, r.rpe, r.ultima])).toEqual([[130, 9, false]]);
  });

  it('discos: exactos, sin pasarse si no se arma, nada bajo la barra, y hasta donde alcance el inventario', () => {
    const stock = { 25: 8, 20: 2, 15: 2, 10: 2, 5: 2, 2.5: 2, 1.25: 2 };
    const suma = (p) => 20 + 2 * discosHasta(p, 20, stock).reduce((a, b) => a + b, 0);
    expect(discosHasta(140, 20, stock)).toEqual([25, 25, 10]);
    expect(discosHasta(20, 20, stock)).toEqual([]);
    expect(discosHasta(15, 20, stock)).toEqual([]);
    for (const peso of [21, 63, 101, 143.7, 299]) { expect(suma(peso)).toBeLessThanOrEqual(peso); expect(peso - suma(peso)).toBeLessThan(2.5); }
    expect(discosHasta(350, 20, stock).length).toBeGreaterThan(6);
    expect(suma(1000)).toBeLessThanOrEqual(1000);
    expect(discosHasta(undefined, 20, stock)).toEqual([]);
    expect(discosHasta(140, 20, undefined)).toEqual([]); // sin inventario, la barra vacía
  });

  it('textos de una marca y fecha', () => {
    expect(textoMarca({ tipo: 'peso', peso: 82.5, reps: 5, equipment: 'barbell' })).toBe('82,5 × 5');
    expect(textoAntes({ tipo: 'peso', antes: { peso: 80, reps: 6 }, equipment: 'barbell' })).toBe('antes 80 × 6');
    expect(textoMarca({ tipo: 'cuerpo', peso: 0, reps: 12, equipment: 'bodyweight' })).toBe('PC × 12');
    expect(textoMarca({ tipo: 'tiempo', segundos: 90 })).toBe('1:30');
    expect(textoAntes({ tipo: 'tiempo', antes: { segundos: 65 } })).toBe('antes 1:05');
    expect(fechaLarga(Date.parse('2026-12-21T12:00:00'), Date.parse('2026-12-27T12:00:00'))).toBe('Lunes 21 dic');
  });

  it('no se recalcula si el historial y las estrellas no cambiaron', () => {
    const h1 = structuredClone(HISTORIA);
    expect(resumenListo(h1)).toBeNull();
    const r = calcularResumen(h1);
    expect(calcularResumen(h1)).toBe(r); expect(resumenListo(h1)).toBe(r);
    expect(resumenListo([...h1])).toBeNull();
    setTracked1RM('Press Banca', true);
    expect(resumenListo(h1)).toBeNull();
  });
});

describe('portada', () => {
  it('la primera pestaña es «Ahora»; total, tres barras y la última marca; nada de entrenar', async () => {
    await montar();
    expect(tab('Ahora').getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('button', { name: 'Rutinas' })).toBeNull();
    expect(total()).toContain('410'); expect(total()).toContain('kg de total'); expect(total()).toMatch(/Estimado actual \d/);
    expect(barras().map((b) => b.getAttribute('aria-label'))).toEqual(['Sentadilla: 140 kg', 'Press Banca: 95 kg', 'Peso Muerto: 175 kg']);
    expect(discos(barras()[0])).toEqual([10, 25, 25, 25, 25, 10]); // los dos lados, los pesados hacia el centro
    const marca = screen.getByTestId('ultima-marca');
    expect(marca.textContent).toContain('NUEVA MARCA'); expect(marca.textContent).toContain('antes');
    for (const t of [/^COPIAR/, /^PEGAR/, /^ENTRENAMIENTO/, /^Plantillas/]) expect(screen.queryByRole('button', { name: t })).toBeNull();
  });

  it('sin historial: la línea, sin total ni barras; el encabezado y los bloques siguen', async () => {
    await montar({ history: [], blocks: [{ id: 'b1', name: 'Bloque 6A — Base', status: 'active', appliesTo: ['main_lift'], startedAt: '2026-11-01T00:00:00Z' }] });
    expect(screen.queryByTestId('total')).toBeNull(); expect(screen.queryByTestId('levantamiento')).toBeNull();
    expect(boton('Configuración')).toBeTruthy(); expect(screen.getByTestId('bloque').textContent).toBe('6A · BaseSesión 0');
  });

  it('un solo levantamiento: total «—», sin estimado y las otras barras vacías; 20 y 350 kg', async () => {
    await montar({ history: [sesion(9, ex('Sentadilla', s(20, 5))), sesion(2, ex('Sentadilla', s(350, 1)))] });
    expect(total()).toBe('—kg de total');
    expect(barras().map((b) => b.getAttribute('aria-label'))).toEqual(['Sentadilla: 350 kg', 'Press Banca: sin dato', 'Peso Muerto: sin dato']);
    expect(discos(barras()[0]).length).toBeGreaterThan(8); expect(discos(barras()[1])).toEqual([]);
  });

  it('dos bloques con nombres largos: una línea cada uno, recortada, con su objetivo', async () => {
    const largo = 'Accesorios de espalda y hombros para las semanas de descarga del invierno';
    await montar({ blocks: [
      { id: 'b1', name: `Bloque 6A — ${largo}`, status: 'active', appliesTo: ['main_lift'], startedAt: '2026-11-01T00:00:00Z', sessionsTarget: 24 },
      { id: 'b2', name: largo, status: 'active', appliesTo: ['accessory'], startedAt: '2026-11-01T00:00:00Z' }] });
    const [uno, dos] = screen.getAllByTestId('bloque');
    expect(uno.textContent).toContain('0/24'); expect(dos.textContent).toContain('Sesión 0');
    expect(within(uno).getByText(`6A · ${largo}`).className).toContain('truncate');
  });

  it('sin marcas: ni tarjeta ni «Ver marcas»', async () => {
    await montar({ history: [sesion(2, ex('Sentadilla', s(100, 5)))] });
    expect(screen.queryByTestId('ultima-marca')).toBeNull(); expect(screen.queryByRole('button', { name: 'Ver marcas' })).toBeNull();
  });

  it('con una sola marca: la tarjeta, sin «Ver marcas»', async () => {
    await montar({ history: [sesion(9, ex('Sentadilla', s(100, 5))), sesion(2, ex('Sentadilla', s(105, 5)))] });
    expect(screen.getByTestId('ultima-marca').textContent).toContain('105 × 5');
    expect(screen.queryByRole('button', { name: 'Ver marcas' })).toBeNull();
  });

  it('una marca que no es de la última sesión: ÚLTIMA MARCA, en gris', async () => {
    await montar({ history: [...HISTORIA, sesion(1, ex('Sentadilla', s(60, 5)))] });
    expect(screen.getByTestId('ultima-marca').textContent).toContain('ÚLTIMA MARCA');
    expect(screen.getByTestId('ultima-marca').innerHTML).not.toContain('text-volt');
  });

  const EXACTA = [sesion(20, ex('Sentadilla', s(180, 3))), sesion(10, ex('Sentadilla', s(120, 9))), sesion(2, ex('Sentadilla', s(90, 5)))];
  const abrir = (i) => { click(barras()[i]); return () => within(dialogo(['Sentadilla', 'Press Banca', 'Peso Muerto'][i])); };
  const elegido = (hoja) => hoja().getAllByRole('button', { pressed: true }).map((b) => b.textContent);
  const reps = (hoja, n) => click(hoja().getByRole('button', { name: new RegExp(`^${n} reps?(, sin series)?$`) }));
  const peso = (hoja) => hoja().getByTestId('peso-barra').textContent;
  const conColor = () => [...document.querySelectorAll('[role="dialog"] [data-plate]')].filter((d) => d.className.includes('bg-int-') || d.className.includes('bg-ic-')).length;

  it('la hoja abre en las reps del máximo; reps exactas reales; «atrás» la cierra y vuelve a abrir igual', async () => {
    await montar({ history: EXACTA });
    const hoja = abrir(0);
    expect(elegido(hoja)).toEqual(['3reps']); expect(peso(hoja)).toBe('180');
    expect(hoja().getByTestId('serie-record').textContent).toContain('180 × 3');
    expect(conColor()).toBeGreaterThan(0);
    reps(hoja, 5); expect(peso(hoja)).toBe('90');
    expect(hoja().getByTestId('escalera-tiempo').querySelectorAll('circle')).toHaveLength(1);
    reps(hoja, 9); expect(peso(hoja)).toBe('120'); expect(hoja().getByRole('list', { name: 'Récords' }).children).toHaveLength(1);
    await cw.atras(); expect(dialogo('Sentadilla')).toBeNull();
    expect(elegido(abrir(0))).toEqual(['3reps']);
  });

  it('sin series de N, aunque haya estimado: barra vacía, «—» y el aviso, sin escalera ni fila y con el mismo alto', async () => {
    await montar({ history: EXACTA });
    const hoja = abrir(0);
    const alto = () => hoja().getByTestId('detalle-reps').className;
    const antes = alto();
    expect(antes).toContain('h-[calc('); // alto fijo, no el de su contenido
    for (const n of [1, 2, 4, 12]) {
      reps(hoja, n);
      expect(peso(hoja)).toBe('—');
      expect(hoja().getByRole('status').textContent).toBe(`Sin series de ${n} ${n === 1 ? 'rep' : 'reps'}`);
      expect(hoja().getByTestId('detalle-reps').textContent).toBe(`Sin series de ${n} ${n === 1 ? 'rep' : 'reps'}`);
      expect(document.querySelector('[role="dialog"]').textContent).not.toMatch(/estimado|≈/i);
      expect(document.querySelector('[role="dialog"] [data-plate]')).toBeNull();
      expect(hoja().queryByTestId('serie-record')).toBeNull(); expect(hoja().queryByTestId('escalera-tiempo')).toBeNull();
    }
    expect(alto()).toBe(antes);
  });

  const conRpe = (rpe) => [sesion(9, ex('Sentadilla', s(120, 3, 7))), sesion(2, ex('Sentadilla', s(130, 3, rpe)))];
  it('RPE al lado del récord en la tarjeta, la hoja y «Ver marcas», en gris, 14 px y con coma; en «antes» no', async () => {
    await montar({ history: [sesion(20, ex('Sentadilla', s(110, 3, 7))), ...conRpe(8.5)] });
    const revisar = (el) => {
      const rpe = within(el).getByTestId('rpe');
      expect(rpe.textContent).toBe(' RPE 8,5'); expect(rpe.parentElement.textContent).toBe('130 × 3 RPE 8,5');
      expect(rpe.className).toContain('text-ic-muted'); expect(rpe.className).toContain('text-[14px]');
      expect(rpe.closest('[aria-hidden="true"], [aria-label]:not([role="dialog"])')).toBeNull(); // lo leen los lectores de pantalla
    };
    const tarjeta = screen.getByTestId('ultima-marca');
    revisar(tarjeta); expect(tarjeta.textContent).toMatch(/antes 120 × 3$/);
    click(boton('Ver marcas'));
    const filas = within(dialogo('Marcas')).getAllByTestId('marca');
    revisar(filas[0]); expect(filas[0].textContent).toContain('antes 120 × 3130 × 3 RPE 8,5');
    expect(filas[1].textContent).toMatch(/antes 110 × 3120 × 3 RPE 7$/);
    await cw.atras();
    revisar(abrir(0)().getByTestId('serie-record'));
  });

  it('sin RPE anotado: ni texto, ni guion, ni espacio', async () => {
    await montar({ history: [sesion(20, ex('Sentadilla', s(110, 3, 0))), ...conRpe(0)] });
    const limpio = (el) => { expect(within(el).queryByTestId('rpe')).toBeNull(); expect(within(el).getByText('130 × 3').textContent).toBe('130 × 3'); };
    limpio(screen.getByTestId('ultima-marca'));
    click(boton('Ver marcas')); limpio(within(dialogo('Marcas')).getAllByTestId('marca')[0]); await cw.atras();
    limpio(abrir(0)().getByTestId('serie-record'));
  });

  it('en la tarjeta el récord no se recorta: cede la escalera', async () => {
    await montar({ history: conRpe(8.5) });
    const texto = screen.getByTestId('rpe').parentElement;
    expect(texto.className).toContain('whitespace-nowrap'); expect(texto.className).not.toContain('truncate');
    expect(texto.parentElement.className).toContain('shrink-0');
    const clases = screen.getByTestId('escalera-corta').getAttribute('class').split(' ');
    expect(clases).toContain('min-w-0'); expect(clases).toContain('shrink'); expect(clases).not.toContain('shrink-0');
  });

  it('doce botones; los que no tienen series solo con borde y lo dicen', async () => {
    await montar({ history: EXACTA });
    const hoja = abrir(0);
    const botones = within(hoja().getByRole('group', { name: 'Repeticiones' })).getAllByRole('button');
    expect(botones).toHaveLength(12);
    for (const b of botones) expect(b.className).toContain('h-11 w-11 shrink-0');
    expect(botones.filter((b) => !b.getAttribute('aria-label').endsWith('sin series')).map((b) => b.getAttribute('aria-label'))).toEqual(['3 reps', '5 reps', '9 reps']);
    expect(botones[4].className).toContain('bg-ic-bg text-ic-text'); expect(botones[3].className).toContain('border-ic-line text-ic-faint');
  });

  it('sin series ni estimado: barra vacía, «—» y el aviso', async () => {
    await montar({ history: [sesion(200, ex('Sentadilla', s(180, 3)))] });
    const hoja = abrir(0);
    reps(hoja, 1);
    expect(peso(hoja)).toBe('—'); expect(hoja().getByRole('status').textContent).toBe('Sin series de 1 rep');
    expect(document.querySelector('[role="dialog"] [data-plate]')).toBeNull();
    reps(hoja, 3); expect(peso(hoja)).toBe('180');
  });

  it('el elegido queda a la vista en la fila que se desliza', async () => {
    const medidas = { offsetLeft: function () { const i = [...(this.parentElement?.children ?? [])].indexOf(this); return this.getAttribute('aria-pressed') == null ? 0 : i * 50; }, offsetWidth: () => 44, clientWidth: () => 280 };
    const previas = Object.fromEntries(Object.keys(medidas).map((k) => [k, Object.getOwnPropertyDescriptor(HTMLElement.prototype, k)]));
    for (const [k, v] of Object.entries(medidas)) Object.defineProperty(HTMLElement.prototype, k, { configurable: true, get() { return v.call(this); } });
    try {
      await montar({ history: [sesion(2, ex('Sentadilla', s(100, 11)))] });
      const hoja = abrir(0);
      const fila = hoja().getByRole('group', { name: 'Repeticiones' });
      expect(fila.scrollLeft).toBeGreaterThanOrEqual(10 * 50 + 44 - 280);
      reps(hoja, 1); expect(fila.scrollLeft).toBeLessThanOrEqual(0);
    } finally {
      for (const [k, d] of Object.entries(previas)) if (d) Object.defineProperty(HTMLElement.prototype, k, d); else delete HTMLElement.prototype[k];
    }
  });

  it('desde la hoja: la serie abre su sesión y «Ver progreso» abre Progreso encima; «atrás» deshace en orden', async () => {
    await montar();
    click(barras()[0]);
    click(within(dialogo('Sentadilla')).getByTestId('serie-record'));
    expect(screen.getByTestId('detalle')).toBeTruthy();
    await cw.atras(); expect(screen.queryByTestId('detalle')).toBeNull(); expect(dialogo('Sentadilla')).toBeTruthy();
    click(within(dialogo('Sentadilla')).getByRole('button', { name: 'Ver progreso' }));
    const progreso = screen.getByTestId('progreso-sobre');
    expect(within(progreso).getByRole('heading', { name: 'Sentadilla' })).toBeTruthy();
    await cw.atras(); expect(screen.queryByTestId('progreso-sobre')).toBeNull(); expect(dialogo('Sentadilla')).toBeTruthy();
    await cw.atras(); expect(dialogo('Sentadilla')).toBeNull();
  });

  it('la tarjeta abre su sesión; «Ver marcas» lista de la más nueva a la más antigua y abre la tocada', async () => {
    await montar();
    click(screen.getByTestId('ultima-marca'));
    expect(screen.getByTestId('detalle')).toBeTruthy(); await cw.atras();
    click(boton('Ver marcas'));
    const filas = within(dialogo('Marcas')).getAllByTestId('marca');
    expect(filas.length).toBeGreaterThan(1);
    const marcas = resumenDeMarcas(HISTORIA).marcas;
    expect(filas.map((f) => f.textContent.includes(marcas[0].label))[0]).toBe(true);
    click(filas.at(-1));
    expect(screen.getByRole('dialog', { name: 'Sesión 60' })).toBeTruthy();
    await cw.atras(); expect(dialogo('Marcas')).toBeTruthy();
    await cw.atras(); expect(dialogo('Marcas')).toBeNull();
  });

  it('editar desde una sesión abierta en la hoja: el editor no queda tapado', async () => {
    await montar();
    click(barras()[0]); click(within(dialogo('Sentadilla')).getByTestId('serie-record'));
    click(boton(/Editar/));
    await screen.findByTestId('editor');
    expect(dialogo('Sentadilla')).toBeNull();
  });

  it('plantilla creada desde el Historial: con sesión en curso se queda ahí y solo avisa', async () => {
    await montar();
    act(() => { sessions.useSessionStore.getState().startSession(null); });
    click(tab('Historial'));
    click(await screen.findByText('Sesión 2'));
    click(boton('Opciones de la sesión')); click(boton('Guardar como plantilla'));
    await screen.findByText(/Plantilla creada/);
    expect(tab('Historial').getAttribute('aria-current')).toBe('page');
    expect(dialogo('Iniciar')).toBeNull();
    act(() => { sessions.useSessionStore.getState().discardSession(); });
    expect(dialogo('Iniciar')).toBeNull(); // no quedó pendiente
  });

  it('sin sesión, como antes: a la primera pestaña con el menú y Plantillas desplegado', async () => {
    await montar();
    click(tab('Historial'));
    click(await screen.findByText('Sesión 2'));
    click(boton('Opciones de la sesión')); click(boton('Guardar como plantilla'));
    await screen.findByText(/Plantilla creada/);
    expect(tab('Ahora').getAttribute('aria-current')).toBe('page');
    await waitFor(() => expect(within(dialogo('Iniciar')).getByRole('button', { name: 'Iniciar Sesión 2 (Plantilla)' })).toBeTruthy());
  });

  it('franjas: color del tema y fondo en ic-bg; al apagar el diseño nuevo vuelven', async () => {
    const meta = document.createElement('meta'); meta.name = 'theme-color'; meta.content = '#020617'; document.head.appendChild(meta);
    document.body.style.backgroundColor = 'rgb(2, 6, 23)';
    await montar();
    expect(meta.content).toBe('#101215'); expect(document.body.style.backgroundColor).toBe('rgb(16, 18, 21)');
    act(() => { design.setState({ newDesign: false }); });
    expect(meta.content).toBe('#020617'); expect(document.body.style.backgroundColor).toBe('rgb(2, 6, 23)'); expect(document.documentElement.style.backgroundColor).toBe('');
    meta.remove(); document.body.style.backgroundColor = '';
  });
});

describe('reparto del alto', () => {
  it('las barras y la tarjeta se reparten según los bloques; la hoja queda fuera y no cambia', async () => {
    await montar();
    const caja = document.querySelector('.portada-reparto');
    expect(caja.style.getPropertyValue('--bloques')).toBe(String(screen.queryAllByTestId('bloque').length));
    expect(caja.contains(screen.getByTestId('ultima-marca'))).toBe(true);
    click(screen.getAllByTestId('levantamiento')[0]);
    expect(caja.contains(await screen.findByRole('dialog'))).toBe(false);
  });
});
