// @vitest-environment jsdom
// Zona 5, F2: PEGAR RUTINA → nombres → revisión → INICIAR (solo «Diseño nuevo»), con la app entera. Datos sintéticos.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act, within } from '@testing-library/react';
import { looksLikeRoutine, reviewNotices, blockLine, parserWarning } from '../src/components/coach/coachText.js';
import { parseRoutineMarkdown } from '../src/utils/routineImport/parser.js';
import { routineMd, exBlock } from './fixtures/builders.js';

vi.mock('../src/services/logger', () => ({ logger: { debug() {}, info() {}, warn() {}, error() {} } }));

let App; let db; let setSetting; let sessions; let design;
beforeAll(async () => {
  ({ default: App } = await import('../src/App.jsx')); ({ db } = await import('../src/db/database.js'));
  ({ setSetting } = await import('../src/db/repository.js'));
  sessions = await import('../src/stores/sessionStore.js');
  ({ useDesignStore: design } = await import('../src/stores/designStore.js'));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); design.setState({ newDesign: false }); });

const fila = ['top', '100', '5', '8', '180s'];
const D = 'descanso: 90s';
const press = exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'tag: main_lift', D, 'nota_ejercicio: |\n    Pausa en el pecho'], rows: [['warmup', '60', '5', '-', '90s'], fila] });
const remo = exBlock({ name: 'Remo', bullets: [D], rows: [fila] });
const raro = exBlock({ name: 'Molinete Zzyzx', bullets: ['equipo: dumbbell', 'superset: A', D], rows: [fila] });
const par = exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', 'superset: A', D], rows: [fila] });
const BLOQUE = 'bloque:\n  id: 4A\n  nombre: Bloque 4A — Fuerza\n  tipo: custom\n  aplica_a: [main_lift]\n  semana: 2\n  cierra: 3A';
const md = ({ header = 'nombre: LEGS\nfecha: 2026-11-30\nfoco: Fuerza de base\nduracion_min: 75', exercises = [press] } = {}) => routineMd({ header, exercises });
const conBloque = (exercises, extra = '') => md({ header: `nombre: LEGS\nfecha: 2026-11-30\nsesion_num: 2\n${BLOQUE}${extra}`, exercises });

const b3 = { id: 'b3', coachId: '3A', name: 'Bloque 3A', status: 'active', appliesTo: ['main_lift'], color: '#a855f7' };
const plantilla = (routineId, name, extra = {}) => ({ routineId, id: routineId, name, exercises: [{ id: 'e', name: 'Press Banca', sets: [] }], archived: false, createdAt: '2026-10-01T00:00:00Z', ...extra });

let leer;
const montar = async ({ datos = {}, nuevo = true, texto = md() } = {}) => {
  localStorage.clear(); sessions.cancelPendingSessionPersist(); sessions.useSessionStore.setState({ session: null, hydrated: false, lastDeleted: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const [t, filas] of Object.entries(datos)) await db[t].bulkAdd(structuredClone(filas));
  await setSetting('newDesign', nuevo);
  leer = vi.fn(async () => texto);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: leer, writeText: async () => {} } });
  render(createElement(App));
  await waitFor(() => expect(screen.queryByText(/Iniciando base de datos/)).toBeNull(), { timeout: 10000 });
  if (nuevo) { click(await screen.findByRole('button', { name: /^Iniciar entrenamiento/ })); }
  if (nuevo) await screen.findByRole('button', { name: /PEGAR RUTINA/ });
  if (datos.routines?.length && nuevo) await screen.findByRole('button', { name: /^Plantillas/ });
};
const foto = async () => JSON.stringify([
  await Promise.all(['routines', 'customExercises', 'blocks', 'history', 'backups'].map((t) => db[t].toArray())),
  Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).sort().map((k) => [k, localStorage.getItem(k)]),
]);
const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const hoja = () => screen.queryByTestId('coach-import');
const pegar = async (nombreHoja) => { click(boton(/PEGAR RUTINA/)); await screen.findByRole('dialog', { name: nombreHoja }); };
const revisar = () => pegar('Revisar rutina');
const cuadro = () => screen.getByRole('textbox', { name: 'Rutina' });
const session = () => sessions.useSessionStore.getState().session;
const ejercicios = () => screen.getAllByTestId('nombre').map((e) => e.textContent);
const abrir = (nombre) => click(screen.getAllByTestId('nombre').find((e) => e.textContent === nombre).closest('button'));
const avisos = () => [...screen.getByTestId('avisos').querySelectorAll('li p')].map((p) => p.textContent);
const iniciar = async () => { click(boton('INICIAR')); await waitFor(() => expect(session()).toBeTruthy(), { timeout: 8000 }); };

describe('pegar', () => {
  it('lee en el mismo toque y va directo a la revisión; no escribe nada hasta INICIAR', async () => {
    await montar();
    const antes = await foto();
    click(boton(/PEGAR RUTINA/));
    expect(leer).toHaveBeenCalledTimes(1); // antes de cualquier espera
    expect(boton(/PEGAR RUTINA/).disabled).toBe(true);
    await screen.findByRole('dialog', { name: 'Revisar rutina' });
    expect(screen.getByRole('heading', { name: 'LEGS' })).toBeTruthy();
    expect(screen.getByTestId('detalle').textContent).toBe('Fuerza de base · 75 min');
    expect(within(hoja()).queryByTestId('bloque')).toBeNull(); expect(screen.queryByTestId('avisos')).toBeNull();
    expect(screen.getByTestId('plantilla').textContent).toBe('Se guarda como plantilla');
    abrir('Press Banca');
    expect(screen.getByText('Pausa en el pecho')).toBeTruthy();
    expect(hoja().querySelector('ol').textContent).toBe('1W60 kg × 52TOP100 kg × 5 @ 8');
    expect(await foto()).toBe(antes);
    await iniciar();
    expect(session().name).toBe('LEGS'); expect(hoja()).toBeNull();
    expect((await db.routines.toArray()).map((r) => r.name)).toEqual(['LEGS']);
  });

  it.each([
    ['sin permiso', async () => { throw new Error('NotAllowedError'); }],
    ['vacío', async () => '  '],
  ])('%s: hoja con el cuadro vacío, sin aviso', async (_, impl) => {
    await montar(); leer.mockImplementation(impl);
    await pegar('Pegar rutina');
    expect(cuadro().value).toBe(''); expect(screen.queryByRole('alert')).toBeNull(); expect(boton('PEGAR')).toBeTruthy();
    click(boton('PEGAR')); await waitFor(() => expect(document.activeElement).toBe(cuadro()));
  });

  it('sin API de portapapeles: lo mismo', async () => {
    await montar();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    await pegar('Pegar rutina'); expect(screen.queryByRole('alert')).toBeNull();
  });

  it('otra cosa copiada: se dice y no queda en el cuadro ni en ningún lado', async () => {
    await montar({ texto: 'clave secreta 1234' });
    const antes = await foto();
    await pegar('Pegar rutina');
    expect(screen.getByRole('alert').textContent).toBe('Lo que copiaste no es una rutina');
    expect(cuadro().value).toBe(''); expect(document.body.textContent).not.toContain('1234');
    expect(await foto()).toBe(antes);
  });

  it('rutina con errores: queda en el cuadro con los errores del parser; se corrige y REVISAR la procesa', async () => {
    const roto = md({ header: 'fecha: 2026-11-30' });
    await montar({ texto: roto });
    await pegar('Pegar rutina');
    expect(cuadro().value).toBe(roto);
    expect(screen.getByRole('alert').textContent).toBe('Falta campo "nombre" en YAML');
    click(document.querySelector('[data-testid="coach-import"]')); expect(hoja()).toBeTruthy(); // con texto, tocar fuera no lo pierde
    fireEvent.change(cuadro(), { target: { value: md() } }); expect(screen.queryByRole('alert')).toBeNull();
    click(boton('REVISAR')); await screen.findByRole('dialog', { name: 'Revisar rutina' });
  });

  it('con cosas alrededor (frase, cercas, CRLF) va igual a la revisión', async () => {
    await montar({ texto: `Aquí va:\r\n\`\`\`markdown\r\n${md().replace(/\n/g, '\r\n')}\r\n\`\`\`` });
    await revisar();
    expect(ejercicios()).toEqual(['Press Banca']);
  });

  it('✕, Escape o tocar fuera con el cuadro vacío cierran; lo que se estaba leyendo se descarta', async () => {
    await montar(); leer.mockImplementation(async () => '');
    for (const cerrar of [() => click(within(hoja()).getByRole('button', { name: 'Cerrar' })), () => fireEvent.keyDown(document.body, { key: 'Escape' }), () => click(hoja())]) {
      await pegar('Pegar rutina'); cerrar(); expect(hoja()).toBeNull();
    }
  });

  it('si mientras lee parte una sesión, no aparece nada encima', async () => {
    await montar();
    let soltar; leer.mockImplementation(() => new Promise((r) => { soltar = r; }));
    click(boton(/PEGAR RUTINA/));
    click(boton(/ENTRENAMIENTO LIBRE/));
    await act(async () => { soltar(md()); }); await new Promise((r) => setTimeout(r, 100));
    expect(hoja()).toBeNull(); expect(session().name).toBe('Entrenamiento Libre');
  });
});

describe('nombres', () => {
  const datos = { customExercises: [{ name: 'Remo Inventado' }] };
  const texto = md({ exercises: [remo, raro, press, remo] });

  it('uno a uno, nada preseleccionado; ✕ no escribe', async () => {
    await montar({ texto, datos });
    const antes = await foto();
    await pegar('Nombre del ejercicio');
    expect(screen.getByRole('heading', { name: 'Remo' })).toBeTruthy();
    expect(screen.getByText('1 de 2')).toBeTruthy(); expect(screen.getByText('¿Quisiste decir…?')).toBeTruthy();
    expect(hoja().querySelector('[aria-pressed="true"], [aria-checked="true"]')).toBeNull();
    expect(boton('Crear «Remo» como nuevo')).toBeTruthy(); expect(screen.queryByRole('button', { name: 'CREAR' })).toBeNull();
    click(boton('Crear «Remo» como nuevo'));
    expect(screen.getByRole('heading', { name: 'Molinete Zzyzx' })).toBeTruthy();
    expect(screen.getByText('No está en tus ejercicios')).toBeTruthy(); expect(screen.getByText('2 de 2')).toBeTruthy();
    click(within(hoja()).getByRole('button', { name: 'Cerrar' }));
    expect(hoja()).toBeNull(); expect(await foto()).toBe(antes);
  });

  it('CREAR y elegir un candidato; el repetido se pregunta una vez; recién al iniciar se crean', async () => {
    await montar({ texto, datos });
    await pegar('Nombre del ejercicio');
    const candidato = [...hoja().querySelectorAll('button')].find((b) => /^Remo /.test(b.textContent));
    const elegido = candidato.textContent;
    click(candidato); click(boton('CREAR'));
    await screen.findByRole('dialog', { name: 'Revisar rutina' });
    expect(ejercicios()).toEqual([elegido, 'Molinete Zzyzx', 'Press Banca', elegido]);
    expect(await db.customExercises.count()).toBe(1);
    await iniciar();
    expect((await db.customExercises.toArray()).map((e) => e.name).sort()).toEqual(['Molinete Zzyzx', 'Remo Inventado']);
  });

  it('«Buscar otro» abre el selector en modo solo elegir; elegir no escribe y avanza; Escape cierra solo el selector', async () => {
    await montar({ texto, datos });
    const antes = await foto();
    await pegar('Nombre del ejercicio');
    click(boton('Buscar otro'));
    await screen.findByText('Seleccionar ejercicio');
    expect(screen.queryByRole('button', { name: /^Crear$/ })).toBeNull();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText('Seleccionar ejercicio')).toBeNull());
    expect(hoja()).toBeTruthy();
    click(boton('Buscar otro'));
    fireEvent.change(await screen.findByPlaceholderText('Buscar ejercicio...'), { target: { value: 'Remo Inventado' } });
    click(screen.getByText('Remo Inventado'));
    expect(screen.getByText('2 de 2')).toBeTruthy();
    expect(await foto()).toBe(antes);
  });

  it('con un solo nombre no hay contador', async () => {
    await montar({ texto: md({ exercises: [raro] }) });
    await pegar('Nombre del ejercicio');
    expect(screen.queryByText(/ de \d/)).toBeNull();
  });
});

describe('revisión', () => {
  const datos = { blocks: [b3], routines: [plantilla('vieja', 'LEGS', { blockId: 'b3' }), plantilla('pull', 'PULL', { blockId: 'b3' })] };

  it('bloque, avisos (primero los que cambian datos, «+N más») y «Ver»; la que se reemplaza no cuenta', async () => {
    await montar({ datos, texto: conBloque([press, exBlock({ name: 'Press Banca', rows: [] }), exBlock({ name: 'Press Banca', rows: [] })]) });
    await revisar();
    expect(within(hoja()).getByTestId('bloque').textContent).toBe('4A · FuerzaNuevo · cierra 3A');
    expect(avisos()[0]).toBe('Se archiva 1 plantilla de 3A');
    click(screen.getAllByRole('button', { name: 'Ver' })[0]); expect(screen.getByTestId('avisos').textContent).toContain('PULL');
    expect(screen.getByTestId('plantilla').textContent).toBe('Reemplaza la plantilla LEGS');
    click(boton('Cambiar'));
    expect(within(screen.getByRole('radiogroup', { name: 'Plantilla' })).getAllByRole('radio').map((r) => [r.textContent, r.getAttribute('aria-checked')])).toEqual([['Reemplazar', 'true'], ['Nueva', 'false'], ['Solo iniciar', 'false']]);
    click(screen.getByRole('radio', { name: 'Solo iniciar' }));
    expect(screen.getByTestId('plantilla').textContent).toBe('Solo iniciar, sin guardar');
    expect(avisos()[0]).toBe('Se archivan 2 plantillas de 3A');
  });

  it('más de 3 avisos: 3 y «+N más»', async () => {
    const sinDescanso = (n) => exBlock({ name: n, bullets: ['equipo: barbell'], rows: [fila] });
    await montar({ datos, texto: conBloque([press, sinDescanso('Press Banca'), sinDescanso('Sentadilla'), sinDescanso('Peso Muerto')]) });
    await revisar();
    expect(avisos()).toHaveLength(3);
    const mas = boton(/^\+\d más$/); click(mas); expect(avisos().length).toBeGreaterThan(3);
    click(boton('Ver menos')); expect(avisos()).toHaveLength(3);
  });

  it('bloque de la rutina ya cerrado: solo ese aviso, sin archivar ni «cierra»', async () => {
    const cerrado = { id: 'b4', coachId: '4A', name: 'Bloque 4A — Fuerza', status: 'completed', appliesTo: ['main_lift'] };
    await montar({ datos: { ...datos, blocks: [b3, cerrado], history: [{ historyId: 'h', name: 'LEGS', sessionNum: 2, blockIds: ['b4'], completedAt: '2026-11-20T12:00:00Z', exercises: [] }] }, texto: conBloque([press]) });
    await revisar();
    expect(within(hoja()).getByTestId('bloque').textContent).toBe('4A · Fuerza');
    expect(avisos()).toEqual(['El bloque 4A está cerrado: la rutina no se atribuye a ningún bloque']);
    await iniciar();
    expect((await db.blocks.get('b3')).status).toBe('active');
    await screen.findByText(/está cerrado: la rutina no se atribuye a ningún bloque\./);
  });

  it('bloque que sigue: «Semana 2», sesión repetida y «cierra» que no se encuentra', async () => {
    const b4 = { id: 'b4', coachId: '4A', name: 'Bloque 4A — Fuerza', status: 'active', appliesTo: ['main_lift'], color: '#2563c9' };
    await montar({ datos: { blocks: [b4], history: [{ historyId: 'h', name: 'LEGS', sessionNum: 2, blockIds: ['b4'], completedAt: '2026-11-20T12:00:00Z', exercises: [] }] }, texto: conBloque([press]) });
    await revisar();
    expect(within(hoja()).getByTestId('bloque').textContent).toBe('4A · FuerzaSemana 2');
    expect(avisos()).toEqual(['Ya hay una sesión 2 de este bloque', 'No se encontró el bloque 3A para cerrar']);
  });

  it('probable: nombre resuelto y «Coach: X»; al expandir se cambia', async () => {
    await montar({ texto: md({ exercises: [exBlock({ name: 'Press Inclinado Mancuernas', bullets: [D], rows: [fila] })] }) });
    await revisar();
    expect(ejercicios()).toEqual(['Press Inclinado']);
    expect(screen.getByText('Coach: Press Inclinado Mancuernas')).toBeTruthy();
    expect(screen.getByText('Sin equipo · ¿Mancuernas?')).toBeTruthy();
    abrir('Press Inclinado');
    expect(boton('Usar Mancuernas').getAttribute('aria-pressed')).toBe('false'); // no se aplica solo
    click(boton('Usar Mancuernas')); expect(screen.queryByText(/Sin equipo/)).toBeNull();
    click(boton('Equipo: Mancuernas')); expect(screen.getByText(/Sin equipo/)).toBeTruthy();
    click(boton('Crear «Press Inclinado Mancuernas» como nuevo'));
    expect(ejercicios()).toEqual(['Press Inclinado Mancuernas']); expect(screen.queryByText(/Sin equipo|^Coach:/)).toBeNull();
    click([...hoja().querySelectorAll('button[aria-pressed]')].find((b) => b.textContent === 'Press Inclinado'));
    expect(ejercicios()).toEqual(['Press Inclinado']);
    click(boton('Usar Mancuernas'));
    await iniciar();
    expect(session().exercises[0]).toMatchObject({ name: 'Press Inclinado', equipment: 'dumbbell' });
  });

  it('medición en conflicto: se avisa, la actual marcada; sin tocar queda; al elegir se aplica al iniciar', async () => {
    const iso = exBlock({ name: 'Press Banca', bullets: ['equipo: barbell', D], rows: [['normal', 'PC', '30s', '-', '60s']] });
    await montar({ texto: md({ exercises: [iso] }) });
    const { saveExerciseMeta, getMeasurement } = await import('../src/constants/exerciseMetadata.js');
    saveExerciseMeta('Press Banca', { measurement: 'reps' });
    await revisar();
    expect(screen.getByText('La tenías en reps · viene en tiempo')).toBeTruthy();
    abrir('Press Banca');
    expect(screen.getByRole('radio', { name: 'Reps' }).getAttribute('aria-checked')).toBe('true');
    expect(hoja().querySelector('ol').textContent).toContain('× 30s');
    click(screen.getByRole('radio', { name: 'Tiempo' }));
    expect(getMeasurement('Press Banca')).toBe('reps');
    await iniciar();
    expect(getMeasurement('Press Banca')).toBe('time');
  });

  it('superseries marcadas; las sueltas no', async () => {
    const letra = (l, name) => exBlock({ name, bullets: ['equipo: barbell', `superset: ${l}`, D], rows: [fila] });
    const cajas = () => screen.queryAllByTestId('superserie').map((c) => [c.querySelector('p').textContent, within(c).getAllByTestId('nombre').length]);
    await montar({ texto: md({ exercises: [letra('A', 'Press Banca'), letra('A', 'Sentadilla'), letra('B', 'Press Banca'), letra('B', 'Sentadilla'), press] }) });
    await revisar();
    expect(cajas()).toEqual([['SUPERSERIE', 2], ['SUPERSERIE', 2]]);
    expect(screen.getAllByTestId('ejercicio')).toHaveLength(5);
    expect(hoja().textContent).not.toMatch(/Superserie [A-Z]/);
    cleanup();
    await montar({ texto: md({ exercises: [raro, press] }), datos: { customExercises: [{ name: 'Molinete Zzyzx' }] } });
    await revisar();
    expect(cajas()).toEqual([]); // una sola no es superserie
  });
});

describe('avisos del parser', () => {
  const sinEquipo = (name) => exBlock({ name, bullets: [D], rows: [fila] });
  const sinTabla = (name) => `# EJERCICIO: ${name}\n- equipo: barbell\n`;

  it('reconoce los textos reales del parser', () => {
    const { warnings } = parseRoutineMarkdown(md({ exercises: [press, sinEquipo('Con "comillas"'), sinTabla('Vacío Uno')] }));
    expect(warnings.map(parserWarning).filter((w) => w.kind !== 'other')).toEqual([{ kind: 'no-equipment', name: 'Con "comillas"' }, { kind: 'omitted', name: 'Vacío Uno' }]);
  });

  it('«sin equipo» no se repite si la fila ya lo dice; sin sugerencia, queda', async () => {
    await montar({ texto: md({ exercises: [sinEquipo('Press Inclinado Mancuernas'), sinEquipo('Molinete Zzyzx')] }), datos: { customExercises: [{ name: 'Molinete Zzyzx' }] } });
    await revisar();
    expect(screen.getByText('Sin equipo · ¿Mancuernas?')).toBeTruthy();
    expect(avisos()).toEqual(['Ejercicio "Molinete Zzyzx" sin equipo — queda sin definir (el Coach debe declararlo)']);
    abrir('Press Inclinado');
    click(boton('Usar Mancuernas')); expect(avisos()).toHaveLength(1); // ya tiene equipo
    click(boton('Crear «Press Inclinado Mancuernas» como nuevo'));
    expect(avisos()).toHaveLength(2); // sin sugerencia, el aviso vuelve
  });

  it('los omitidos van juntos y antes que los demás; cada «Ver» abre lo suyo', async () => {
    await montar({ datos: { blocks: [b3], routines: [plantilla('pull', 'PULL', { blockId: 'b3' })] }, texto: conBloque([sinEquipo('Molinete Zzyzx'), sinTabla('Vacío Uno'), press, sinTabla('Vacío Dos')]) });
    await pegar('Nombre del ejercicio'); click(boton('CREAR'));
    expect(avisos().slice(0, 2)).toEqual(['Se archiva 1 plantilla de 3A', 'Se omiten 2 ejercicios']);
    const [archivo, omitidos] = screen.getAllByRole('button', { name: 'Ver' });
    click(omitidos);
    expect(screen.getByTestId('avisos').textContent).toMatch(/Vacío Uno.*Vacío Dos/);
    expect(screen.getByTestId('avisos').textContent).not.toContain('PULL');
    click(archivo); expect(screen.getByTestId('avisos').textContent).toContain('PULL');
    click(omitidos); expect(screen.getByTestId('avisos').textContent).not.toContain('Vacío Uno');
  });
});

describe('iniciar', () => {
  it('con «INICIANDO…» no se cambian nombres, medición ni equipo', async () => {
    const iso = exBlock({ name: 'Press Inclinado Mancuernas', bullets: [D], rows: [['normal', 'PC', '30s', '-', '60s']] });
    await montar({ texto: md({ exercises: [iso] }) });
    await revisar(); abrir('Press Inclinado');
    let soltar; vi.spyOn(db.routines, 'put').mockImplementation(() => new Promise((_, no) => { soltar = no; }));
    const controles = () => ['Usar Mancuernas', 'Buscar otro', 'Press Inclinado', 'Crear «Press Inclinado Mancuernas» como nuevo'].map(boton).concat(screen.getAllByRole('radio'));
    expect(controles().length).toBeGreaterThan(4);
    click(boton('INICIAR'));
    await screen.findByRole('button', { name: 'INICIANDO…' });
    for (const c of controles()) expect(c.closest('fieldset').disabled).toBe(true);
    act(() => { boton('Usar Mancuernas').click(); boton('Crear «Press Inclinado Mancuernas» como nuevo').click(); });
    expect(ejercicios()).toEqual(['Press Inclinado']); expect(screen.queryByText(/Equipo: /)).toBeNull();
    await waitFor(() => expect(soltar).toBeTruthy());
    await act(async () => { soltar(new Error('x')); });
    for (const c of controles()) expect(c.closest('fieldset').disabled).toBe(false);
  });

  it('mientras trabaja «INICIANDO…»; dos toques, una sola sesión', async () => {
    await montar(); await revisar();
    const b = boton('INICIAR');
    await act(async () => { b.click(); b.click(); });
    await waitFor(() => expect(session()).toBeTruthy());
    expect(await db.routines.count()).toBe(1);
  });

  it('si falla la plantilla: se avisa, la revisión sigue y reintentar funciona', async () => {
    await montar(); await revisar();
    const put = vi.spyOn(db.routines, 'put').mockRejectedValue(new Error('disco lleno'));
    click(boton('INICIAR'));
    expect((await screen.findByRole('alert')).textContent).toBe('No se pudo iniciar: disco lleno');
    expect(session()).toBeNull(); expect(hoja()).toBeTruthy();
    put.mockRestore();
    await iniciar(); expect(await db.routines.count()).toBe(1);
  });

  it('si aparece una sesión en curso con la revisión abierta, no la pisa ni escribe: entra a ella', async () => {
    await montar(); await revisar();
    act(() => { sessions.useSessionStore.getState().startSession(null); });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Finalizar' })).toBeTruthy());
    const antes = session();
    if (hoja()) click(boton('INICIAR'));
    await waitFor(() => expect(hoja()).toBeNull());
    expect(session()).toBe(antes); expect(await db.routines.count()).toBe(0);
  });

  it('el aviso del bloque sale en el toast', async () => {
    await montar({ datos: { blocks: [b3], routines: [plantilla('pull', 'PULL', { blockId: 'b3' })] }, texto: conBloque([press]) });
    await revisar(); await iniciar();
    await screen.findByText('1 plantilla archivada: PULL', {}, { timeout: 8000 });
  }, 20000);
});

describe('diseño viejo', () => {
  it('abre el asistente de siempre y no lee el portapapeles', async () => {
    await montar({ nuevo: false });
    click(screen.getByText('Importar rutina del Coach'));
    await screen.findByPlaceholderText(/nombre: TORSO A/);
    expect(leer).not.toHaveBeenCalled(); expect(hoja()).toBeNull();
  });
});

describe('puro', () => {
  it('qué parece una rutina', () => {
    expect(looksLikeRoutine(md())).toBe(true);
    expect(looksLikeRoutine('```\n# EJERCICIO: X')).toBe(true);
    expect(looksLikeRoutine('hola\n---\nchao')).toBe(false);
    expect(looksLikeRoutine('nombre: x')).toBe(false);
  });
  it('bloque cerrado sin línea derecha ni archivo', () => {
    const r = { parsed: { blockMeta: { coachId: '4A', closesCoachId: '3A', currentWeek: 2 } }, block: { name: 'Bloque 4A' }, blockClosed: true, close: { target: { coachId: '3A', status: 'active' }, templates: [{ name: 'x' }] }, warnings: [] };
    expect(blockLine(r).right).toBe('');
    expect(reviewNotices(r, 'new')).toHaveLength(1);
  });
});
