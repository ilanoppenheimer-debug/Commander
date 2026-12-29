// @vitest-environment jsdom
// Drive en la interfaz: Ajustes → Datos (estado, spinner que siempre termina, último error fijo, lista con error), el banner
// posterior a la sesión ("Respaldar en Drive"), el cierre de sesión, el editor de sesiones y el backup automático.
// GIS y fetch son dobles (no hay OAuth real).
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act, renderHook } from '@testing-library/react';

const L = vi.hoisted(() => ({ download: 0, driveBackups: 0, failDrive: null }));
vi.mock('../src/services/backupService', async (io) => {
  const m = await io();
  return { ...m, downloadBackupAsFile: async () => { L.download += 1; return 'backup.json'; } };
});

let DataBackupTab; let ConfirmProvider; let PostSessionBanner; let SessionEditor; let useSessionClose; let useAutoBackup; let repo; let db; let svc;
const res = (status, body = {}) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
const gis = (behave) => {
  const init = vi.fn((cfg) => ({ requestAccessToken: vi.fn(() => behave(cfg)) }));
  window.google = { accounts: { oauth2: { initTokenClient: init, revoke: vi.fn() } } };
  return init;
};
const okToken = (cfg, tok = 'tok1') => cfg.callback({ access_token: tok, expires_in: 3600 });
const setToken = (over = {}) => repo.setSetting('googleToken', { access_token: 'tok', expiresAt: Date.now() + 3600_000, email: null, ...over });

beforeAll(async () => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client');
  DataBackupTab = (await import('../src/components/DataBackupTab.jsx')).default;
  ({ ConfirmProvider } = await import('../src/components/ui/ConfirmDialog.jsx'));
  PostSessionBanner = (await import('../src/components/PostSessionBanner.jsx')).default;
  SessionEditor = (await import('../src/components/history/SessionEditor.jsx')).default;
  ({ useSessionClose } = await import('../src/hooks/useSessionClose.js'));
  ({ useAutoBackup } = await import('../src/hooks/useAutoBackup.js'));
  repo = await import('../src/db/repository.js');
  svc = await import('../src/services/googleDriveService.js');
  ({ db } = await import('../src/db/database.js'));
});
beforeEach(async () => {
  cleanup(); delete window.google; L.download = 0;
  document.head.querySelectorAll('script').forEach((x) => { x.onerror?.(); x.remove(); }); // una precarga pendiente de otra prueba se da por fallida (el servicio guarda la carga en curso)
  await Promise.all(db.tables.map((t) => t.clear()));
  await db.routines.put({ routineId: 'r-base', id: 'r-base', name: 'LEGS', exercises: [] }); // con la base vacía no se sube nada (respaldoVacio.test.js)
  globalThis.fetch = vi.fn(async () => res(200, { files: [] }));
});
afterEach(async () => { vi.useRealTimers(); await new Promise((r) => setTimeout(r, 80)); });   // deja terminar las escrituras que el servicio no espera (la marca del intento, el error): no caen sobre la prueba siguiente

const mountTab = async (showNotify = vi.fn()) => {
  render(h(ConfirmProvider, null, h(DataBackupTab, { showNotify, onGoToHistory: () => {} })));
  await screen.findByText('Google Drive');
  return showNotify;
};
const connectBtn = () => screen.getByRole('button', { name: /Conectar con Google Drive/ });
const spinning = (btn) => !!btn.querySelector('.animate-spin');

describe('Ajustes → Datos → Google Drive', () => {
  it('popup cerrado: el spinner termina, sale el mensaje y queda fijo el último error bajo el botón', async () => {
    gis((cfg) => cfg.error_callback({ type: 'popup_closed' }));
    const showNotify = await mountTab();
    fireEvent.click(await screen.findByRole('button', { name: /Conectar con Google Drive/ }));
    await waitFor(() => expect(showNotify).toHaveBeenCalledWith(expect.stringMatching(/Cerraste o cancelaste la ventana de Google/), 'error'));
    await waitFor(() => expect(spinning(connectBtn())).toBe(false));
    expect(connectBtn().disabled).toBe(false); // se puede reintentar
    expect(await screen.findByText(/Último error de Drive/)).toBeTruthy();
    expect(screen.getByText(/Cerraste o cancelaste la ventana de Google/)).toBeTruthy();
    expect(showNotify.mock.calls[0][0]).not.toMatch(/Error: Error/);
    expect(showNotify).toHaveBeenCalledWith('Cerraste o cancelaste la ventana de Google.', 'error'); // el aviso va corto
    expect(screen.getByText(/Cerraste o cancelaste la ventana de Google\. Si viste un error en la ventana \(p\. ej\. origin_mismatch\), anótalo\./)).toBeTruthy(); // el detalle solo en la línea fija
  });

  it('popup bloqueado: mensaje claro y el botón vuelve', async () => {
    gis((cfg) => cfg.error_callback({ type: 'popup_failed_to_open' }));
    const showNotify = await mountTab();
    fireEvent.click(await screen.findByRole('button', { name: /Conectar con Google Drive/ }));
    await waitFor(() => expect(showNotify).toHaveBeenCalledWith(expect.stringMatching(/bloqueó la ventana de Google/), 'error'));
    await waitFor(() => expect(spinning(connectBtn())).toBe(false));
  });

  it('si Google nunca responde, el spinner termina solo con "Google no respondió"', async () => {
    gis(() => {});
    const showNotify = await mountTab();
    const btn = await screen.findByRole('button', { name: /Conectar con Google Drive/ });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(btn);
    await vi.advanceTimersByTimeAsync(svc.POPUP_TIMEOUT_MS + 10);
    vi.useRealTimers();
    await waitFor(() => expect(showNotify).toHaveBeenCalledWith('Google no respondió. Inténtalo de nuevo.', 'error'));
    await waitFor(() => expect(spinning(connectBtn())).toBe(false));
  });

  it('reintentar tras un fallo funciona (cada intento es independiente) y pasa a "Conectado" sin depender del correo', async () => {
    let n = 0;
    gis((cfg) => { n += 1; if (n === 1) cfg.error_callback({ type: 'popup_closed' }); else okToken(cfg); });
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/about') ? res(403, {}) : res(200, { files: [] }))); // sin correo
    const showNotify = await mountTab();
    fireEvent.click(await screen.findByRole('button', { name: /Conectar con Google Drive/ }));
    await waitFor(() => expect(spinning(connectBtn())).toBe(false));
    // El fallo deja un loadStatus() suelto (handleSignIn no lo espera): se espera a que termine (la línea del último error ya está en pantalla)
    // antes del segundo intento, para que no se mezcle con él.
    await screen.findByText(/Último error de Drive/);
    fireEvent.click(connectBtn());
    await screen.findByText('Conectado a Google Drive');
    // El texto de «Conectado» sale de loadStatus(); el aviso, un paso después (await loadStatus() → showNotify): se espera el aviso, no se asume el orden.
    await waitFor(() => expect(showNotify).toHaveBeenLastCalledWith('Conectado a Google Drive', 'success'));
    expect(screen.queryByRole('button', { name: /Conectar con Google Drive/ })).toBeNull();
    expect(screen.queryByText(/Último error de Drive/)).toBeNull(); // el éxito limpia el error
  });

  it('si la página se recargó con la ventana de Google abierta, al volver queda un mensaje genérico (no el silencio)', async () => {
    await repo.setSetting('driveSignInPending', { at: new Date().toISOString() });
    await mountTab();
    expect(await screen.findByText(/No se completó la conexión con Google\. Inténtalo de nuevo\./)).toBeTruthy();
    expect(screen.getByText(/Último error de Drive \(.* · interrupted\)/)).toBeTruthy();
    expect(await repo.getSetting('driveSignInPending')).toBeUndefined();
  });

  it('el último error fijo trae el código (para distinguir los casos sin consola)', async () => {
    gis((cfg) => cfg.error_callback({ type: 'popup_closed' }));
    await mountTab();
    fireEvent.click(await screen.findByRole('button', { name: /Conectar con Google Drive/ }));
    expect(await screen.findByText(/Último error de Drive \(.* · popup_closed\)/)).toBeTruthy();
  });

  it('con la sesión vigente y sin correo se ve "Conectado" y el estado del último respaldo', async () => {
    await setToken();
    await mountTab();
    await screen.findByText('Conectado a Google Drive');
    expect(screen.getByText('Aún no hay respaldos en Drive.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Respaldar ahora/ })).toBeTruthy();
  });

  it('con correo lo muestra al lado', async () => {
    await setToken({ email: 'yo@ejemplo.cl' });
    await mountTab();
    await screen.findByText('Conectado a Google Drive · yo@ejemplo.cl');
  });

  it('último respaldo fuera del teléfono: fecha en 24 h y días', async () => {
    await setToken(); await repo.setSetting('lastBackupDate', new Date(Date.now() - 3 * 86400000).toISOString());
    await mountTab();
    expect(await screen.findByText(/Último en Drive: .*\d{2}:\d{2}:\d{2} \(hace 3 días\)/)).toBeTruthy();
  });

  it('sesión vencida: lo dice, ofrece Reconectar, avisa que los automáticos están en pausa y no lista backups', async () => {
    await setToken({ expiresAt: Date.now() - 1000 });
    await mountTab();
    await screen.findByText('Drive conectado · sesión vencida');
    expect(screen.getByText(/Respaldos automáticos en pausa: reconecta/)).toBeTruthy();
    expect(globalThis.fetch).not.toHaveBeenCalledWith(expect.stringContaining('/files?q='), expect.anything());
    gis((cfg) => okToken(cfg, 'nuevo'));
    fireEvent.click(screen.getByRole('button', { name: 'Reconectar' }));
    await screen.findByText('Conectado a Google Drive');
  });

  it('"Respaldar ahora" con la sesión vencida reconecta en el mismo toque y sube', async () => {
    await setToken({ expiresAt: Date.now() - 1000 }); await repo.setSetting('googleFolderId', 'f1');
    const init = gis((cfg) => okToken(cfg, 'nuevo'));
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    const showNotify = await mountTab();
    fireEvent.click(await screen.findByRole('button', { name: /Respaldar ahora/ }));
    await waitFor(() => expect(showNotify).toHaveBeenCalledWith('Respaldo subido a Drive', 'success'));
    expect(init).toHaveBeenCalledTimes(1);
    expect(await repo.getSetting('lastBackupDate')).toBeTruthy();
  });

  it('un 401 al listar no se traga: muestra el motivo y el estado pasa a "vencida"', async () => {
    await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async () => res(401, { error: { message: 'Invalid Credentials' } }));
    await mountTab();
    expect(await screen.findByText(/No se pudieron leer tus respaldos de Drive: Tu sesión de Drive venció/)).toBeTruthy();
    await screen.findByText('Drive conectado · sesión vencida');
  });

  it('desconectar vuelve al botón "Conectar"', async () => {
    await setToken();
    await mountTab();
    fireEvent.click(await screen.findByText('Desconectar'));
    await screen.findByRole('button', { name: /Conectar con Google Drive/ });
  });
});

describe('banner posterior a la sesión: "Respaldar en Drive"', () => {
  const banner = (props = {}) => render(h(PostSessionBanner, { onSend: vi.fn(), onClose: vi.fn(), onCloseDrive: vi.fn(), ...props }));

  it('sin oferta no aparece nada de Drive', () => {
    banner();
    expect(screen.queryByText('Tu sesión de Drive venció')).toBeNull();
    expect(screen.getByText('¿Enviar el reporte al Coach?')).toBeTruthy();
  });

  it('con oferta: reconecta (gesto del usuario), sube el respaldo y lo confirma', async () => {
    await repo.setSetting('googleFolderId', 'f1');
    const init = gis((cfg) => okToken(cfg, 'nuevo'));
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    banner({ driveOffer: true });
    expect(screen.getByText('Tu sesión de Drive venció')).toBeTruthy();
    expect(screen.getByText('Este respaldo no se subió. Toca para reconectar y subirlo.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Respaldar en Drive' }));
    await screen.findByText('Respaldo subido a Drive');
    expect(init).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch.mock.calls.some(([u]) => String(u).includes('/upload/'))).toBe(true);
    expect(screen.queryByRole('button', { name: 'Respaldar en Drive' })).toBeNull();
  });

  it('confirmado el respaldo, la tarjeta de Drive se cierra sola (a los 2,5 s)', async () => {
    await repo.setSetting('googleFolderId', 'f1');
    gis((cfg) => okToken(cfg, 'nuevo'));
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    const onCloseDrive = vi.fn();
    banner({ driveOffer: true, onCloseDrive });
    fireEvent.click(screen.getByRole('button', { name: 'Respaldar en Drive' }));
    await screen.findByText('Respaldo subido a Drive');
    expect(onCloseDrive).not.toHaveBeenCalled();
    await waitFor(() => expect(onCloseDrive).toHaveBeenCalledTimes(1), { timeout: 4000 });
  });

  it('si falla muestra el motivo y deja Reintentar; el segundo intento sube', async () => {
    await repo.setSetting('googleFolderId', 'f1');
    let n = 0;
    gis((cfg) => { n += 1; if (n === 1) cfg.error_callback({ type: 'popup_failed_to_open' }); else okToken(cfg); });
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    banner({ driveOffer: true });
    fireEvent.click(screen.getByRole('button', { name: 'Respaldar en Drive' }));
    expect(await screen.findByText(/bloqueó la ventana de Google/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await screen.findByText('Respaldo subido a Drive');
  });

  it('dos toques en el mismo ciclo suben un solo respaldo (la guarda de reentrada; el popup ya se comparte)', async () => {
    await repo.setSetting('googleFolderId', 'f1');
    gis((cfg) => okToken(cfg, 'nuevo'));
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    banner({ driveOffer: true });
    const btn = screen.getByRole('button', { name: 'Respaldar en Drive' });
    await act(async () => { btn.click(); btn.click(); });
    await screen.findByText('Respaldo subido a Drive');
    expect(globalThis.fetch.mock.calls.filter(([u]) => String(u).includes('/upload/')).length).toBe(1);
  });

  it('dos toques en el mismo ciclo abren un solo popup', async () => {
    let popup; const init = gis((cfg) => { popup = cfg; }); // queda esperando
    banner({ driveOffer: true });
    const btn = screen.getByRole('button', { name: 'Respaldar en Drive' });
    await act(async () => { btn.click(); btn.click(); });
    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toContain('Respaldando…');
    // El servicio comparte el intento en curso entre pruebas (módulo): se cierra el popup para no dejarlo abierto (120 s) a las pruebas que vengan después.
    act(() => { popup.error_callback({ type: 'popup_closed' }); });
    await waitFor(() => expect(btn.disabled).toBe(false));
  });
});

describe('precarga del script de Google', () => {
  const scripts = () => [...document.head.querySelectorAll('script')].filter((x) => x.src.includes('accounts.google.com/gsi/client'));

  it('al mostrar Ajustes → Drive y al ofrecer "Respaldar en Drive" el script ya se está cargando (el popup necesita un gesto reciente)', async () => {
    await mountTab();
    await waitFor(() => expect(scripts().length).toBe(1));
    scripts()[0].onerror(); cleanup(); // la primera carga se da por fallida (el servicio también quita la etiqueta) para que la del banner vuelva a cargar
    await act(async () => { render(h(PostSessionBanner, { onSend: vi.fn(), onClose: vi.fn(), driveOffer: true })); });
    await waitFor(() => expect(scripts().length).toBe(1));
  });

  it('sin oferta el banner no carga nada de Google', async () => {
    await act(async () => { render(h(PostSessionBanner, { onSend: vi.fn(), onClose: vi.fn() })); });
    expect(scripts().length).toBe(0);
  });
});

describe('cierre de sesión y Drive', () => {
  const st = (id, w, r) => ({ id, type: 'normal', weight: w, reps: r, rpe: '', completed: true });
  const ex = [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: [st('s1', 80, 5)] }];
  const props = (over = {}) => ({
    session: { id: 'session-1795953600000', name: 'LEGS', routineId: null, startTime: new Date(Date.now() - 45 * 60000).toISOString() },
    safeRoutines: [], showNotify: vi.fn(), storeFinish: vi.fn(), setShowPostSessionBanner: vi.fn(), pendingDurationSave: null, setPendingDurationSave: vi.fn(),
    confirm: vi.fn(async () => true), setDriveBackupOffer: vi.fn(), ...over,
  });
  const close = async (p) => { const c = renderHook(() => useSessionClose(p)).result.current; await c.handleFinishMission('LEGS', ex, false); await new Promise((r) => setTimeout(r, 150)); };
  const uploads = () => globalThis.fetch.mock.calls.filter(([u]) => String(u).includes('/upload/')).length;

  it('sesión de Drive vencida al cerrar: ofrece "Respaldar en Drive" (no intenta abrir popup ni subir)', async () => {
    await setToken({ expiresAt: Date.now() - 1000 });
    const p = props(); await close(p);
    expect(p.setDriveBackupOffer).toHaveBeenLastCalledWith(true);
    expect(uploads()).toBe(0);
    expect(await db.history.count()).toBe(1);
  });

  it('sesión vigente: sube sola como hoy y no ofrece nada', async () => {
    await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    const p = props(); await close(p);
    expect(uploads()).toBe(1);
    expect(p.setDriveBackupOffer).not.toHaveBeenCalledWith(true);
  });

  it('sin Drive conectado: no hace nada de Drive', async () => {
    const p = props(); await close(p);
    expect(uploads()).toBe(0); expect(p.setDriveBackupOffer).not.toHaveBeenCalledWith(true);
  });

  it('Drive rechaza el token (401) al subir: ofrece reconectar, queda registrado y la sesión se guardó igual', async () => {
    await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async () => res(401, { error: { message: 'Invalid Credentials' } }));
    const p = props(); await close(p);
    expect(p.setDriveBackupOffer).toHaveBeenLastCalledWith(true);
    expect(await db.history.count()).toBe(1);
    expect((await svc.getDriveStatus()).state).toBe('expired');
  });

  it('otro fallo de Drive (sin red): sin toast ni oferta; queda en la línea de estado', async () => {
    await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    const p = props(); await close(p);
    expect(p.setDriveBackupOffer).not.toHaveBeenCalledWith(true);
    expect(p.showNotify).not.toHaveBeenCalledWith(expect.stringMatching(/Drive/), expect.anything());
    expect((await repo.getSetting('driveLastError')).code).toBe('network');
  });
});

describe('backup automático al abrir la app', () => {
  it('con la sesión vencida no intenta nada; con fallo no rompe y deja el error registrado', async () => {
    await setToken({ expiresAt: Date.now() - 1000 });
    renderHook(() => useAutoBackup(false));
    await new Promise((r) => setTimeout(r, 120));
    expect(globalThis.fetch).not.toHaveBeenCalled();
    await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async () => res(500, { error: { message: 'boom' } }));
    renderHook(() => useAutoBackup(false));
    await waitFor(async () => expect((await repo.getSetting('driveLastError'))?.code).toBe('http'));
  });
});

describe('editor de sesiones y Drive', () => {
  const session = { historyId: 'h1', name: 'LEGS', completedAt: '2026-11-27T22:02:48Z', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', sets: [{ id: 's1', type: 'normal', weight: 100, reps: 5, rpe: 8, completed: true }] }] };
  const save = async (onSaved) => {
    await db.history.add(session);
    render(h(SessionEditor, { session: { ...session }, onSaved, onCancel: () => {}, customExercises: [], addCustomExercise: () => {}, removeCustomExercise: () => {}, history: [] }));
    fireEvent.click(await screen.findByRole('button', { name: /Guardar cambios/ }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  };

  it('sin Drive: descarga el respaldo local como siempre', async () => {
    const onSaved = vi.fn(); await save(onSaved);
    expect(L.download).toBe(1); expect(onSaved.mock.calls[0][1]).toEqual({ driveNote: null });
  });

  it('Drive vigente y sube bien: no descarga nada', async () => {
    await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async (u) => (String(u).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    const onSaved = vi.fn(); await save(onSaved);
    expect(L.download).toBe(0); expect(onSaved.mock.calls[0][1]).toEqual({ driveNote: null });
  });

  it('Drive falla (401): la edición SE GUARDA igual, cae al respaldo local y avisa por qué', async () => {
    await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async () => res(401, { error: { message: 'Invalid Credentials' } }));
    const onSaved = vi.fn(); await save(onSaved);
    expect(L.download).toBe(1);
    expect(onSaved.mock.calls[0][1].driveNote).toBe('No se subió a Drive: Tu sesión de Drive venció. Toca Reconectar. Respaldo descargado en tu teléfono.');
    expect((await db.history.toArray())[0].updatedAt).toBeTruthy();
  });
});
