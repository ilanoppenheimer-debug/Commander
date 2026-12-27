// @vitest-environment jsdom
// Zona 9: crear y editar un ejercicio, diseño nuevo (docs/design/zona9-selector/FORMULARIO.md). Lo que guarda: formularioGuarda.test.js.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, within, cleanup, waitFor, act } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import { montar as pintar, sembrar, NUEVO, META } from './helpers/formularioCasos.js';
import FormularioEjercicio from '../src/components/selector/FormularioEjercicio.jsx';
import * as renombrado from '../src/utils/exerciseRename.js';
import { familiaPropuesta, familiasExistentes, nombreExistente } from '../src/utils/formularioEjercicio.js';
import { nombresDelSelector } from '../src/utils/selectorEjercicios.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { db } from '../src/db/database.js';

beforeEach(async () => { useDesignStore.setState({ newDesign: true }); await sembrar(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); useDesignStore.setState({ newDesign: false }); });

const montar = (editar, extra) => pintar(FormularioEjercicio, editar, extra);
const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const { nombre, familia, familiaNueva, musculo, implemento, guardar, ninguna } = NUEVO;
const campo = () => screen.getByRole('textbox', { name: 'Nombre' });
const interruptor = () => screen.queryByRole('switch');
const hoja = () => screen.queryByRole('dialog', { name: 'Familia' });
const opciones = () => within(hoja()).getAllByTestId('opcion-familia').map((b) => b.querySelector('.font-medium').textContent);
const fila = () => screen.getByTestId('familia-fila');
const implementos = () => within(screen.getByRole('group', { name: 'Implemento' })).getAllByRole('button');
const espera = (ms) => act(() => new Promise((r) => setTimeout(r, ms)));
const conCloseWatcher = async (hacer) => { const cw = instalarCloseWatcher(); try { await hacer(cw); } finally { cleanup(); cw.quitar(); } };

describe('familia propuesta (pura)', () => {
  const F = ['Remo', 'Press', 'Press Banca', 'Pull-over', 'Curl de Bíceps'];
  it.each([
    ['Remo con cable bajo', 'Remo'], ['  rémo  ALTO', 'Remo'], ['Mi remo', 'Remo'], ['Remo', 'Remo'], ['Press banca con cadenas', 'Press Banca'],
    ['Pull over con cable', 'Pull-over'], ['Curl de biceps (cable)', 'Curl de Bíceps'],
    ['Remolque', null], ['Remos altos', null], ['Curl Inventado', null], ['', null], ['   ', null], [undefined, null],
  ])('«%s» → %s', (texto, esperada) => { expect(familiaPropuesta(texto, F)).toBe(esperada); expect(familiaPropuesta(texto, [...F].reverse())).toBe(esperada); });
  it('sin familias, o con una vacía, nada', () => { expect(familiaPropuesta('Remo', [])).toBeNull(); expect(familiaPropuesta('Remo', ['', '  ', '-'])).toBeNull(); });
  it('las familias que existen: las de la tabla y las propias, no los ejercicios que van solos', () => {
    const f = familiasExistentes([...nombresDelSelector(['Zancada Inventada Lateral', 'Curl Inventado'])]).map((x) => x.name);
    expect(f).toContain('Remo'); expect(f).toContain('Zancada Inventada'); expect(f).not.toContain('Curl Inventado');
    expect(nombreExistente(['Curl Inventado'], ' CURL  inventado')).toBe('Curl Inventado'); expect(nombreExistente(['Curl Inventado'], '')).toBeNull();
  });
});

describe('crear', () => {
  it('abre sin teclado; CREAR se enciende con nombre, músculo e implemento', () => {
    const p = montar();
    expect(document.activeElement.tagName).not.toBe('INPUT'); expect(screen.getByText('NUEVO EJERCICIO')).toBeTruthy();
    expect(boton('CREAR').disabled).toBe(true); expect(fila().textContent).toBe('FamiliaNinguna');
    nombre('Cruce Inventado'); musculo('Pecho'); expect(boton('CREAR').disabled).toBe(true);
    implemento('cable'); expect(boton('CREAR').disabled).toBe(false);
    guardar(); expect(p.onSave.mock.calls[0][0]).toBe('Cruce Inventado');
  });
  it('la familia propuesta nunca se elige sola: solo al tocarla', async () => {
    const p = montar(); nombre('Remo con cable bajo'); musculo('Core'); implemento('cable'); await espera(330);
    expect(boton('Familia propuesta: Remo').textContent).toBe('¿Remo?'); expect(screen.queryByTestId('musculo-familia')).toBeNull();
    guardar(); expect(p.onSave.mock.calls[0][1].family).toBeUndefined(); expect(p.onSave.mock.calls[0][1].muscleGroup).toBe('core');
    cleanup(); montar(); nombre('Remo con cable bajo'); click(boton('Familia propuesta: Remo'));
    expect(fila().textContent).toBe('FamiliaRemo'); expect(screen.getByTestId('musculo-familia').textContent).toBe('EspaldaLo pone la familia'); expect(screen.queryByRole('button', { name: /propuesta/ })).toBeNull();
    nombre('Press banca inventado'); expect(fila().textContent).toBe('FamiliaRemo'); // ya hay una elegida
  });
  it('los implementos de la familia van primero', () => {
    montar(); expect(implementos().map((b) => b.textContent)).toEqual(['Barra', 'Mancuernas', 'Máquina', 'Polea', 'Smith', 'Peso corporal', 'Kettlebell', 'Landmine', 'Banda']);
    familia('Dominadas'); expect(implementos()[0].textContent).toBe('Peso corporal'); expect(implementos()).toHaveLength(9);
  });
  it('un lado a la vez: apagado sin implemento, y vuelve atrás al cambiarlo', () => {
    montar(); expect(interruptor().disabled).toBe(true); expect(interruptor().getAttribute('aria-checked')).toBe('false');
    implemento('cable'); click(interruptor()); expect(interruptor().getAttribute('aria-checked')).toBe('true');
    implemento('cable'); expect(interruptor().getAttribute('aria-checked')).toBe('true');
    implemento('barbell'); expect(interruptor().getAttribute('aria-checked')).toBe('false');
    implemento('cable'); expect(interruptor().getAttribute('aria-checked')).toBe('false');
  });
  it('si ya existe no se puede crear, ni antes de que salga el aviso', async () => {
    const p = montar(); musculo('Core'); implemento('band'); nombre('curl  inventado'); expect(boton('CREAR').disabled).toBe(true);
    await espera(330); expect(screen.getByTestId('ya-existe').textContent).toBe('Ya existe Curl InventadoUsar ese');
    click(boton('Usar ese')); click(boton('Usar ese')); expect(p.onSave.mock.calls).toEqual([['Curl Inventado', null]]);
  });
  it('se parece a otro: «No, es otro» pone su familia', async () => {
    montar(); nombre('Zancada Inventada Lateral Baja'); await espera(330);
    expect(screen.getByTestId('es-x').textContent).toMatch(/^¿Es Zancada Inventada/); click(boton('No, es otro'));
    expect(screen.queryByTestId('es-x')).toBeNull(); expect(fila().textContent).toBe('FamiliaZancada Inventada'); expect(screen.getByTestId('musculo-familia').textContent).toContain('Piernas');
  });
  it('con el teclado abierto ocupa solo lo visible y CREAR se esconde; el nombre queda arriba', () => {
    const vv = Object.assign(new EventTarget(), { height: 640, offsetTop: 0, scale: 1 });
    const previo = window.visualViewport; const alto = window.innerHeight;
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true }); window.innerHeight = 640;
    try {
      montar(); expect(boton('CREAR')).toBeTruthy(); screen.getByTestId('campos').scrollTop = 200;
      fireEvent.focus(campo()); expect(screen.getByTestId('campos').scrollTop).toBe(0);
      vv.height = 360; act(() => { vv.dispatchEvent(new Event('resize')); });
      expect(screen.queryByRole('button', { name: 'CREAR' })).toBeNull(); expect(screen.getByTestId('formulario').style.height).toBe('360px');
      vv.height = 640; act(() => { vv.dispatchEvent(new Event('resize')); }); expect(boton('CREAR')).toBeTruthy();
    } finally { cleanup(); Object.defineProperty(window, 'visualViewport', { value: previo, configurable: true }); window.innerHeight = alto; }
  });
});

describe('la hoja Familia', () => {
  it('Ninguna, la elegida y el resto en orden; sin teclado', () => {
    montar(); familia('Remo'); click(fila());
    expect(document.activeElement.tagName).not.toBe('INPUT');
    const o = opciones(); expect(o.slice(0, 2)).toEqual(['Ninguna', 'Remo']); expect(o.slice(2)).toEqual([...o.slice(2)].sort((a, b) => a.localeCompare(b, 'es'))); expect(o.filter((x) => x === 'Remo')).toHaveLength(1);
    const remo = within(hoja()).getAllByTestId('opcion-familia')[1]; expect(remo.getAttribute('aria-pressed')).toBe('true'); expect(remo.textContent).toBe('Remo6 variantes'); expect(remo.querySelector('[data-musculo]').dataset.musculo).toBe('espalda');
    expect(within(hoja()).getAllByTestId('opcion-familia')[0].textContent).toBe('NingunaVa solo en la lista');
  });
  it('busca sin tildes y ofrece una nueva solo si no existe', () => {
    montar(); click(fila()); const escribir = (v) => fireEvent.change(within(hoja()).getByRole('textbox'), { target: { value: v } });
    escribir('BICEPS'); expect(opciones()).toEqual(['Curl de Bíceps']); expect(within(hoja()).getByText('Nueva familia «BICEPS»')).toBeTruthy();
    escribir(' remo '); expect(within(hoja()).queryByText(/Nueva familia/)).toBeNull();
    escribir('Inventada Nueva'); click(within(hoja()).getByText('Nueva familia «Inventada Nueva»')); expect(hoja()).toBeNull(); expect(fila().textContent).toBe('FamiliaInventada Nueva');
    click(fila()); expect(opciones().slice(0, 2)).toEqual(['Ninguna', 'Inventada Nueva']);
  });
  it.each(['atras', 'escape'])('%s cierra primero la hoja, después el formulario', (como) => conCloseWatcher(async (cw) => {
    const p = montar(); click(fila()); await cw[como](); expect(hoja()).toBeNull(); expect(p.onClose).not.toHaveBeenCalled();
    await cw[como](); expect(p.onClose).toHaveBeenCalledTimes(1); expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  }));
  it('sin CloseWatcher, Escape hace lo mismo y no llega a lo de debajo', async () => {
    const debajo = vi.fn(); document.addEventListener('keydown', debajo); const esc = () => fireEvent.keyDown(document.body, { key: 'Escape' });
    const p = montar(); click(fila()); esc(); expect(hoja()).toBeNull(); expect(p.onClose).not.toHaveBeenCalled();
    nombre('Algo'); esc(); await screen.findByTestId('confirm-dialog'); expect(debajo).not.toHaveBeenCalled(); expect(p.onClose).not.toHaveBeenCalled(); document.removeEventListener('keydown', debajo);
  });
});

describe('editar', () => {
  it('de la tabla: nombre fijo, sin implemento ni «Ninguna»; un lado con los que ofrece', () => {
    montar('Curl de Bíceps'); expect(screen.getByText('EDITAR')).toBeTruthy(); expect(screen.getByTestId('nombre-fijo').textContent).toBe('Curl de Bíceps'); expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('group', { name: 'Implemento' })).toBeNull();
    const uno = within(screen.getByRole('group', { name: 'Un lado a la vez con' })).getAllByRole('button'); expect(uno.map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([['Barra', 'false'], ['Mancuernas', 'false'], ['Polea', 'true']]);
    expect(interruptor()).toBeNull(); click(fila()); expect(opciones()).not.toContain('Ninguna');
    cleanup(); montar('Remo Mancuerna'); expect(interruptor()).toBeTruthy(); // ofrece uno solo
  });
  it('del catálogo: nombre fijo, con implemento', () => { montar('Catálogo Inventado'); expect(screen.getByTestId('nombre-fijo')).toBeTruthy(); expect(implementos()).toHaveLength(9); });
  it('propio: todo puesto, y avisa cuántas variantes cambian de músculo', () => {
    montar('Zancada Inventada Lateral'); expect(campo().value).toBe('Zancada Inventada Lateral'); expect(fila().textContent).toBe('FamiliaZancada Inventada');
    expect(boton('Piernas').getAttribute('aria-pressed')).toBe('true'); expect(implementos().find((b) => b.getAttribute('aria-pressed') === 'true').textContent).toBe('Kettlebell');
    expect(screen.getByTestId('nota-musculo').textContent).toBe('Cambia en sus 3 variantes');
    ninguna(); expect(screen.queryByTestId('nota-musculo')).toBeNull(); expect(boton('Familia propuesta: Zancada Inventada')).toBeTruthy(); // sin familia, la vuelve a proponer
  });
});

describe('cambiar el nombre', () => {
  const llegar = async (de, a) => { const p = montar(de); nombre(a); guardar(); await screen.findByText('CAMBIAR NOMBRE'); return p; };
  it('nombre libre: los dos nombres, cuántas cambian y CAMBIAR; CANCELAR vuelve con lo escrito', async () => {
    const p = await llegar('Curl Inventado', 'Curl Nuevo');
    expect(screen.getByRole('dialog').textContent).toContain('Curl InventadoCurl NuevoSesiones2Plantillas1'); expect(screen.queryByText(/Se une/)).toBeNull(); expect(boton('CAMBIAR').className).toContain('bg-volt');
    click(boton('CANCELAR')); expect(campo().value).toBe('Curl Nuevo'); expect(p.onClose).not.toHaveBeenCalled(); expect(p.onSave).not.toHaveBeenCalled(); expect(await db.backups.count()).toBe(0);
  });
  it.each([['Remo Inventado', 'otro propio'], ['Sentadilla', 'uno del catálogo'], ['remo  inventado', 'otro propio, escrito distinto']])('%s (%s): avisa y ofrece UNIR, en rojo', async (a) => {
    await llegar('Curl Inventado', a); expect(screen.getByText('Se une con uno que ya existe')).toBeTruthy(); expect(boton('UNIR').className).toContain('bg-int-red');
  });
  it('solo cómo se escribe: no se une con nada', async () => {
    montar('Curl Inventado'); nombre('CURL inventado'); await espera(330); expect(screen.queryByTestId('ya-existe')).toBeNull();
    guardar(); await screen.findByText('CAMBIAR NOMBRE'); expect(boton('CAMBIAR')).toBeTruthy();
  });
  it.each([['Curl Nuevo', 'CAMBIAR'], ['Remo Inventado', 'UNIR']])('a %s: mientras trabaja, botones apagados y «atrás» no hace nada; %s dos veces, una sola', (a, accion) => conCloseWatcher(async (cw) => {
    let soltar; const espia = vi.spyOn(renombrado, 'renameExercise').mockImplementation(() => new Promise((r) => { soltar = r; }));
    const p = await llegar('Curl Inventado', a); const b = boton(accion); act(() => { b.click(); b.click(); });
    expect(espia).toHaveBeenCalledTimes(1); expect([boton(accion), boton('CANCELAR'), boton('Cerrar')].every((x) => x.disabled)).toBe(true);
    await cw.atras(); await cw.escape(); expect(screen.getByText('CAMBIAR NOMBRE')).toBeTruthy(); expect(p.onClose).not.toHaveBeenCalled();
    await act(async () => soltar({ ok: true, to: a })); expect(p.onSave.mock.calls).toEqual([[a, null]]);
  }));
  it('los errores vuelven al formulario con su texto, y se puede reintentar', async () => {
    const espia = vi.spyOn(renombrado, 'renameExercise').mockResolvedValueOnce({ ok: false, reason: 'backup-failed' }).mockRejectedValueOnce(new Error('disco'));
    const p = await llegar('Curl Inventado', 'Curl Nuevo'); click(boton('CAMBIAR'));
    expect((await screen.findByRole('alert')).textContent).toBe('No se pudo respaldar: no se cambió nada. Inténtalo de nuevo.');
    guardar(); await screen.findByText('CAMBIAR NOMBRE'); click(boton('CAMBIAR')); expect((await screen.findByRole('alert')).textContent).toBe('No se pudo renombrar.');
    espia.mockRestore(); guardar(); await screen.findByText('CAMBIAR NOMBRE'); click(boton('CAMBIAR')); await waitFor(() => expect(p.onSave).toHaveBeenCalledTimes(1));
    cleanup(); await sembrar({ sesion: 'Curl Inventado' }); montar('Curl Inventado'); nombre('Otro'); guardar(); expect((await screen.findByRole('alert')).textContent).toMatch(/^Hay una sesión activa/);
  });
  it('«atrás» en esa pantalla es CANCELAR', () => conCloseWatcher(async (cw) => {
    const p = await llegar('Curl Inventado', 'Curl Nuevo'); await cw.atras(); expect(campo().value).toBe('Curl Nuevo'); expect(p.onClose).not.toHaveBeenCalled();
  }));
});

describe('doble toque y descartar', () => {
  it('CREAR y GUARDAR dos veces: una sola', () => {
    let p = montar(); nombre('Cruce Inventado'); musculo('Pecho'); implemento('cable'); guardar(); guardar(); expect(p.onSave).toHaveBeenCalledTimes(1);
    cleanup(); p = montar('Curl Inventado'); guardar(); guardar(); expect(p.onSave).toHaveBeenCalledTimes(1);
  });
  it('el segundo toque de GUARDAR no llega a la pantalla que se abre', async () => {
    const espia = vi.spyOn(renombrado, 'renameExercise'); montar('Curl Inventado'); nombre('Curl Nuevo'); const en = { detail: 1, clientX: 100, clientY: 600 };
    fireEvent.click(boton('GUARDAR'), en); await screen.findByText('CAMBIAR NOMBRE');
    fireEvent.click(boton('CAMBIAR'), en); expect(espia).not.toHaveBeenCalled();
  });
  it('✕ pregunta si hay cambios, y si no, cierra', async () => {
    let p = montar(undefined, { initialName: 'Cruce' }); click(boton('Cerrar')); await waitFor(() => expect(p.onClose).toHaveBeenCalledTimes(1));
    cleanup(); p = montar('Curl Inventado'); implemento('smith'); click(boton('Cerrar')); expect((await screen.findByTestId('confirm-dialog')).textContent).toContain('¿Descartar los cambios?'); expect(p.onClose).not.toHaveBeenCalled();
    click(boton('Descartar')); await waitFor(() => expect(p.onClose).toHaveBeenCalledTimes(1)); expect(JSON.parse(localStorage.getItem('ironCmdrExMeta'))).toEqual(META);
  });
});
