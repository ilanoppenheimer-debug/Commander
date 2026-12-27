// @vitest-environment jsdom
// Zona 9: el selector de ejercicios del diseño nuevo (docs/design/zona9-selector/PLAN.md). Datos inventados.
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, within, cleanup, waitFor, act } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import SelectorEjercicios from '../src/components/selector/SelectorEjercicios.jsx';
import { DIBUJOS } from '../src/components/icons/Musculo.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { useDesignStore } from '../src/stores/designStore.js';
import { saveExerciseMeta, getExerciseMeta, isFavorite, setTracked1RM, getTracked1RM } from '../src/constants/exerciseMetadata.js';
import { defaultImplement } from '../src/utils/exerciseVariant.js';
import { nombresDelSelector, recientesDe, empiezanPrimero, propiosIguales, familiasDe, tamanosDe, porFamilia, esFilaSola } from '../src/utils/selectorEjercicios.js';
import { db } from '../src/db/database.js';
import { addCustomExercise, removeCustomExercise } from '../src/db/repository.js';

const DIA = 86400000;
const AHORA = Date.now();
const ses = (dias, ...nombres) => ({ historyId: `h${dias}`, completedAt: new Date(AHORA - dias * DIA).toISOString(), exercises: nombres.map((n) => (typeof n === 'string' ? { name: n, equipment: 'barbell', sets: [] } : n)) });
const HISTORIA = [ses(1, 'Sentadilla', 'Press Banca'), ses(5, 'sentadilla', 'Peso Muerto'), ses(60, 'Press Militar')];
const PROPIOS = ['Remo Inventado', 'Sin Grupo Inventado'];

beforeEach(() => { localStorage.clear(); useDesignStore.setState({ newDesign: true }); });
afterEach(() => { cleanup(); vi.useRealTimers(); useDesignStore.setState({ newDesign: false }); });

const montar = (props = {}) => {
  const p = { onClose: vi.fn(), onSelect: vi.fn(), addCustomExercise: vi.fn(), removeCustomExercise: vi.fn(), customExercises: PROPIOS, history: HISTORIA, ...props };
  render(h(ConfirmProvider, null, h(SelectorEjercicios, p)));
  return p;
};
const click = (el) => fireEvent.click(el);
const boton = (name) => screen.getByRole('button', { name });
const filas = () => screen.queryAllByTestId('ejercicio');
const nombreDe = (f) => f.querySelector('.font-medium').textContent;
const nombres = () => filas().map(nombreDe);
const fila = (n) => filas().find((f) => nombreDe(f) === n);
const elegir = (n) => click(within(fila(n)).getAllByRole('button')[0]);
const opciones = (n) => click(boton(`Opciones de ${n}`));
const menu = () => screen.queryByRole('menu');
const item = (n) => within(menu()).getByRole(menu().querySelector('[role=menuitemradio]') ? 'menuitemradio' : 'menuitem', { name: n });
const pestanas = () => within(screen.getByRole('group', { name: 'Qué ejercicios ver' })).getAllByRole('button');
const activa = () => pestanas().filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent);
const verGrupo = (g) => { click(pestanas()[2]); click(item(g)); };
const buscar = (v) => fireEvent.change(screen.getByRole('textbox', { name: 'Buscar ejercicio' }), { target: { value: v } });

describe('lógica', () => {
  it('recientes: 4 semanas, del más nuevo al más antiguo, sin repetir el mismo escrito distinto', () => {
    expect(recientesDe(HISTORIA, nombresDelSelector([]), AHORA)).toEqual(['Sentadilla', 'Press Banca', 'Peso Muerto']);
    expect(recientesDe([ses(5, 'Press Banca'), ses(1, 'SENTADILLA')], nombresDelSelector([]), AHORA)).toEqual(['Sentadilla', 'Press Banca']);
  });
  it('sin nada en 4 semanas: los últimos 20 distintos; lo que ya no está en la lista no cuenta', () => {
    const lista = nombresDelSelector([]);
    const viejas = lista.slice(0, 30).map((n, i) => ses(40 + i, n));
    expect(recientesDe(viejas, lista, AHORA)).toEqual(lista.slice(0, 20));
    expect(recientesDe([ses(1, 'Uno Que Se Eliminó'), ses(90, 'Press Banca')], lista, AHORA)).toEqual(['Press Banca']);
    for (const nada of [[], undefined, null, [{ exercises: [{ name: 'Press Banca' }] }]]) expect(recientesDe(nada, lista, AHORA)).toEqual([]);
  });
  it('búsqueda: primero los que empiezan con lo escrito, sin tildes', () => {
    expect(empiezanPrimero(['Aperturas en Máquina', 'Máquina Inventada'], 'maquina')).toEqual(['Máquina Inventada', 'Aperturas en Máquina']);
  });
  it('se eliminan solo los propios, con todas sus escrituras', () => {
    expect(propiosIguales('Remo Inventado', ['Remo Inventado', 'remo inventado', 'Otro'])).toEqual(['Remo Inventado', 'remo inventado']);
    expect(propiosIguales('Sentadilla', ['Sentadilla'])).toEqual([]); // el catálogo lo seguiría mostrando
  });
  it('familia de una sola variante: fila sola', () => {
    const lista = nombresDelSelector(PROPIOS); const f = familiasDe(lista);
    const g = porFamilia(lista, f, tamanosDe(f));
    expect(esFilaSola(g.find((x) => x.label === 'Remo Inventado'))).toBe(true); expect(esFilaSola(g.find((x) => x.label === 'Sentadilla'))).toBe(false);
  });
  it('la metadata leída con índice ve cada escritura, venga de donde venga, y no se puede alterar desde fuera', () => {
    saveExerciseMeta('Remo Inventado', { equipment: 'cable' });
    getExerciseMeta('remo inventado').equipment = 'otra cosa';
    expect(getExerciseMeta('REMO INVENTADO').equipment).toBe('cable');
    localStorage.setItem('ironCmdrExMeta', JSON.stringify({ 'Remo Inventado': { equipment: 'smith' } })); expect(getExerciseMeta('Remo Inventado').equipment).toBe('smith');
    localStorage.setItem('ironCmdrExMeta', '{roto'); expect(getExerciseMeta('Remo Inventado')).toEqual({});
    localStorage.clear(); expect(getExerciseMeta('Remo Inventado')).toEqual({});
  });
  it('los ocho dibujos son los del plan', () => {
    expect(Object.keys(DIBUJOS)).toEqual(['pecho', 'espalda', 'piernas', 'hombros', 'brazos', 'core', 'cardio', 'sin-grupo']);
    expect(readFileSync('src/components/icons/musculos.svg', 'utf8')).toBe(readFileSync('docs/design/zona9-selector/musculos.svg', 'utf8'));
  });
});

describe('pestañas y listas', () => {
  it('abre en Recientes, sin tomar el foco del buscador; dibujo, implemento y grupo en texto', () => {
    montar();
    expect(activa()).toEqual(['Recientes']); expect(nombres()).toEqual(['Sentadilla', 'Press Banca', 'Peso Muerto']);
    expect(document.activeElement.tagName).not.toBe('INPUT');
    expect(fila('Sentadilla').textContent).toContain('SentadillaBarra, Piernas');
    expect(fila('Sentadilla').querySelector('[data-musculo]').dataset.musculo).toBe('piernas');
    expect(fila('Sentadilla').querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });
  it('sin historial abre en Todos; sin recientes, los de antes', () => {
    montar({ history: [] }); expect(activa()).toEqual(['Todos']); expect(screen.getAllByTestId('familia').length).toBeGreaterThan(5);
    click(boton('Recientes')); expect(screen.getByText('Sin recientes')).toBeTruthy(); cleanup();
    montar({ history: [ses(60, 'Press Militar')] }); expect(activa()).toEqual(['Recientes']); expect(nombres()).toEqual(['Press Militar']);
  });
  it('sin favoritos lo dice; marcados antes, siguen', () => {
    montar(); click(boton('Favoritos')); expect(screen.getByText('Sin favoritos')).toBeTruthy(); cleanup();
    saveExerciseMeta('Peso Muerto', { favorite: true });
    montar(); click(boton('Favoritos')); expect(nombres()).toEqual(['Peso Muerto']); expect(within(fila('Peso Muerto')).getByTestId('corazon')).toBeTruthy();
  });
  it('el menú de grupos: ocho opciones; al elegir, la pestaña dice el grupo; al volver a abrir parte en Todos', () => {
    montar();
    expect(menu()).toBeNull(); click(pestanas()[2]);
    expect(within(menu()).getAllByRole('menuitemradio').map((b) => b.textContent)).toEqual(['Todos', 'Pecho', 'Espalda', 'Piernas', 'Hombros', 'Brazos', 'Core', 'Cardio']);
    expect(activa()).toEqual(['Recientes']); // abrir el menú no cambia la lista
    click(item('Piernas')); expect(menu()).toBeNull(); expect(activa()).toEqual(['Piernas']);
    expect(screen.getAllByTestId('familia').map((f) => f.textContent)).toContainEqual(expect.stringMatching(/^Sentadilla\d+ variantes$/));
    verGrupo('Cardio'); expect(filas().length + screen.queryAllByTestId('familia').length).toBeGreaterThan(0);
    cleanup(); montar(); expect(pestanas()[2].textContent).toBe('Todos');
  });
  it('una familia se despliega sin elegir; sus variantes van sin dibujo', () => {
    const p = montar(); verGrupo('Piernas');
    const familia = screen.getAllByTestId('familia').find((f) => /^Sentadilla/.test(f.textContent));
    click(familia); expect(familia.getAttribute('aria-expanded')).toBe('true');
    expect(fila('Sentadilla Frontal').querySelector('[data-musculo]')).toBeNull();
    click(familia); expect(fila('Sentadilla Frontal')).toBeUndefined(); expect(p.onSelect).not.toHaveBeenCalled();
  });
  it('propio sin grupo: fila sola en Todos, cuerpo sin nada encendido, sin implemento, y en ningún grupo', () => {
    montar(); verGrupo('Todos');
    const f = fila('Sin Grupo Inventado');
    expect(f.querySelector('[data-musculo]').dataset.musculo).toBe('sin-grupo'); expect(f.textContent).toBe('Sin Grupo Inventado⋯');
    for (const g of ['Pecho', 'Espalda', 'Piernas', 'Hombros', 'Brazos', 'Core', 'Cardio']) { verGrupo(g); expect(fila('Sin Grupo Inventado')).toBeUndefined(); }
  });
  it('un nombre largo se ve entero', () => {
    const largo = 'Remo sentado a una mano con agarre neutro, pausa larga y pecho apoyado';
    montar({ customExercises: [largo] }); buscar('remo sentado');
    expect(fila(largo).querySelector('.font-medium').className).toContain('break-words'); expect(fila(largo).innerHTML).not.toMatch(/truncate|line-clamp/);
  });
});

describe('buscar', () => {
  it('sin tildes, por nombre y familia, en filas planas y sin pestañas; borrar vuelve a donde se estaba', () => {
    montar(); verGrupo('Piernas');
    buscar('BULGARA'); expect(screen.queryByRole('group', { name: 'Qué ejercicios ver' })).toBeNull(); expect(screen.queryByTestId('familia')).toBeNull();
    expect(nombres().some((n) => /Búlgara/.test(n))).toBe(true);
    buscar('split squat'); expect(nombres().some((n) => /Búlgara/.test(n))).toBe(true);
    expect(filas()[0].querySelector('[data-musculo]')).toBeTruthy();
    buscar(''); expect(activa()).toEqual(['Piernas']);
    buscar('   '); expect(activa()).toEqual(['Piernas']);
  });
  it('sin resultados ofrece crear con ese nombre; si ya existe, no', async () => {
    montar(); buscar('Zancada Inventada');
    expect(screen.getByText('Sin resultados')).toBeTruthy();
    click(boton('+ Crear «Zancada Inventada»'));
    expect(screen.getByRole('textbox', { name: 'Nombre' }).value).toBe('Zancada Inventada');
    cleanup(); montar(); buscar('remo'); expect(boton('+ Crear «remo»')).toBeTruthy();
    buscar('  rémo   INVENTADO '); expect(nombres()).toEqual(['Remo Inventado']); expect(screen.queryByRole('button', { name: /^\+ Crear «/ })).toBeNull();
  });
});

describe('elegir', () => {
  it('entrega nombre e implemento, los mismos de siempre', () => {
    const p = montar({ history: [ses(1, { name: 'Sentadilla', equipment: 'smith', sets: [] })] });
    elegir('Sentadilla'); expect(p.onSelect.mock.calls).toEqual([['Sentadilla', 'smith']]);
    expect(defaultImplement('Sentadilla', [])).toBe('barbell'); expect(p.onClose).not.toHaveBeenCalled();
  });
  it('un toque doble elige una sola vez, también en otra fila', () => {
    const p = montar(); elegir('Sentadilla'); elegir('Sentadilla'); elegir('Press Banca');
    expect(p.onSelect).toHaveBeenCalledTimes(1);
  });
  it('el segundo toque no llega a lo que queda debajo; uno en otro sitio, o después, sí', () => {
    vi.useFakeTimers();
    montar(); const debajo = vi.fn(); const b = document.createElement('button'); b.onclick = debajo; document.body.append(b);
    fireEvent.click(within(fila('Sentadilla')).getAllByRole('button')[0], { detail: 1, clientX: 100, clientY: 200 });
    fireEvent.click(b, { detail: 2, clientX: 104, clientY: 203 }); expect(debajo).not.toHaveBeenCalled();
    fireEvent.click(b, { detail: 1, clientX: 100, clientY: 400 }); expect(debajo).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(400); });
    fireEvent.click(b, { detail: 1, clientX: 100, clientY: 200 }); expect(debajo).toHaveBeenCalledTimes(2); b.remove();
  });
  it('desplazar o mantener apretado no elige, ni abre, ni marca', () => {
    vi.useFakeTimers();
    const p = montar(); const antes = JSON.stringify(localStorage);
    const f = within(fila('Sentadilla')).getAllByRole('button')[0];
    fireEvent.touchStart(f); fireEvent.touchMove(f); fireEvent.scroll(screen.getByTestId('lista')); fireEvent.touchEnd(f);
    fireEvent.touchStart(f); fireEvent.mouseDown(f); act(() => { vi.advanceTimersByTime(3000); });
    expect(p.onSelect).not.toHaveBeenCalled(); expect(menu()).toBeNull(); expect(screen.queryByText(/^Editar/)).toBeNull(); expect(JSON.stringify(localStorage)).toBe(antes);
  });
});

describe('⋯', () => {
  it('Favorito marca y desmarca `favorite`; no toca la estrella de Progreso ni elige', () => {
    setTracked1RM('Sentadilla', false);
    const p = montar();
    opciones('Sentadilla'); expect(within(menu()).getAllByRole('menuitem').map((b) => b.textContent)).toEqual(['Favorito', 'Editar']);
    click(item('Favorito')); expect(menu()).toBeNull(); expect(isFavorite('Sentadilla')).toBe(true); expect(within(fila('Sentadilla')).getByTestId('corazon')).toBeTruthy();
    expect(getTracked1RM('Sentadilla')).toBe(false); expect(getTracked1RM('Press Banca')).toBeUndefined();
    opciones('Sentadilla'); click(item('Quitar de favoritos')); expect(isFavorite('Sentadilla')).toBe(false); expect(screen.queryByTestId('corazon')).toBeNull();
    expect(p.onSelect).not.toHaveBeenCalled();
  });
  it('Editar abre el formulario, con lo de ese ejercicio', () => {
    montar(); opciones('Sentadilla'); click(item('Editar'));
    expect(screen.getByRole('dialog', { name: 'Editar Sentadilla' })).toBeTruthy(); expect(menu()).toBeNull();
  });
  it('Eliminar, solo en los propios: pregunta, y al aceptar se conservan sesiones, plantillas y datos', async () => {
    await Promise.all([db.history.clear(), db.routines.clear(), db.customExercises.clear()]);
    await addCustomExercise('Remo Inventado'); await db.history.add(ses(3, 'Remo Inventado')); await db.routines.add({ routineId: 'r1', name: 'A', exercises: [{ name: 'Remo Inventado', sets: [] }] });
    saveExerciseMeta('Remo Inventado', { equipment: 'cable', favorite: true });
    const foto = async () => JSON.stringify([await db.history.toArray(), await db.routines.toArray(), localStorage.getItem('ironCmdrExMeta')]);
    const antes = await foto(); const borrar = vi.fn(removeCustomExercise);
    montar({ history: await db.history.toArray(), removeCustomExercise: borrar });
    opciones('Remo Inventado'); click(item('Eliminar'));
    await screen.findByTestId('confirm-dialog');
    expect(screen.getByTestId('confirm-message').textContent).toBe('Sale del selector. Las sesiones y las plantillas que lo usan se conservan.');
    click(boton('Cancelar')); await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull()); expect(borrar).not.toHaveBeenCalled();
    opciones('Remo Inventado'); click(item('Eliminar')); await screen.findByTestId('confirm-dialog'); click(boton('Eliminar'));
    await waitFor(async () => expect(await db.customExercises.count()).toBe(0));
    expect(borrar.mock.calls).toEqual([['Remo Inventado']]); expect(await foto()).toBe(antes);
  });
  it('el menú va fuera de la lista, y en la última fila se abre hacia arriba', () => {
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      const r = (top, bottom) => ({ top, bottom, left: 0, right: 360, height: bottom - top, width: 360 });
      return this.getAttribute('aria-label') === 'Opciones de Peso Muerto' ? r(590, 634) : this.getAttribute('aria-label') === 'Opciones de Sentadilla' ? r(180, 224) : r(0, 640);
    });
    const alto = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight');
    Object.defineProperty(Element.prototype, 'scrollHeight', { configurable: true, get: () => 104 });
    try {
      montar(); opciones('Sentadilla'); expect(menu().style.top).toBe('224px'); expect(screen.getByTestId('lista').contains(menu())).toBe(false);
      click(screen.getByTestId('velo')); expect(menu()).toBeNull();
      opciones('Peso Muerto'); expect(menu().style.top).toBe('486px');
    } finally { rect.mockRestore(); Object.defineProperty(Element.prototype, 'scrollHeight', alto); }
  });
});

describe('crear', () => {
  it('crear agrega el propio y lo elige, con su implemento', async () => {
    const p = montar(); buscar('Zancada Inventada'); click(boton('+ Crear «Zancada Inventada»'));
    click(boton('Piernas')); click(boton('Mancuernas')); const guardar = boton('CREAR');
    await act(() => new Promise((r) => setTimeout(r, 350)));
    click(guardar); click(guardar);
    await waitFor(() => expect(p.onSelect).toHaveBeenCalledTimes(1));
    expect(p.addCustomExercise.mock.calls).toEqual([['Zancada Inventada']]); expect(p.onSelect.mock.calls[0]).toEqual(['Zancada Inventada', 'dumbbell']);
  });
});

describe('solo elegir', () => {
  it('sin crear, sin ⋯; los corazones se ven y no se tocan; elegir no escribe nada', () => {
    saveExerciseMeta('Sentadilla', { favorite: true });
    const escribir = vi.spyOn(Storage.prototype, 'setItem');
    const p = montar({ pickOnly: true });
    const limpio = () => { expect(screen.queryByRole('button', { name: /Crear/ })).toBeNull(); expect(screen.queryByRole('button', { name: /^Opciones/ })).toBeNull(); };
    limpio(); expect(within(fila('Sentadilla')).getByTestId('corazon').closest('button')).toBe(within(fila('Sentadilla')).getByRole('button'));
    verGrupo('Espalda'); limpio(); click(boton('Favoritos')); limpio(); buscar('zzz inexistente'); limpio(); expect(screen.getByText('Sin resultados')).toBeTruthy();
    buscar('Remo Inventado'); limpio(); elegir('Remo Inventado');
    expect(p.onSelect.mock.calls[0][0]).toBe('Remo Inventado'); expect(escribir).not.toHaveBeenCalled(); escribir.mockRestore();
    expect(p.addCustomExercise).not.toHaveBeenCalled(); expect(p.removeCustomExercise).not.toHaveBeenCalled();
  });
});

describe('«atrás», Escape y teclado', () => {
  it.each(['atras', 'escape'])('%s cierra primero el menú y después el selector', async (como) => {
    const cw = instalarCloseWatcher();
    try {
      const p = montar();
      opciones('Sentadilla'); await cw[como](); expect(menu()).toBeNull(); expect(p.onClose).not.toHaveBeenCalled();
      click(pestanas()[2]); await cw[como](); expect(menu()).toBeNull(); expect(p.onClose).not.toHaveBeenCalled();
      await cw[como](); expect(p.onClose).toHaveBeenCalledTimes(1);
    } finally { cleanup(); cw.quitar(); }
  });
  it('sin CloseWatcher, Escape hace lo mismo y no llega a lo de debajo; con el formulario abierto cierra solo el formulario', async () => {
    const debajo = vi.fn(); document.addEventListener('keydown', debajo);
    const p = montar(); const esc = () => fireEvent.keyDown(document.body, { key: 'Escape' });
    opciones('Sentadilla'); esc(); expect(menu()).toBeNull(); expect(p.onClose).not.toHaveBeenCalled();
    click(boton('+ Crear')); expect(screen.getByRole('dialog', { name: 'Nuevo ejercicio' })).toBeTruthy(); debajo.mockClear();
    esc(); await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nuevo ejercicio' })).toBeNull()); expect(p.onClose).not.toHaveBeenCalled(); debajo.mockClear();
    esc(); expect(p.onClose).toHaveBeenCalledTimes(1); expect(debajo).not.toHaveBeenCalled(); document.removeEventListener('keydown', debajo);
  });
  it('con el teclado del celular abierto ocupa solo la parte visible', () => {
    const vv = Object.assign(new EventTarget(), { height: 640, offsetTop: 0 });
    const previo = window.visualViewport; Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
    try {
      montar(); vv.height = 360; vv.offsetTop = 12; act(() => { vv.dispatchEvent(new Event('resize')); });
      const s = screen.getByTestId('selector').style; expect([s.top, s.height]).toEqual(['12px', '360px']);
    } finally { cleanup(); Object.defineProperty(window, 'visualViewport', { value: previo, configurable: true }); }
  });
});
