// @vitest-environment jsdom
// Ajustes de «Diseño nuevo» (docs/design/zona12-ajustes/PLAN.md). Drive es un fetch doble. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';

const L = vi.hoisted(() => ({ recargas: 0, failCopia: false, failDescarga: false, descargas: 0 }));
vi.mock('../src/utils/recargar', () => ({ recargarApp: () => { L.recargas += 1; } }));
vi.mock('../src/services/backupService', async (io) => {
  const m = await io();
  return {
    ...m,
    createAutoBackup: async (t, o) => (L.failCopia ? { success: false, error: 'lleno' } : m.createAutoBackup(t, o)),
    downloadBackupAsFile: async () => { if (L.failDescarga) throw new Error('no'); L.descargas += 1; return 'backup.json'; },
  };
});

let Ajustes; let ConfirmProvider; let repo; let db; let createBackup; let useSessionStore; let useDesignStore; let esc; let reiniciar;
const res = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) });
let archivos; let contenido;
const uploads = () => globalThis.fetch.mock.calls.filter(([u, o]) => o?.method === 'POST' && String(u).includes('/upload/'));
const enHoras = (n) => new Date(Date.now() - n * 3600_000).toISOString();
const diaA = (dias, hora) => { const d = new Date(); d.setDate(d.getDate() - dias); d.setHours(hora, 30, 0, 0); return d.toISOString(); };
const sesion = (id, at = enHoras(1)) => db.history.add({ id, historyId: id, name: 'LEGS', completedAt: at, exercises: [] });
const conectado = (over = {}) => repo.setSetting('googleToken', { access_token: 'tok', expiresAt: Date.now() + 3600_000, email: 'atleta@ejemplo.cl', ...over });

beforeAll(async () => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client');
  URL.createObjectURL ??= () => 'blob:x'; URL.revokeObjectURL ??= () => {};
  Ajustes = (await import('../src/components/ajustes/AjustesNew.jsx')).default;
  ({ ConfirmProvider } = await import('../src/components/ui/ConfirmDialog.jsx'));
  repo = await import('../src/db/repository.js');
  ({ db } = await import('../src/db/database.js'));
  ({ createBackup } = await import('../src/services/backupService.js'));
  ({ useSessionStore } = await import('../src/stores/sessionStore.js'));
  ({ useDesignStore } = await import('../src/stores/designStore.js'));
  esc = await import('../src/utils/escrituras.js');
  ({ reiniciarRestauracion: reiniciar } = await import('../src/services/restore.js'));
});
beforeEach(async () => {
  cleanup(); reiniciar(); esc.desbloquearEscrituras(); Object.assign(L, { recargas: 0, failCopia: false, failDescarga: false, descargas: 0 });
  await Promise.all(db.tables.map((t) => t.clear())); localStorage.clear();
  useDesignStore.setState({ newDesign: true }); useSessionStore.setState({ session: null });
  await repo.setSetting('googleFolderId', 'carpeta');
  window.google = { accounts: { oauth2: { initTokenClient: vi.fn((cfg) => ({ requestAccessToken: () => cfg.callback({ access_token: 'nuevo-tok', expires_in: 3600 }) })), revoke: vi.fn() } } };
  archivos = []; contenido = null;
  globalThis.fetch = vi.fn(async (url, o) => {
    if (o?.method === 'POST') return res({ id: 'subido' });
    if (String(url).includes('alt=media')) return res(contenido);
    if (String(url).includes('/about')) return res({ user: { emailAddress: 'atleta@ejemplo.cl' } });
    return res({ files: archivos });
  });
});
afterEach(async () => { await new Promise((r) => setTimeout(r, 60)); });

const montar = async (props = {}) => {
  const showNotify = vi.fn();
  const base = { inventory: { kg: { 20: 4, 10: 2, 5: 0 }, lb: {} }, setInventory: vi.fn(), barWeight: 20, setBarWeight: vi.fn(), barUnit: 'kg', setBarUnit: vi.fn(), restBgMode: 'music', setRestBgMode: vi.fn(), globalIncrementOverrides: {}, setGlobalIncrementOverrides: vi.fn(), showNotify, onClose: vi.fn(), onGoToHistory: vi.fn(), ...props };
  render(h(ConfirmProvider, null, h(Ajustes, base)));
  await waitFor(() => expect(screen.getByTestId('estado-drive').textContent).not.toContain('…'));
  return base;
};
const b = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const estado = () => screen.getByTestId('estado-drive').textContent;
const punto = () => screen.getByTestId('estado-drive').querySelector('[data-punto]').dataset.punto;
const dialogo = () => screen.queryByTestId('confirm-dialog');

describe('Respaldos: Drive', () => {
  it('sin conectar: «Sin Drive», punto gris y CONECTAR; conectar NO sube y deja RESPALDAR', async () => {
    await sesion('s1'); await montar();
    expect(estado()).toContain('Sin Drive'); expect(estado()).toContain('No conectado'); expect(punto()).toBe('ic-faint');
    click(b('CONECTAR DRIVE'));
    await waitFor(() => expect(b('RESPALDAR EN DRIVE')).toBeTruthy());
    expect(estado()).toContain('Sin respaldos'); expect(uploads()).toHaveLength(0);
  });

  it('conectado y al día: «Hoy», la hora y punto verde; respaldar dice RESPALDANDO… y ✓ RESPALDADO', async () => {
    await sesion('s1'); await conectado(); await repo.setSetting('lastBackupDate', new Date().toISOString());
    let soltar; const espera = new Promise((r) => { soltar = r; });
    const normal = globalThis.fetch;
    globalThis.fetch = vi.fn(async (u, o) => { if (o?.method === 'POST') await espera; return normal(u, o); });
    await montar();
    expect(estado()).toMatch(/Hoy.*Último en Drive, \d\d:\d\d/); expect(punto()).toBe('int-green');
    click(b('RESPALDAR EN DRIVE'));
    await waitFor(() => expect(b('RESPALDANDO…').disabled).toBe(true));
    soltar();
    await waitFor(() => expect(b('✓ RESPALDADO')).toBeTruthy());
    expect(uploads()).toHaveLength(1);
  });

  it('el día es el del calendario: lo de ayer en la noche dice «Ayer»', async () => {
    await conectado(); await repo.setSetting('lastBackupDate', diaA(1, 23));
    await montar(); expect(estado()).toContain('Ayer'); expect(estado()).toContain('en Drive'); expect(estado()).not.toContain('Hoy');
  });

  it('sesión vencida: punto amarillo, el aviso, y un toque entra a Google y sube', async () => {
    await sesion('s1'); await conectado({ expiresAt: 0 }); await repo.setSetting('lastBackupDate', diaA(2, 12));
    await montar();
    expect(estado()).toContain('Hace 2 días'); expect(punto()).toBe('int-yellow'); expect(screen.getByText('Google te pedirá entrar de nuevo')).toBeTruthy();
    click(b('RESPALDAR EN DRIVE'));
    await waitFor(() => expect(uploads()).toHaveLength(1));
    expect(window.google.accounts.oauth2.initTokenClient).toHaveBeenCalled();
  });

  it('sin datos: avisa y no sube', async () => {
    await conectado(); const p = await montar();
    click(b('RESPALDAR EN DRIVE'));
    await waitFor(() => expect(p.showNotify).toHaveBeenCalledWith('No hay datos que respaldar', 'info'));
    expect(uploads()).toHaveLength(0);
  });

  it('el último error se ve completo bajo el botón', async () => {
    await conectado(); await repo.setSetting('driveLastError', { at: new Date().toISOString(), code: 'quota', message: 'Tu Drive no tiene espacio disponible.' });
    await montar(); expect(screen.getByText(/Último error de Drive \(.*quota\): Tu Drive no tiene espacio disponible\./)).toBeTruthy();
  });
});

describe('Restaurar', () => {
  const abrir = async (origen) => { click(b('Restaurar')); if (origen) click(await screen.findByRole('radio', { name: origen })); };
  const unRespaldo = async () => {
    await sesion('s1'); const copia = await createBackup(); await sesion('s2'); return copia;
  };

  it('Drive: la lista dice cuándo; tocar compara en dos columnas y cancelar no cambia nada', async () => {
    contenido = await unRespaldo(); await conectado();
    archivos = Array.from({ length: 7 }, (_, i) => ({ id: `f${i}`, createdTime: diaA(i, 0) }));
    useSessionStore.setState({ session: { id: 'x', exercises: [] } });
    await montar(); await abrir();
    const lista = await screen.findByTestId('drive-backups');
    await waitFor(() => expect(within(lista).getAllByRole('button')).toHaveLength(5));
    expect(within(lista).getAllByRole('button')[0].textContent).toMatch(/^Hoy, 00:30$/); expect(within(lista).getAllByRole('button')[1].textContent).toMatch(/^Ayer, /);
    expect(b('Ver todos (7)')).toBeTruthy();
    click(within(lista).getAllByRole('button')[0]);
    await waitFor(() => expect(dialogo()).toBeTruthy());
    const t = dialogo().textContent;
    for (const x of ['Ahora', 'Respaldo', 'Sesiones21', 'Última sesión', '1 sesión menos que ahora', 'Tu sesión en curso se reemplaza.', 'Antes se guarda una copia']) expect(t).toContain(x);
    click(within(dialogo()).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(dialogo()).toBeNull());
    expect(await db.history.count()).toBe(2); expect(L.recargas).toBe(0);
  });

  it('Este teléfono: restaura el automático por el camino de siempre (copia previa y recarga)', async () => {
    const copia = await unRespaldo();
    await db.backups.add({ ...copia, trigger: 'session-completed', createdAt: new Date().toISOString() });
    await montar(); await abrir('Este teléfono');
    const lista = await screen.findByTestId('auto-backups');
    await waitFor(() => expect(within(lista).getByText('Al terminar una sesión')).toBeTruthy());
    expect(within(lista).getByRole('button', { name: 'Descargar' })).toBeTruthy();
    click(within(lista).getByRole('button', { name: /Al terminar/ }));
    await waitFor(() => expect(dialogo()).toBeTruthy());
    click(within(dialogo()).getByRole('button', { name: 'Restaurar' }));
    await waitFor(() => expect(L.recargas).toBe(1));
    expect(await db.history.count()).toBe(1);
    expect((await db.backups.toArray()).some((x) => x.trigger === 'pre-restore')).toBe(true);
  });

  it('sesión vencida: RECONECTAR DRIVE solo reconecta, no sube nada', async () => {
    await sesion('s1'); await conectado({ expiresAt: 0 }); archivos = [{ id: 'f', createdTime: enHoras(1) }];
    await montar(); await abrir();
    click(await screen.findByRole('button', { name: 'RECONECTAR DRIVE' }));
    await screen.findByTestId('drive-backups');
    expect(uploads()).toHaveLength(0);
  });

  it('sin conectar: CONECTAR DRIVE ahí mismo; Archivo: ELEGIR ARCHIVO', async () => {
    await montar(); await abrir();
    expect(within(screen.getByRole('dialog', { name: 'Restaurar' })).getByRole('button', { name: 'CONECTAR DRIVE' })).toBeTruthy();
    click(screen.getByRole('radio', { name: 'Archivo' })); expect(b('ELEGIR ARCHIVO')).toBeTruthy();
  });
});

describe('Papelera', () => {
  const tirar = (name, kind = 'session') => db.trash.add({ kind, name, deletedAt: new Date().toISOString(), data: { id: name, historyId: name, name, completedAt: enHoras(2), exercises: [] } });

  it('cuenta en la fila; Restaurar a la vista; tocar la fila pide confirmar; Vaciar', async () => {
    await tirar('TORSO'); await tirar('LEGS'); await tirar('DL');
    await montar();
    await waitFor(() => expect(b(/^Papelera/).textContent).toContain('3'));
    click(b(/^Papelera/));
    await waitFor(() => expect(screen.getAllByTestId('trash-item')).toHaveLength(3));
    expect(screen.getAllByTestId('trash-item')[0].textContent).toMatch(/Sesión · quedan 30 días/);
    click(within(screen.getAllByTestId('trash-item')[0]).getByRole('button', { name: 'Restaurar' }));
    await waitFor(() => expect(screen.getAllByTestId('trash-item')).toHaveLength(2));
    expect(await db.history.count()).toBe(1);
    click(within(screen.getAllByTestId('trash-item')[0]).getByRole('button', { name: /quedan/ }));
    await waitFor(() => expect(dialogo().textContent).toContain('¿Eliminar para siempre?'));
    click(within(dialogo()).getByRole('button', { name: 'Eliminar para siempre' }));
    await waitFor(() => expect(screen.getAllByTestId('trash-item')).toHaveLength(1));
    click(b('Vaciar'));
    await waitFor(() => expect(dialogo()).toBeTruthy()); click(within(dialogo()).getByRole('button', { name: 'Vaciar papelera' }));
    await waitFor(async () => expect(await db.trash.count()).toBe(0));
  });
});

describe('Borrar todo', () => {
  const preparar = async () => {
    await sesion('s1'); await repo.setSetting('newDesign', true); await repo.setSetting('activeSession', { id: 'x', exercises: [] });
    localStorage.setItem('MIGRATED_TO_DEXIE_V1', '1');
    const { REST_TIMER_KEY } = await import('../src/utils/restTimerStorage.js'); localStorage.setItem(REST_TIMER_KEY, '{}');
    useSessionStore.setState({ session: { id: 'x', exercises: [] } });
    const p = await montar(); click(b('Más')); click(await screen.findByRole('button', { name: 'Borrar todo' }));
    return { clave: REST_TIMER_KEY, p };
  };
  const escribir = (t) => fireEvent.change(screen.getByRole('textbox', { name: 'Escribe BORRAR' }), { target: { value: t } });

  it('avisa de la sesión, exige BORRAR, copia y descarga antes, limpia y recarga', async () => {
    const { clave } = await preparar();
    expect(screen.getByText('Tu sesión en curso se borra.')).toBeTruthy();
    expect(b('BORRAR TODO').disabled).toBe(true); escribir('BORRA'); expect(b('BORRAR TODO').disabled).toBe(true);
    escribir('BORRAR'); click(b('BORRAR TODO'));
    await waitFor(() => expect(L.recargas).toBe(1));
    expect(L.descargas).toBe(1); expect(await db.history.count()).toBe(0);
    expect((await db.settings.toArray()).map((r) => r.key)).toEqual(['newDesign']);
    const copias = await db.backups.toArray();
    expect(copias).toHaveLength(1); expect(copias[0].trigger).toBe('pre-reset'); expect(copias[0].data.history).toHaveLength(1);
    expect(copias[0].data.settings.some((r) => r.key === 'activeSession')).toBe(true);
    expect(localStorage.getItem('MIGRATED_TO_DEXIE_V1')).toBe('1'); expect(localStorage.getItem(clave)).toBeNull();
    expect(esc.escriturasBloqueadas()).toBe(true); // hasta la recarga: la sesión en memoria no vuelve a escribirse
    await repo.setSetting('activeSession', { id: 'fantasma' }); expect(await repo.getSetting('activeSession')).toBeFalsy();
  });

  it('la copia sobrevive a los respaldos que hacen las migraciones al recargar', async () => {
    await preparar(); escribir('BORRAR'); click(b('BORRAR TODO'));
    await waitFor(() => expect(L.recargas).toBe(1));
    esc.desbloquearEscrituras(); // como después de recargar
    const { createAutoBackup } = await import('../src/services/backupService.js');
    for (let i = 0; i < 15; i++) await createAutoBackup(`pre-migracion-${i}`);
    const copia = (await db.backups.toArray()).find((x) => x.trigger === 'pre-reset');
    expect(copia?.data.history).toHaveLength(1);
  });

  it('borra también los bloques, y restaurar «Antes de borrar todo» los devuelve', async () => {
    await db.blocks.add({ id: 'b1', name: '6A · Base', status: 'active', startedAt: enHoras(48) });
    await preparar(); escribir('BORRAR'); click(b('BORRAR TODO'));
    await waitFor(() => expect(L.recargas).toBe(1));
    expect(await db.blocks.count()).toBe(0);
    esc.desbloquearEscrituras(); // como después de recargar
    const { restaurar } = await import('../src/services/restore.js');
    const copia = (await db.backups.toArray()).find((x) => x.trigger === 'pre-reset');
    const r = await restaurar({ leer: async () => copia, confirmar: async () => true, conservar: copia.id });
    expect(r.estado).toBe('restaurado');
    expect((await db.blocks.toArray()).map((x) => x.name)).toEqual(['6A · Base']);
    expect(await db.history.count()).toBe(1);
  });

  it('si falla al guardar «Diseño nuevo», no se borra nada (misma transacción)', async () => {
    await db.blocks.add({ id: 'b1', name: '6A · Base', status: 'active', startedAt: enHoras(48) });
    const { p } = await preparar();
    const falla = vi.spyOn(db.settings, 'put').mockImplementation((r) => (r?.key === 'newDesign' ? Promise.reject(new Error('lleno')) : db.settings.bulkPut([r])));
    escribir('BORRAR'); click(b('BORRAR TODO'));
    await waitFor(() => expect(p.showNotify).toHaveBeenCalledWith('No se pudo borrar. No se borró nada.', 'error'));
    falla.mockRestore();
    expect(await db.history.count()).toBe(1); expect(await db.blocks.count()).toBe(1);
    expect(await repo.getSetting('activeSession')).toBeTruthy(); expect(L.recargas).toBe(0);
  });

  it.each([['la copia', 'failCopia', 'No se pudo guardar la copia. No se borró nada.'], ['la descarga', 'failDescarga', 'No se pudo descargar el respaldo. No se borró nada.']])('si falla %s, no se borra nada', async (_n, flag, mensaje) => {
    const { clave, p } = await preparar(); L[flag] = true;
    escribir('BORRAR'); click(b('BORRAR TODO'));
    await waitFor(() => expect(b('BORRAR TODO').disabled).toBe(false));
    expect(await db.history.count()).toBe(1); expect(await repo.getSetting('activeSession')).toBeTruthy();
    expect(localStorage.getItem(clave)).toBe('{}'); expect(L.recargas).toBe(0); expect(esc.escriturasBloqueadas()).toBe(false);
    expect(p.showNotify).toHaveBeenCalledWith(mensaje, 'error');
  });
});

describe('Gimnasio, descanso y Más', () => {
  it('barra, discos y descanso', async () => {
    const p = await montar();
    expect(b(/^Barra/).textContent).toContain('20 kg'); expect(b(/^Discos que hay/).textContent).toContain('2');
    click(screen.getByRole('radio', { name: 'Bloqueada' })); expect(p.setRestBgMode).toHaveBeenCalledWith('locked');
    expect(screen.getByText(/La música baja en el aviso/)).toBeTruthy(); expect(screen.queryByText(/Corta la música/)).toBeNull();
    click(b(/^Barra/));
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '15' } }); expect(p.setBarWeight).toHaveBeenCalledWith('15');
    click(screen.getByRole('radio', { name: 'lb' })); expect(p.setBarUnit).toHaveBeenCalledWith('lb');
  });

  it('Más: cuenta y desconectar, conteo y versión; nada de color de acento ni Strong', async () => {
    await sesion('s1'); await conectado(); await montar(); click(b('Más'));
    await waitFor(() => expect(screen.getByTestId('data-counts').textContent).toBe('1 sesión · 0 plantillas · 0 propios'));
    expect(screen.getByText('atleta@ejemplo.cl')).toBeTruthy();
    for (const n of ['Revisar datos', 'Exportar ejercicios', 'Diagnóstico', 'Borrar todo']) expect(b(n)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Saltos/ })).toBeNull();
    expect(screen.queryByText(/Color de acento|Strong/)).toBeNull();
    click(b('Desconectar'));
    await waitFor(() => expect(screen.queryByText('atleta@ejemplo.cl')).toBeNull());
    expect(await repo.getSetting('googleToken')).toBeFalsy();
  });
});
