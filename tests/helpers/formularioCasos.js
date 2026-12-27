// Casos de crear y editar un ejercicio, escritos como pasos, y cómo se dan en cada formulario. Datos inventados.
// Lo que queda guardado (metadata y base) tiene que ser idéntico con los dos: ver formularioEjercicio.test.js.
import { vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, within, act, cleanup, waitFor } from '@testing-library/react';
import { ConfirmProvider } from '../../src/components/ui/ConfirmDialog.jsx';
import { db } from '../../src/db/database.js';
import { nombresDelSelector } from '../../src/utils/selectorEjercicios.js';
import { useSessionStore } from '../../src/stores/sessionStore.js';

export const AHORA = new Date('2026-12-20T12:00:00Z');
const manual = (valor) => ({ muscleGroup: valor, muscleGroupOverride: true, muscleGroupAssignedAt: '2026-01-01T00:00:00.000Z', muscleGroupAssignedBy: 'user-manual' });
export const PROPIOS = ['Zancada Inventada', 'Zancada Inventada Lateral', 'Zancada Inventada Atrás', 'Curl Inventado', 'Remo Inventado', 'Vieja Marca', 'VIEJA  marca'];
export const META = {
  'Zancada Inventada': { ...manual('legs'), equipment: 'dumbbell', isCustom: true, updatedAt: 1 },
  'Zancada Inventada Lateral': { ...manual('legs'), family: 'Zancada Inventada', equipment: 'kettlebell', unilateral: ['kettlebell'], updatedAt: 2 },
  'Zancada Inventada Atrás': { ...manual('legs'), family: 'Zancada Inventada', equipment: 'barbell', favorite: true, updatedAt: 3 },
  'Curl Inventado': { ...manual('arms'), equipment: 'cable', bilateral: false, movementPattern: 'pull', stability: 2, cnsLoad: 1, injuryRisk: 1, enjoyment: 3, feelConnection: 3, notes: 'Nota inventada', defaultTag: 'hypertrophy', tracked1RM: true, updatedAt: 4 },
  'Remo Inventado': { ...manual('back'), family: 'Remo', equipment: 'cable', favorite: true, updatedAt: 5 },
  'Vieja Marca': { muscleGroup: 'core', updatedAt: 6 }, 'VIEJA  marca': { equipment: 'band', unilateral: ['band'], updatedAt: 7 },
  'Ejercicio Eliminado': { ...manual('chest'), equipment: 'machine', unilateral: ['machine'], favorite: true, updatedAt: 8 },
  Sentadilla: { favorite: true, tracked1RM: true, updatedAt: 9 },
  'Remo Mancuerna': { unilateral: false, updatedAt: 10 },
};
const ex = (name) => ({ name, sets: [{ type: 'normal', weight: 40, reps: 8 }] });

// [nombre, ejercicio que se edita (null: crear), pasos]. Cada paso: [acción, ...datos].
export const CASOS = [
  ['crear solo', null, [['nombre', '  Cruce Inventado '], ['musculo', 'Pecho'], ['implemento', 'cable'], ['guardar']]],
  ['crear, músculo «Otro»', null, [['nombre', 'Cruce Inventado'], ['musculo', 'Otro'], ['implemento', 'band'], ['guardar']]],
  ['crear en una familia de la tabla, un lado a la vez', null, [['nombre', 'Remo con cable bajo'], ['familia', 'Remo'], ['implemento', 'cable'], ['unLado', 'cable'], ['guardar']]],
  ['crear con la familia propuesta', null, [['nombre', 'Remo con cable bajo'], ['propuesta', 'Remo'], ['implemento', 'cable'], ['guardar']]],
  ['crear en una familia propia', null, [['nombre', 'Subida Inventada'], ['familia', 'Zancada Inventada'], ['implemento', 'barbell'], ['guardar']]],
  ['crear con una familia nueva', null, [['nombre', 'Subida Inventada'], ['musculo', 'Piernas'], ['familiaNueva', 'Subidas'], ['implemento', 'machine'], ['guardar']]],
  ['crear: elegir familia y volver a ninguna', null, [['nombre', 'Subida Inventada'], ['familia', 'Remo'], ['ninguna'], ['implemento', 'machine'], ['guardar']]],
  ['crear: músculo elegido y después familia', null, [['nombre', 'Subida Inventada'], ['musculo', 'Core'], ['familia', 'Press Banca'], ['implemento', 'machine'], ['guardar']]],
  ['crear parecido a otro: «no, es otro»', null, [['nombre', 'Curl Inventado Alto'], ['esperar'], ['esOtro'], ['implemento', 'cable'], ['guardar']]],
  ['crear parecido a otro: usar ese', null, [['nombre', 'Curl Inventado Alto'], ['esperar'], ['usarEse']]],
  ['crear uno que ya existe: usar ese', null, [['nombre', 'curl  INVENTÁDO'], ['esperar'], ['usarEse']]],
  ['crear de nuevo uno eliminado, con sus datos viejos', null, [['nombre', 'Ejercicio Eliminado'], ['musculo', 'Espalda'], ['implemento', 'machine'], ['guardar']]],
  ['catálogo: guardar sin cambiar nada', 'Catálogo Inventado', [['musculo', 'Core'], ['guardar']]],
  ['catálogo: familia, implemento y un lado', 'Catálogo Inventado', [['familia', 'Remo'], ['implemento', 'dumbbell'], ['unLado', 'dumbbell'], ['guardar']]],
  ['catálogo: a una familia propia', 'Catálogo Inventado', [['familia', 'Zancada Inventada'], ['implemento', 'smith'], ['guardar']]],
  ['tabla: guardar sin cambiar nada', 'Sentadilla', [['guardar']]],
  ['tabla: a otra familia de la tabla', 'Sentadilla', [['familia', 'Prensa'], ['guardar']]],
  ['tabla: a una familia propia, y cambia el músculo de todas', 'Sentadilla', [['familia', 'Zancada Inventada'], ['musculo', 'Core'], ['guardar']]],
  ['tabla: a una familia nueva', 'Sentadilla', [['familiaNueva', 'Mis Sentadillas'], ['musculo', 'Piernas'], ['guardar']]],
  ['tabla: un lado con varios', 'Curl de Bíceps', [['unLado', 'dumbbell'], ['unLado', 'cable'], ['guardar']]],
  ['tabla: un lado, volver a lo de la tabla', 'Remo Mancuerna', [['unLado', 'dumbbell'], ['guardar']]],
  ['propio: guardar sin cambiar nada', 'Curl Inventado', [['guardar']]],
  ['propio: implemento y un lado', 'Curl Inventado', [['implemento', 'dumbbell'], ['unLado', 'dumbbell'], ['guardar']]],
  ['propio: deja de ser de un lado', 'Zancada Inventada Lateral', [['unLado', 'kettlebell'], ['guardar']]],
  ['propio: músculo de toda la familia', 'Zancada Inventada', [['musculo', 'Core'], ['guardar']]],
  ['propio: de una familia a ninguna', 'Zancada Inventada Atrás', [['ninguna'], ['guardar']]],
  ['propio: de la tabla a una propia', 'Remo Inventado', [['familia', 'Zancada Inventada'], ['guardar']]],
  ['propio con dos escrituras', 'Vieja Marca', [['implemento', 'machine'], ['guardar']]],
  ['renombrar', 'Curl Inventado', [['nombre', ' Curl Nuevo '], ['guardar'], ['preview'], ['confirmar']]],
  ['renombrar cambiando familia, músculo, implemento y un lado', 'Zancada Inventada Lateral', [['nombre', 'Desplante'], ['familia', 'Remo'], ['implemento', 'dumbbell'], ['unLado', 'dumbbell'], ['guardar'], ['preview'], ['confirmar']]],
  ['renombrar: solo cómo se escribe', 'Curl Inventado', [['nombre', 'CURL inventado'], ['guardar'], ['preview'], ['confirmar']]],
  ['unir con otro propio', 'Remo Inventado', [['nombre', 'Curl Inventado'], ['guardar'], ['preview'], ['confirmar']]],
  ['renombrar a uno del catálogo', 'Curl Inventado', [['nombre', 'Sentadilla'], ['guardar'], ['preview'], ['confirmar']]],
  ['renombrar y cancelar', 'Zancada Inventada', [['nombre', 'Desplante'], ['musculo', 'Core'], ['implemento', 'smith'], ['guardar'], ['preview'], ['cancelar']]],
  ['renombrar uno que está en la sesión activa', 'Curl Inventado', [['nombre', 'Curl Nuevo'], ['implemento', 'smith'], ['guardar'], ['esperar']], { sesion: 'Curl Inventado' }],
];

const click = (el) => fireEvent.click(el);
const boton = (name) => screen.getByRole('button', { name });
const VIEJAS = { barbell: 'Barra', dumbbell: 'Mancuernas', bodyweight: 'Peso Corporal', machine: 'Máquina', cable: 'Polea', smith: 'Smith', kettlebell: 'Kettlebell', landmine: 'Landmine', band: 'Banda elástica' };
const abrirVieja = (texto) => { click(screen.getByTestId('family-picker')); if (texto) fireEvent.change(screen.getByPlaceholderText('Buscar familia...'), { target: { value: texto } }); };
export const VIEJO = {
  nombre: (v) => fireEvent.change(screen.getByPlaceholderText(/Remo con Cable/), { target: { value: v } }),
  familia: (f) => { abrirVieja(); click(screen.getAllByRole('button').find((b) => b.textContent.startsWith(`▸ ${f} (existente`))); },
  familiaNueva: (f) => { abrirVieja(f); click(screen.getAllByRole('button').findLast((b) => b.textContent.trim() === `▸ Nueva familia: ${f}`)); },
  ninguna: () => { abrirVieja(); click(screen.getAllByRole('button').find((b) => b.textContent.startsWith('▸ Nueva familia:'))); },
  propuesta: (f) => VIEJO.familia(f),
  musculo: (m) => click(boton(m)),
  implemento: (i) => click(screen.getAllByRole('button', { name: VIEJAS[i] })[0]),
  unLado: (i) => click(within(screen.getByTestId('unilateral-row')).getByRole('button', { name: VIEJAS[i] })),
  esOtro: () => click(boton('No, es otro')),
  usarEse: () => click(screen.queryByRole('button', { name: 'Usar este' }) ?? boton('Usar existente')),
  guardar: () => click(boton(/^(Crear|Guardar|Continuar)$/)),
  preview: () => screen.findByText('Confirmar renombrado', { selector: 'h2' }),
  confirmar: () => click(boton('Confirmar renombrado')),
  cancelar: () => click(boton('Cancelar')),
};
const NUEVAS = { ...VIEJAS, bodyweight: 'Peso corporal', band: 'Banda' };
const hoja = () => within(screen.getByRole('dialog', { name: 'Familia' }));
const abrirNueva = () => click(screen.queryByRole('button', { name: 'Elegir otra familia' }) ?? screen.getByTestId('familia-fila'));
const opcion = (f) => hoja().getAllByTestId('opcion-familia').find((b) => b.querySelector('.font-medium').textContent === f);
export const NUEVO = {
  nombre: (v) => fireEvent.change(screen.getByRole('textbox', { name: 'Nombre' }), { target: { value: v } }),
  familia: (f) => { abrirNueva(); click(opcion(f)); },
  familiaNueva: (f) => { abrirNueva(); fireEvent.change(hoja().getByRole('textbox'), { target: { value: f } }); click(hoja().getByRole('button', { name: `Nueva familia «${f}»` })); },
  ninguna: () => { abrirNueva(); click(opcion('Ninguna')); },
  propuesta: (f) => click(boton(`Familia propuesta: ${f}`)),
  musculo: (m) => click(boton(m)),
  implemento: (i) => click(within(screen.getByRole('group', { name: 'Implemento' })).getByRole('button', { name: NUEVAS[i] })),
  unLado: (i) => { const fila = screen.queryByRole('group', { name: 'Un lado a la vez con' }); click(fila ? within(fila).getByRole('button', { name: NUEVAS[i] }) : screen.getByRole('switch')); },
  esOtro: () => click(boton('No, es otro')),
  usarEse: () => click(boton(/^(Usar ese|Sí, usar ese)$/)),
  guardar: () => click(boton(/^(CREAR|GUARDAR)$/)),
  preview: () => screen.findByText('CAMBIAR NOMBRE'),
  confirmar: () => click(boton(/^(CAMBIAR|UNIR)$/)),
  cancelar: () => click(boton('CANCELAR')),
};

export const sembrar = async ({ sesion } = {}) => {
  await Promise.all(db.tables.map((t) => t.clear()));
  localStorage.clear(); localStorage.setItem('ironCmdrExMeta', JSON.stringify(META));
  useSessionStore.setState({ session: sesion ? { id: 's', exercises: [ex(sesion)] } : null });
  await db.customExercises.bulkAdd(PROPIOS.map((name, i) => ({ _id: i + 1, name })));
  await db.history.bulkAdd([['Curl Inventado', 'Sentadilla'], ['Remo Inventado', 'Curl Inventado'], ['Zancada Inventada', 'Zancada Inventada Lateral']].map((n, i) => ({ _id: i + 1, historyId: `h${i}`, completedAt: `2026-12-0${i + 1}T10:00:00.000Z`, exercises: n.map(ex) })));
  await db.routines.bulkAdd([['Curl Inventado'], ['Remo Inventado', 'Zancada Inventada Lateral']].map((n, i) => ({ _id: i + 1, routineId: `r${i}`, name: `Plantilla ${i}`, exercises: n.map(ex) })));
};
// Todo lo guardado. Los números automáticos se sacan: crecen de una corrida a otra.
export const guardado = async () => {
  const base = {};
  for (const t of db.tables.filter((x) => x.name !== 'logs')) base[t.name] = (await t.toArray()).map(({ id, ...r }) => (t.name === 'backups' ? r : { id, ...r }));
  base.customExercises = base.customExercises.map((r) => r.name).sort();
  return JSON.parse(JSON.stringify({ metadata: JSON.parse(localStorage.getItem('ironCmdrExMeta')), almacen: Object.keys(localStorage).sort(), base }));
};
export const NOMBRES = () => [...nombresDelSelector(PROPIOS), 'Catálogo Inventado'];
export const montar = (Formulario, editar, extra = {}) => {
  const p = { existingName: editar ?? undefined, allExerciseNames: NOMBRES(), customExerciseNames: PROPIOS, onSave: vi.fn(), onClose: vi.fn(), ...extra };
  render(h(ConfirmProvider, null, h(Formulario, p)));
  return p;
};
const espera = (ms) => act(() => new Promise((r) => setTimeout(r, ms)));

/** Da los pasos de un caso y devuelve lo que quedó. `mirar`, tras cada paso. */
export const correr = async (Formulario, manos, [, editar, pasos, opciones], mirar = () => {}) => {
  await sembrar(opciones);
  const p = montar(Formulario, editar);
  await espera(0); mirar();
  for (const [accion, ...datos] of pasos) {
    if (accion === 'esperar') await espera(330); else await manos[accion](...datos);
    await espera(0); mirar();
  }
  if (pasos.at(-1)[0] === 'confirmar') await waitFor(() => { if (!p.onSave.mock.calls.length) throw new Error('no terminó'); }, { timeout: 3000 });
  await espera(0);
  const queda = { ...(await guardado()), entrega: p.onSave.mock.calls, cierra: p.onClose.mock.calls.length };
  cleanup(); useSessionStore.setState({ session: null });
  return JSON.parse(JSON.stringify(queda));
};
