// @vitest-environment jsdom
// Restaurar con seguridad: un solo camino (Drive, archivo, automáticos) que valida, confirma, copia, restaura y recarga. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react';

const L = vi.hoisted(() => ({ recargas: 0, drive: null, bajadas: 0 }));
vi.mock('../src/utils/recargar', () => ({ recargarApp: () => { L.recargas += 1; } }));
vi.mock('../src/services/googleDriveService', async (io) => ({
  ...(await io()),
  isSignedIn: async () => true,
  preloadGoogleAuth: () => {},
  recoverInterruptedSignIn: async () => {},
  getDriveStatus: async () => ({ state: 'connected', email: null }),
  listBackups: async () => [{ id: 'd1', name: 'respaldo-uno.json', createdTime: '2026-12-20T18:40:00Z' }, { id: 'd2', name: 'respaldo-dos.json', createdTime: '2026-12-19T18:40:00Z' }],
  downloadBackupFromDrive: async () => { L.bajadas += 1; return JSON.parse(JSON.stringify(L.drive)); },
}));

let db; let svc; let rs; let store; let repo; let DataBackupTab; let ConfirmProvider;
beforeAll(async () => {
  ({ db } = await import('../src/db/database.js'));
  svc = await import('../src/services/backupService.js');
  rs = await import('../src/services/restore.js');
  store = await import('../src/stores/sessionStore.js');
  repo = await import('../src/db/repository.js');
  DataBackupTab = (await import('../src/components/DataBackupTab.jsx')).default;
  ({ ConfirmProvider } = await import('../src/components/ui/ConfirmDialog.jsx'));
});

const TABLAS = ['history', 'routines', 'customExercises', 'settings', 'blocks', 'trash'];
const LOCALES = ['ironCmdrExMeta', 'ironCmdrExMeta1RMSort', 'ironcmdr_seconds_pad_unit', 'timerCorner'];
// Todo lo que una restauración puede tocar, para comparar «idéntico».
const foto = async () => JSON.stringify({
  tablas: await Promise.all(TABLAS.map((t) => db[t].toArray())),
  locales: LOCALES.map((k) => localStorage.getItem(k)),
});
const sess = (id, dia) => ({ historyId: id, name: 'PIERNA', completedAt: `2026-12-${dia}T21:00:00.000Z`, exercises: [{ id: 'e', name: 'Sentadilla', equipment: 'barbell', exerciseNotes: '', sets: [{ weight: 100, reps: 5, completed: true, notes: '' }] }] });
const limpiar = async () => { await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear(); };
// «A» es lo que se respalda; «B» es lo que hay en el teléfono al restaurar.
const sembrarA = async () => {
  await limpiar();
  await db.history.bulkPut([sess('a1', '10'), sess('a2', '12')]);
  await db.routines.put({ routineId: 'r1', name: 'PIERNA', exercises: [] });
  await db.customExercises.put({ name: 'Press inventado' });
  await db.blocks.put({ id: 'b1', name: 'Bloque A', status: 'draft' });
  await db.trash.put({ kind: 'session', deletedAt: '2026-12-01T00:00:00Z', item: {} });
  await db.settings.bulkPut([{ key: 'barUnit', value: 'lb' }, { key: 'sanitizedInvalidSets_v1', value: true }]);
  localStorage.setItem('ironCmdrExMeta', JSON.stringify({ Sentadilla: { defaultTag: 'main_lift' } }));
  localStorage.setItem('timerCorner', 'top-left');
};
const sembrarB = async () => {
  await limpiar();
  await db.history.bulkPut([sess('b1', '20'), sess('b2', '22'), sess('b3', '27')]);
  await db.routines.put({ routineId: 'r2', name: 'EMPUJE', exercises: [] });
  await db.blocks.put({ id: 'b2', name: 'Bloque B', status: 'active' });
  await db.settings.put({ key: 'barUnit', value: 'kg' });
  localStorage.setItem('ironCmdrExMeta', JSON.stringify({ Remo: { defaultTag: 'accessory' } }));
  localStorage.setItem('ironcmdr_seconds_pad_unit', 'min');
};
const respaldoA = async () => { await sembrarA(); const b = JSON.parse(JSON.stringify(await svc.createBackup())); const esperado = await foto(); await sembrarB(); return { b, esperado }; };
const sin = (b, ...campos) => { const data = { ...b.data }; for (const c of campos) delete data[c]; return { ...b, data, checksum: undefined }; };
const restaurarYa = (b, extra = {}) => rs.restaurar({ leer: async () => b, confirmar: async () => true, ...extra });
const copias = async () => (await db.backups.toArray()).filter((x) => x.trigger === 'pre-restore');

beforeEach(async () => {
  cleanup(); L.recargas = 0; L.drive = null; L.bajadas = 0;
  rs.reiniciarRestauracion();
  store.cancelPendingSessionPersist();
  store.useSessionStore.setState({ session: null, hydrated: true, lastDeleted: null });
  await limpiar();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const montar = async () => {
  const showNotify = vi.fn();
  render(h(ConfirmProvider, null, h(DataBackupTab, { showNotify, onGoToHistory: () => {} })));
  await screen.findByText('Google Drive');
  return showNotify;
};
const dialogo = () => screen.findByTestId('confirm-dialog');
const responder = async (nombre) => { const d = await dialogo(); fireEvent.click(within(d).getByRole('button', { name: nombre })); };
const archivo = (contenido) => new File([contenido], 'r.json', { type: 'application/json' });
const elegirArchivo = (contenido) => fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [archivo(contenido)] } });
// Cada origen: deja el respaldo a mano y lo pide desde la pantalla.
const ORIGENES = {
  Drive: async (b) => { L.drive = b; fireEvent.click(await screen.findByRole('button', { name: /Respaldos en Drive/ })); fireEvent.click(screen.getAllByRole('button', { name: 'Restaurar' })[0]); },
  archivo: async (b) => elegirArchivo(JSON.stringify(b)),
  automático: async () => { fireEvent.click(await screen.findByRole('button', { name: /Automáticos/ })); fireEvent.click((await screen.findAllByTitle('Restaurar'))[0]); },
};
const preparar = async (origen) => {
  const r = await respaldoA();
  if (origen === 'automático') await db.backups.add({ ...r.b, trigger: 'session-completed', createdAt: '2026-12-13T21:00:00.000Z' });
  return r;
};

describe.each(Object.keys(ORIGENES))('desde %s', (origen) => {
  it('ida y vuelta idéntica, una copia de lo anterior y la app se recarga', async () => {
    const { b, esperado } = await preparar(origen);
    const antes = await foto();
    await montar(); await ORIGENES[origen](b);
    await responder('Restaurar');
    await waitFor(() => expect(L.recargas).toBe(1));
    expect(await foto()).toBe(esperado);
    const [copia] = await copias();
    expect(screen.getByTestId('restaurando')).toBeTruthy(); // bloqueada hasta recargar
    // Deshacer con la copia devuelve exactamente lo anterior.
    rs.reiniciarRestauracion();
    expect((await restaurarYa(copia, { conservar: copia.id })).estado).toBe('restaurado');
    expect(await foto()).toBe(antes);
  });

  it('cancelar no cambia nada: ni datos ni copias', async () => {
    const { b } = await preparar(origen);
    const antes = await foto(); const n = await db.backups.count();
    const showNotify = await montar(); await ORIGENES[origen](b);
    await responder('Cancelar');
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(await foto()).toBe(antes); expect(await db.backups.count()).toBe(n);
    expect(L.recargas).toBe(0); expect(showNotify).not.toHaveBeenCalled();
  });

  it('si la copia previa falla, se aborta, se dice y se ofrece descargar (no seguir sin copia)', async () => {
    const { b } = await preparar(origen);
    const antes = await foto();
    vi.spyOn(db.backups, 'add').mockRejectedValue(new DOMException('lleno', 'QuotaExceededError'));
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = () => {};
    await montar(); await ORIGENES[origen](b);
    await responder('Restaurar');
    await waitFor(async () => expect((await dialogo()).textContent).toContain('No se pudo guardar la copia. No se cambió nada.'));
    const d = await dialogo();
    expect(within(d).getAllByRole('button').map((x) => x.textContent)).toEqual(['Descargar un respaldo', 'Cerrar']);
    expect(await foto()).toBe(antes); expect(L.recargas).toBe(0);
    await responder('Descargar un respaldo');
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled());
    expect(await foto()).toBe(antes);
  });
});

describe('validar antes de tocar la base', () => {
  const malos = async () => {
    const { b } = await respaldoA();
    return {
      'archivo vacío': '',
      'JSON roto': '{"version":1,"data":{',
      'sin datos': '{}',
      'sin history': JSON.stringify(sin(b, 'history')),
      'sin routines': JSON.stringify(sin(b, 'routines')),
      'history no es lista': JSON.stringify({ ...sin(b), data: { ...b.data, history: {} } }),
      'history con basura': JSON.stringify({ ...sin(b), data: { ...b.data, history: [null] } }),
      'blocks no es lista': JSON.stringify({ ...sin(b), data: { ...b.data, blocks: 'x' } }),
      'checksum distinto': JSON.stringify({ ...b, data: { ...b.data, history: [] } }),
    };
  };
  it('un archivo roto o incompleto no cambia nada, ni pregunta, ni hace copia', async () => {
    const casos = await malos();
    const antes = await foto();
    for (const [nombre, contenido] of Object.entries(casos)) {
      const showNotify = await montar(); elegirArchivo(contenido);
      await waitFor(() => expect(showNotify, nombre).toHaveBeenCalledWith(expect.any(String), 'error'));
      expect(screen.queryByTestId('confirm-dialog'), nombre).toBeNull();
      expect(await foto(), nombre).toBe(antes); expect(await db.backups.count(), nombre).toBe(0);
      cleanup();
    }
    expect(L.recargas).toBe(0);
  });
  it('las listas vacías sí valen (teléfono nuevo), y la confirmación dice 0 sesiones', async () => {
    const { b } = await respaldoA();
    const vacio = { ...sin(b), data: { history: [], routines: [] } };
    let texto = '';
    expect((await restaurarYa(vacio, { confirmar: async (m) => { texto = m; return true; } })).estado).toBe('restaurado');
    expect(texto).toContain(': 0 sesiones'); expect(texto).toContain('3 sesiones menos que ahora');
    expect(await db.history.count()).toBe(0);
  });
  it('respaldos viejos sin blocks, trash, customExercises ni checksum: restauran y lo que falta se queda', async () => {
    const { b } = await respaldoA();
    await db.customExercises.put({ name: 'Del teléfono' });
    expect((await restaurarYa(sin(b, 'blocks', 'trash', 'customExercises', 'exerciseMetadata', 'preferences'))).estado).toBe('restaurado');
    expect((await db.history.toArray()).map((x) => x.historyId)).toEqual(['a1', 'a2']);
    expect((await db.blocks.toArray()).map((x) => x.id)).toEqual(['b2']);
    expect((await db.customExercises.toArray()).map((x) => x.name)).toEqual(['Del teléfono']);
    expect(localStorage.getItem('ironcmdr_seconds_pad_unit')).toBe('min');
  });
  it('sin settings: las preferencias se quedan y las marcas de repetir se borran (menos la de fases antiguas)', async () => {
    const { b } = await respaldoA();
    const { MARKS_TO_REPEAT } = await import('../src/services/migrationMarks.js');
    await db.settings.bulkPut([...MARKS_TO_REPEAT, 'legacyModesMigratedV2', 'reviewDismissedV1'].map((key) => ({ key, value: true })));
    await db.settings.put({ key: 'activeSession', value: { id: 's' } });
    await restaurarYa(sin(b, 'settings'));
    expect((await db.settings.toArray()).map((r) => r.key).sort()).toEqual(['activeSession', 'barUnit', 'legacyModesMigratedV2', 'reviewDismissedV1']);
    expect((await db.settings.get('barUnit')).value).toBe('kg');
  });
  it('la fecha del último respaldo en Drive es la del teléfono, no la del respaldo', async () => {
    await sembrarA(); await db.settings.put({ key: 'lastBackupDate', value: '2026-01-01T00:00:00Z' });
    const b = await svc.createBackup();
    await sembrarB(); await db.settings.put({ key: 'lastBackupDate', value: '2026-12-27T00:00:00Z' });
    await restaurarYa(b);
    expect((await db.settings.get('lastBackupDate')).value).toBe('2026-12-27T00:00:00Z');
    rs.reiniciarRestauracion(); await db.settings.delete('lastBackupDate');
    await restaurarYa(b);
    expect(await db.settings.get('lastBackupDate')).toBeUndefined();
  });
});

describe('la confirmación', () => {
  const texto = async (b) => { let t = ''; await restaurarYa(b, { confirmar: async (m) => { t = m; return false; } }); return t; };
  it('compara Ahora y Respaldo (fecha y sesiones) y dice cuántas menos hay', async () => {
    const { b } = await respaldoA();
    const t = await texto({ ...b, timestamp: '2026-12-20T18:40:00' });
    expect(t).toMatch(/Ahora: 3 sesiones · última 27 dic( 2026)?\n/);
    expect(t).toMatch(/Respaldo del 20 dic( 2026)? 18:40: 2 sesiones · última 12 dic/);
    expect(t).toContain('1 sesión menos que ahora');
    expect(t).not.toContain('sesión en curso');
  });
  it('sin sesiones de menos no dice nada de eso', async () => {
    await sembrarA(); const b = await svc.createBackup();
    expect(await texto(b)).not.toContain('menos que ahora');
  });
  it('avisa de la sesión en curso, y de la que trae el respaldo', async () => {
    await sembrarA(); await db.settings.put({ key: 'activeSession', value: { id: 'vieja' } });
    const b = await svc.createBackup();
    store.useSessionStore.setState({ session: { id: 'ahora', exercises: [] } });
    const t = await texto(b);
    expect(t).toContain('Tu sesión en curso se reemplaza.'); expect(t).toContain('El respaldo trae una sesión en curso: la app entra en ella.');
    expect(await texto(sin(b, 'settings'))).not.toContain('se reemplaza'); // sin settings, la sesión se queda
  });
});

describe('nada viejo cae encima de lo restaurado', () => {
  it('lo pendiente de la sesión entra en la copia; después, ni el guardado diferido ni pagehide ni los ajustes escriben', async () => {
    const { b } = await respaldoA();
    localStorage.setItem('ironcmdr_active_timer', '{}'); localStorage.setItem('ironcmdr_timedset_timer_e_1', '{}');
    store.useSessionStore.getState().updateSession({ id: 'en-curso', name: 'HOY', exercises: [] }); // espera 500 ms
    expect((await restaurarYa(b)).estado).toBe('restaurado');
    const [copia] = await copias();
    expect(copia.data.settings.find((r) => r.key === 'activeSession').value.id).toBe('en-curso');
    const despues = await foto();
    store.useSessionStore.getState().updateSession({ id: 'en-curso', name: 'HOY 2', exercises: [] });
    window.dispatchEvent(new Event('pagehide'));
    await repo.setSetting('barUnit', 'kg'); await repo.deleteSetting('barUnit');
    await new Promise((r) => setTimeout(r, 650));
    expect(await foto()).toBe(despues);
    expect(localStorage.getItem('ironcmdr_active_timer')).toBeNull(); expect(localStorage.getItem('ironcmdr_timedset_timer_e_1')).toBeNull();
  });
  it('si no se restaura, se vuelve a escribir como siempre', async () => {
    const { b } = await respaldoA();
    vi.spyOn(db.backups, 'add').mockRejectedValue(new Error('lleno'));
    expect((await restaurarYa(b)).estado).toBe('sin-copia');
    await repo.setSetting('barUnit', 'st');
    expect((await db.settings.get('barUnit')).value).toBe('st');
  });
  it('la rutina lista (fuera de la base) no se toca', async () => {
    const { b } = await respaldoA();
    localStorage.setItem('iron_ready_routine', '{"v":1}');
    await restaurarYa(b);
    expect(localStorage.getItem('iron_ready_routine')).toBe('{"v":1}');
  });
});

describe('fallos a mitad de camino', () => {
  it('si falla la base, no queda nada a medias (tampoco en localStorage)', async () => {
    const { b } = await respaldoA(); const antes = await foto();
    vi.spyOn(db.blocks, 'bulkPut').mockRejectedValue(new Error('falló'));
    expect((await restaurarYa(b)).estado).toBe('fallo');
    expect(await foto()).toBe(antes); expect(L.recargas).toBe(0);
  });
  // localStorage lleno: `falla(key, value)` decide qué escrituras revientan.
  const lleno = (falla) => {
    const original = localStorage.setItem.bind(localStorage);
    return vi.spyOn(localStorage, 'setItem').mockImplementation((k, v) => { if (falla(k, v)) throw new DOMException('lleno', 'QuotaExceededError'); original(k, v); });
  };
  it.each(['ironCmdrExMeta', 'timerCorner'])('localStorage lleno al escribir %s: no sale como restaurado y todo sigue como antes', async (clave) => {
    const { b } = await respaldoA(); const antes = await foto();
    lleno((k) => k === clave);
    const showNotify = await montar(); elegirArchivo(JSON.stringify(b));
    await responder('Restaurar');
    await waitFor(() => expect(showNotify).toHaveBeenCalledWith('No se pudo restaurar. No se cambió nada.', 'error'));
    expect(await foto()).toBe(antes); expect(L.recargas).toBe(0);
  });
  it('si ni siquiera se puede devolver localStorage: aviso claro, con la copia a mano', async () => {
    const { b } = await respaldoA();
    let escritas = 0;
    lleno((k) => { if (k === 'ironCmdrExMeta') { escritas += 1; return escritas > 1; } return k === 'timerCorner'; });
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = () => {};
    await montar(); elegirArchivo(JSON.stringify(b));
    await responder('Restaurar');
    await waitFor(async () => expect((await dialogo()).textContent).toContain('La copia de antes de restaurar está en Respaldos automáticos.'));
    await responder('Descargar la copia');
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled());
    expect((await db.history.toArray()).map((x) => x.historyId)).toEqual(['b1', 'b2', 'b3']); // la base no se tocó
    expect(await copias()).toHaveLength(1);
  });
});

describe('una sola restauración a la vez', () => {
  it('doble toque: la segunda no hace nada', async () => {
    const { b } = await respaldoA();
    let soltar; const confirmar = vi.fn(() => new Promise((r) => { soltar = r; }));
    const una = restaurarYa(b, { confirmar });
    expect((await restaurarYa(b, { confirmar })).estado).toBe('ocupado');
    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1));
    soltar(true);
    expect((await una).estado).toBe('restaurado');
    expect((await restaurarYa(b)).estado).toBe('ocupado'); // hasta recargar
    expect(await copias()).toHaveLength(1); expect(L.recargas).toBe(1);
  });
  it('en pantalla, los demás botones quedan deshabilitados', async () => {
    const { b } = await respaldoA(); L.drive = b;
    await montar(); await ORIGENES.Drive(b);
    await dialogo();
    for (const x of screen.getAllByRole('button', { name: 'Restaurar' }).filter((el) => !el.closest('[data-testid="confirm-dialog"]'))) expect(x.disabled).toBe(true);
    expect(document.querySelector('input[type="file"]').disabled).toBe(true);
    expect(L.bajadas).toBe(1);
  });
});

describe('rotación', () => {
  const sembrarCopias = async (trigger, n) => {
    for (let i = 0; i < n; i++) await db.backups.add({ version: 1, trigger, createdAt: `2026-12-0${i + 1}T10:00:00.000Z`, data: { history: [], routines: [] } });
    return (await db.backups.where('trigger').equals(trigger).toArray()).map((x) => x.id);
  };
  it('restaurar la copia más vieja con el grupo lleno no la borra, ni a la recién hecha; los otros grupos no pierden nada', async () => {
    const viejas = await sembrarCopias('pre-restore', 3);
    await sembrarCopias('pre-block-close', 7);
    const entrada = await db.backups.get(viejas[0]);
    const r = await restaurarYa(entrada, { conservar: viejas[0] });
    expect(r.estado).toBe('restaurado');
    const quedan = (await copias()).map((x) => x.id);
    expect(quedan.sort()).toEqual([viejas[0], viejas[2], r.copiaId].sort());
    expect(await db.backups.where('trigger').equals('pre-block-close').count()).toBe(7);
  });
  it('con el grupo «pre» lleno, restaurar uno de ellos no saca ninguno', async () => {
    const pre = await sembrarCopias('pre-block-close', 7);
    await restaurarYa(await db.backups.get(pre[0]), { conservar: pre[0] });
    expect((await db.backups.where('trigger').equals('pre-block-close').toArray()).map((x) => x.id)).toEqual(pre);
  });
});

describe('marcas de localStorage: se repiten solo tras una restauración que termina bien', () => {
  const MARCAS = ['MIGRATED_ROUTINE_IDS_V2', 'ironcmdr_mainlift_tags_v1'];
  const marcar = () => { for (const k of [...MARCAS, 'MIGRATED_TO_DEXIE_V1']) localStorage.setItem(k, k === MARCAS[1] ? 'done' : '1'); };
  const marcas = () => MARCAS.map((k) => localStorage.getItem(k));

  it('con éxito se borran las dos; la del almacenamiento antiguo y la de fases antiguas se quedan', async () => {
    const { b } = await respaldoA(); marcar();
    await restaurarYa(sin(b, 'settings'));
    expect(marcas()).toEqual([null, null]);
    expect(localStorage.getItem('MIGRATED_TO_DEXIE_V1')).toBe('1');
    const { LOCAL_MARKS, SETTINGS_MARKS } = await import('../src/services/migrationMarks.js');
    expect(LOCAL_MARKS.MIGRATED_TO_DEXIE_V1).toBe('conservar'); expect(SETTINGS_MARKS.legacyModesMigratedV2).toBe('conservar');
  });
  it.each([
    ['cancelar', async (b) => restaurarYa(b, { confirmar: async () => false }), 'cancelado'],
    ['respaldo inválido', async (b) => restaurarYa(sin(b, 'history')), 'invalido'],
    ['copia fallida', async (b) => { vi.spyOn(db.backups, 'add').mockRejectedValue(new Error('lleno')); return restaurarYa(b); }, 'sin-copia'],
    ['fallo de la base (revertida)', async (b) => { vi.spyOn(db.blocks, 'bulkPut').mockRejectedValue(new Error('falló')); return restaurarYa(b); }, 'fallo'],
  ])('%s: las marcas quedan como estaban', async (_, correr, estado) => {
    const { b } = await respaldoA(); marcar();
    expect((await correr(b)).estado).toBe(estado);
    expect(marcas()).toEqual(['1', 'done']);
  });

  it('al recargar, lo de un respaldo antiguo se migra; la etiqueta puesta a mano se conserva y repetirlo da lo mismo', async () => {
    const { fixHardcodedRoutineIds } = await import('../src/db/migrations.js');
    const { migrateMainLiftTags } = await import('../src/db/migrations/migrateMainLiftTags.js');
    const { getExerciseMeta } = await import('../src/constants/exerciseMetadata.js');
    await sembrarA();
    await db.routines.put({ routineId: 'routine-1', id: 'routine-1', name: 'ANTIGUA', exercises: [] });
    localStorage.setItem('ironCmdrExMeta', JSON.stringify({
      'Peso Muerto': {},
      Sentadilla: { defaultTag: 'accessory', tagOverride: true, tagAssignedBy: 'user-manual' },
      'Press Banca': { defaultTag: null, tagOverride: true, tagAssignedBy: 'user-manual' }, // «sin etiqueta», a mano
      'press banca': {},
    }));
    const b = await svc.createBackup();
    await sembrarB(); marcar();
    await restaurarYa(b);
    const arrancar = async () => { await fixHardcodedRoutineIds(); migrateMainLiftTags(); };
    await arrancar();
    expect(getExerciseMeta('Peso Muerto').defaultTag).toBe('main_lift');
    expect(getExerciseMeta('Sentadilla').defaultTag).toBe('accessory');
    expect(getExerciseMeta('Press Banca').defaultTag ?? null).toBeNull();
    const ids = (await db.routines.toArray()).map((r) => r.routineId);
    expect(ids).not.toContain('routine-1'); expect(ids).toHaveLength(2);
    const una = await foto();
    localStorage.removeItem(MARCAS[0]); localStorage.removeItem(MARCAS[1]);
    await arrancar();
    expect(await foto()).toBe(una);
  });
});
