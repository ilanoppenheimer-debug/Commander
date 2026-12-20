// @vitest-environment jsdom
// Hoja «Implemento, descanso y tipo» (vista nueva): implemento, tipo, medición y compañero son CHIPS de un toque (sin <select> ni selectores aparte).
// Mismas escrituras de metadata por el hook; elegido = borde blanco (aria-pressed).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { screen, within, cleanup } from '@testing-library/react';
import { boot, T0 } from './helpers/activeSessionHarness.js';
import { EQUIPMENT_TYPES } from '../src/constants/gymConstants.js';
import { offeredImplements } from '../src/utils/exerciseVariant.js';

const st = (id, extra = {}) => ({ id, type: 'normal', weight: '', reps: '', rpe: '', completed: false, ...extra });
const routine = (name = 'Sentadilla', equipment = 'barbell') => ({ id: null, name: 'X', exercises: [{ id: 'e1', name, equipment, restSeconds: 90, sets: [st('s1', { weight: '60', reps: '5' })] }] });
let m;
beforeAll(async () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); m = await import('../src/constants/exerciseMetadata.js'); });
afterAll(() => { vi.useRealTimers(); });
afterEach(async () => {
  const { useSessionStore, cancelPendingSessionPersist } = await import('../src/stores/sessionStore.js');
  cancelPendingSessionPersist(); useSessionStore.setState({ session: null }); cleanup();
});
const open = async (a) => { await a.click(screen.getByLabelText('Más opciones')); await a.clickText('Implemento, descanso y tipo'); return screen.getByRole('dialog', { name: 'Implemento, descanso y tipo' }); };
const group = (sheet, name) => within(sheet).getByRole('group', { name });
const labels = (g) => within(g).getAllByRole('button').map((b) => b.textContent);
const pressed = (g) => within(g).getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent);
const eq = async () => (await import('../src/stores/sessionStore.js')).useSessionStore.getState().session.exercises[0].equipment;

describe('chips de la hoja', () => {
  it('sin selectores: ni <select> ni hojas aparte; las filas son Implemento, Descanso, Tipo, Medición', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    const sheet = await open(a);
    expect(sheet.querySelector('select')).toBeNull();
    ['Implemento', 'Tipo', 'Medición'].forEach((n) => expect(group(sheet, n)).toBeTruthy());
    expect(within(sheet).queryByRole('group', { name: 'Compañero' })).toBeNull(); // solo con medición = tiempo
    a.stop();
  }, 60000);

  it('Implemento: solo los que la variante ofrece (offeredImplements), el actual marcado; un toque lo cambia con updateExercise', async () => {
    const a = await boot({ routine: routine('Press Militar', 'barbell'), view: 'new' });
    const sheet = await open(a);
    const offered = offeredImplements('Press Militar', []);
    const expected = EQUIPMENT_TYPES.filter((e) => offered.includes(e.id)).map((e) => e.label);
    expect(offered.length).toBeGreaterThan(0); expect(labels(group(sheet, 'Implemento'))).toEqual(expected);
    expect(pressed(group(sheet, 'Implemento'))).toEqual(['Barra']);
    const other = EQUIPMENT_TYPES.find((e) => offered.includes(e.id) && e.id !== 'barbell');
    if (other) { await a.click(within(group(sheet, 'Implemento')).getByRole('button', { name: other.label })); expect(await eq()).toBe(other.id); expect(pressed(group(sheet, 'Implemento'))).toEqual([other.label]); }
    a.stop();
  }, 60000);

  it('Implemento: una variante que ofrece pocos no lista los demás (mismo criterio que fitImplement)', async () => {
    const a = await boot({ routine: routine('Sentadilla', 'barbell'), view: 'new' });
    const sheet = await open(a);
    const offered = offeredImplements('Sentadilla', []);
    expect(labels(group(sheet, 'Implemento')).length).toBe(offered.length); expect(offered.length).toBeLessThan(EQUIPMENT_TYPES.length);
    a.stop();
  }, 60000);

  it('Implemento: una variante que no ofrece ninguno (ni historial) deja elegir cualquiera', async () => {
    expect(offeredImplements('Tibial Anterior', [])).toEqual([]);
    const a = await boot({ routine: routine('Tibial Anterior', 'bodyweight'), view: 'new' });
    const sheet = await open(a);
    expect(labels(group(sheet, 'Implemento'))).toEqual(EQUIPMENT_TYPES.map((e) => e.label));
    a.stop();
  }, 60000);

  it('Tipo: cinco chips en orden; un toque lo escribe (setExerciseTag); tocar el activo lo deja sin tipo', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    const sheet = await open(a);
    expect(labels(group(sheet, 'Tipo'))).toEqual(['Principal', 'Secundario', 'Accesorio', 'Aislamiento', 'Acondicionamiento']);
    expect(pressed(group(sheet, 'Tipo'))).toEqual([]);
    await a.click(within(group(sheet, 'Tipo')).getByRole('button', { name: 'Accesorio' }));
    expect(m.getExerciseMeta('Sentadilla')).toMatchObject({ defaultTag: 'accessory', tagOverride: true, tagAssignedBy: 'user-manual' });
    expect(pressed(group(sheet, 'Tipo'))).toEqual(['Accesorio']);
    await a.click(within(group(sheet, 'Tipo')).getByRole('button', { name: 'Aislamiento' }));
    expect(m.getExerciseMeta('Sentadilla').defaultTag).toBe('isolation'); expect(pressed(group(sheet, 'Tipo'))).toEqual(['Aislamiento']);
    await a.click(within(group(sheet, 'Tipo')).getByRole('button', { name: 'Aislamiento' })); // el activo: sin tipo
    expect(m.getExerciseMeta('Sentadilla').defaultTag).toBeNull(); expect(pressed(group(sheet, 'Tipo'))).toEqual([]);
    a.stop();
  }, 60000);

  it('Medición: Reps · Tiempo; Tiempo escribe la medición y muestra Compañero (Dificultad · FC) sin abrir ningún selector; Reps lo oculta', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    const sheet = await open(a);
    expect(labels(group(sheet, 'Medición'))).toEqual(['Reps', 'Tiempo']);
    await a.click(within(group(sheet, 'Medición')).getByRole('button', { name: 'Tiempo' }));
    expect(m.getMeasurement('Sentadilla')).toBe('time'); expect(pressed(group(sheet, 'Medición'))).toEqual(['Tiempo']);
    expect(screen.queryByText('Semáforo de 3 niveles')).toBeNull(); // el flujo «tiempo → elegir compañero» es la fila de chips que aparece, no un selector
    expect(labels(group(sheet, 'Compañero'))).toEqual(['Dificultad', 'FC']); expect(pressed(group(sheet, 'Compañero'))).toEqual(['Dificultad']);
    expect(m.getCompanion('Sentadilla')).toBeUndefined(); // mostrar el predeterminado no escribe
    await a.click(within(group(sheet, 'Compañero')).getByRole('button', { name: 'FC' }));
    expect(m.getCompanion('Sentadilla')).toBe('hr'); expect(pressed(group(sheet, 'Compañero'))).toEqual(['FC']);
    await a.click(within(group(sheet, 'Compañero')).getByRole('button', { name: 'Dificultad' }));
    expect(m.getCompanion('Sentadilla')).toBe('difficulty');
    await a.click(within(group(sheet, 'Medición')).getByRole('button', { name: 'Reps' }));
    expect(m.getMeasurement('Sentadilla')).toBe('reps'); expect(within(sheet).queryByRole('group', { name: 'Compañero' })).toBeNull();
    a.stop();
  }, 60000);

  it('el elegido lleva borde blanco y los demás no; el descanso y sus botones siguen igual', async () => {
    const a = await boot({ routine: routine(), view: 'new' });
    const sheet = await open(a);
    const on = within(group(sheet, 'Implemento')).getByRole('button', { name: 'Barra' });
    expect(on.className).toContain('border-ic-text');
    await a.click(within(group(sheet, 'Medición')).getByRole('button', { name: 'Reps' }));
    const off = within(group(sheet, 'Medición')).getByRole('button', { name: 'Tiempo' }); expect(off.className).toContain('border-ic-line'); expect(off.className).not.toContain('border-ic-text');
    await a.click(screen.getByRole('button', { name: 'Menos 30 segundos' }));
    expect(screen.getByRole('button', { name: 'Descanso 1:00' })).toBeTruthy();
    a.stop();
  }, 60000);
});
