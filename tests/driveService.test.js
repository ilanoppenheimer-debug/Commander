// @vitest-environment jsdom
// Drive: inicio de sesión (GIS) sin spinner infinito, estado conectado/vencido, errores de la API visibles y carpeta borrada.
// No se prueba OAuth real: GIS y fetch son dobles. Cada prueba recarga el módulo (el servicio guarda estado de módulo).
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

let svc; let repo; let errs; let db;
const fresh = async (clientId = 'test-client') => {
  vi.resetModules();
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', clientId);
  svc = await import('../src/services/googleDriveService.js');
  repo = await import('../src/db/repository.js');
  errs = await import('../src/services/driveErrors.js');
  ({ db } = await import('../src/db/database.js'));
  await Promise.all(db.tables.map((t) => t.clear()));
};
const res = (status, body = {}) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
const gis = (behave) => {
  const init = vi.fn((cfg) => ({ requestAccessToken: vi.fn(() => behave(cfg)) }));
  window.google = { accounts: { oauth2: { initTokenClient: init, revoke: vi.fn() } } };
  return init;
};
const okToken = (cfg, tok = 'tok1') => cfg.callback({ access_token: tok, expires_in: 3600 });
const setToken = (over = {}) => repo.setSetting('googleToken', { access_token: 'tok', expiresAt: Date.now() + 3600_000, email: null, ...over });
const lastError = () => repo.getSetting('driveLastError');

beforeEach(() => { delete window.google; document.head.querySelectorAll('script').forEach((s) => s.remove()); globalThis.fetch = vi.fn(async () => res(200, {})); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe('inicio de sesión', () => {
  it('éxito: guarda el token, pide el correo aparte (about.get, sin scopes nuevos) y queda "conectado"', async () => {
    await fresh();
    const init = gis((cfg) => okToken(cfg));
    globalThis.fetch = vi.fn(async (url) => (String(url).includes('/about') ? res(200, { user: { emailAddress: 'yo@ejemplo.cl' } }) : res(200, {})));
    expect(await svc.signInToGoogle()).toBe('tok1');
    expect(init.mock.calls[0][0].scope).toBe('https://www.googleapis.com/auth/drive.file');
    expect(String(globalThis.fetch.mock.calls[0][0])).toContain('drive/v3/about?fields=user(emailAddress)');
    const st = await svc.getDriveStatus();
    expect(st.state).toBe('connected'); expect(st.email).toBe('yo@ejemplo.cl');
    expect(await svc.isSignedIn()).toBe(true);
  });

  it('si el correo no se puede obtener, igual queda conectado (el estado no depende del correo)', async () => {
    await fresh(); gis((cfg) => okToken(cfg));
    globalThis.fetch = vi.fn(async () => { throw new TypeError('sin red'); });
    await svc.signInToGoogle();
    const st = await svc.getDriveStatus();
    expect(st.state).toBe('connected'); expect(st.email).toBeNull();
  });

  it('error de OAuth en el callback (access_denied): rechaza con mensaje claro y deja el último error', async () => {
    await fresh(); gis((cfg) => cfg.callback({ error: 'access_denied' }));
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ name: 'DriveError', code: 'access_denied', message: 'No diste permiso a Iron Cmdr para usar tu Drive.' });
    expect(await lastError()).toMatchObject({ code: 'access_denied', where: 'signin' });
    expect((await svc.getDriveStatus()).state).toBe('disconnected');
  });

  it.each([
    ['popup_failed_to_open', /bloqueó la ventana de Google/],
    ['popup_closed', /Cerraste o cancelaste la ventana de Google/],
  ])('error_callback %s: rechaza con su mensaje (antes era un spinner infinito)', async (type, msg) => {
    await fresh(); gis((cfg) => cfg.error_callback({ type }));
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ code: type, message: expect.stringMatching(msg) });
  });

  it('error_callback desconocido y error de Google no previsto: mensaje genérico con el código', async () => {
    await fresh(); gis((cfg) => cfg.error_callback({ type: 'unknown' }));
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ code: 'google_error', message: 'Google devolvió un error (unknown).' });
    await fresh(); gis((cfg) => cfg.callback({ error: 'invalid_client' }));
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ message: 'Google devolvió un error (invalid_client).' });
  });

  it('si Google nunca responde, el temporizador rechaza (no_response)', async () => {
    await fresh(); gis(() => {});
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const p = svc.signInToGoogle(); const settled = p.catch((e) => e);
    await vi.advanceTimersByTimeAsync(svc.POPUP_TIMEOUT_MS + 10);
    vi.useRealTimers();
    expect(await settled).toMatchObject({ code: 'no_response', message: 'No recibimos respuesta de Google. Inténtalo de nuevo.' });
  });

  it('cada intento usa su propio cliente y su propio callback: el segundo funciona aunque el primero haya fallado sin terminar', async () => {
    await fresh();
    let n = 0;
    const init = gis((cfg) => { n += 1; if (n === 1) cfg.error_callback({ type: 'popup_closed' }); else okToken(cfg, 'tok2'); });
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ code: 'popup_closed' });
    expect(await svc.signInToGoogle()).toBe('tok2');
    expect(init).toHaveBeenCalledTimes(2);
  });

  it('el callback tardío de un intento anterior no resuelve ni ensucia el intento siguiente', async () => {
    await fresh();
    const cfgs = [];
    gis((cfg) => { cfgs.push(cfg); });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const first = svc.signInToGoogle().catch((e) => e);
    await vi.advanceTimersByTimeAsync(svc.POPUP_TIMEOUT_MS + 10);
    vi.useRealTimers();
    expect((await first).code).toBe('no_response');
    const second = svc.signInToGoogle();
    await vi.waitFor(() => expect(cfgs.length).toBe(2));
    cfgs[0].callback({ access_token: 'viejo', expires_in: 3600 }); // llega tarde el del primero
    cfgs[1].callback({ access_token: 'nuevo', expires_in: 3600 });
    expect(await second).toBe('nuevo');
    expect((await repo.getSetting('googleToken')).access_token).toBe('nuevo');
  });

  it('dos llamadas seguidas comparten el intento en curso (un solo popup)', async () => {
    await fresh(); const init = gis((cfg) => okToken(cfg));
    const [a, b] = await Promise.all([svc.signInToGoogle(), svc.signInToGoogle()]);
    expect(a).toBe(b); expect(init).toHaveBeenCalledTimes(1);
  });

  it('si no se puede guardar la sesión, rechaza (save_failed) en vez de quedar sin resolver', async () => {
    await fresh(); gis((cfg) => okToken(cfg));
    vi.spyOn(repo, 'setSetting').mockImplementation(async (k) => { if (k === 'googleToken') throw new Error('disco lleno'); });
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ code: 'save_failed' });
  });

  it('el texto de popup_closed cubre cerrar y cancelar (GIS informa ambos igual), y también el nombre antiguo del código', async () => {
    await fresh(); gis((cfg) => cfg.callback({ error: 'popup_closed_by_user' }));
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ code: 'popup_closed', message: expect.stringContaining('Cerraste o cancelaste la ventana de Google') });
  });

  it.each([[{}], [{ expires_in: 3600 }], [undefined]])('respuesta sin token y sin error (%j): no es una conexión; siempre queda un mensaje genérico', async (resp) => {
    await fresh(); gis((cfg) => cfg.callback(resp));
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ code: 'not_completed', message: 'No se completó la conexión con Google. Inténtalo de nuevo.' });
    expect((await lastError()).message).toBe('No se completó la conexión con Google. Inténtalo de nuevo.');
    expect((await svc.getDriveStatus()).state).toBe('disconnected');
  });

  describe('intento interrumpido (la página se recarga con la ventana de Google abierta)', () => {
    it('la marca existe mientras el intento está abierto y se borra al terminar (éxito o fallo)', async () => {
      await fresh();
      let cfgRef; gis((cfg) => { cfgRef = cfg; });
      const p = svc.signInToGoogle();
      await vi.waitFor(async () => expect(await repo.getSetting('driveSignInPending')).toBeTruthy());
      cfgRef.callback({ access_token: 'tok', expires_in: 3600 });
      await p; expect(await repo.getSetting('driveSignInPending')).toBeUndefined();
      gis((cfg) => cfg.error_callback({ type: 'popup_closed' }));
      await expect(svc.signInToGoogle()).rejects.toBeTruthy(); expect(await repo.getSetting('driveSignInPending')).toBeUndefined();
    });

    it('sin intento vivo, una marca pendiente se convierte en un mensaje genérico y se borra', async () => {
      await fresh();
      await repo.setSetting('driveSignInPending', { at: new Date().toISOString() });
      expect(await svc.recoverInterruptedSignIn()).toBe(true);
      expect(await lastError()).toMatchObject({ code: 'interrupted', where: 'signin', message: 'No se completó la conexión con Google. Inténtalo de nuevo.' });
      expect(await repo.getSetting('driveSignInPending')).toBeUndefined();
      expect(await svc.recoverInterruptedSignIn()).toBe(false); // una sola vez
    });

    it('con un intento vivo en esta página no se considera interrumpido', async () => {
      await fresh(); gis(() => {});
      const p = svc.signInToGoogle().catch(() => {});
      await vi.waitFor(async () => expect(await repo.getSetting('driveSignInPending')).toBeTruthy());
      expect(await svc.recoverInterruptedSignIn()).toBe(false);
      expect(await lastError()).toBeUndefined();
      void p;
    });

    it('sin marca no hace nada', async () => { await fresh(); expect(await svc.recoverInterruptedSignIn()).toBe(false); expect(await lastError()).toBeUndefined(); });
  });

  it('sin client id configurado: no_client_id', async () => {
    await fresh('');
    await expect(svc.signInToGoogle()).rejects.toMatchObject({ code: 'no_client_id' });
  });
});

describe('carga del script de Google (GIS)', () => {
  const scripts = () => [...document.head.querySelectorAll('script')].filter((s) => s.src.includes('accounts.google.com/gsi/client'));

  it('onerror: rechaza (script_load), quita la etiqueta y el reintento vuelve a cargar', async () => {
    await fresh();
    const p = svc.signInToGoogle().catch((e) => e);
    await vi.waitFor(() => expect(scripts().length).toBe(1));
    scripts()[0].onerror();
    expect((await p).code).toBe('script_load');
    expect(scripts().length).toBe(0);
    const again = svc.signInToGoogle();
    await vi.waitFor(() => expect(scripts().length).toBe(1));
    gis((cfg) => okToken(cfg)); scripts()[0].onload();
    expect(await again).toBe('tok1');
  });

  it('script colgado: el tiempo se agota (script_timeout) y se puede reintentar', async () => {
    await fresh();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const p = svc.signInToGoogle().catch((e) => e);
    await vi.advanceTimersByTimeAsync(svc.GIS_LOAD_TIMEOUT_MS + 10);
    vi.useRealTimers();
    expect((await p).code).toBe('script_timeout');
    expect(scripts().length).toBe(0);
  });

  it('onload sin que exista google.accounts.oauth2 también es un error de carga', async () => {
    await fresh();
    const p = svc.signInToGoogle().catch((e) => e);
    await vi.waitFor(() => expect(scripts().length).toBe(1));
    scripts()[0].onload();
    expect((await p).code).toBe('script_load');
  });

  it('con el script ya cargado no se agrega otro', async () => {
    await fresh(); gis((cfg) => okToken(cfg));
    await svc.signInToGoogle();
    expect(scripts().length).toBe(0);
  });
});

describe('estado de Drive', () => {
  const day = 86_400_000;
  it('disconnected / connected / expired según el token guardado', async () => {
    await fresh();
    expect((await svc.getDriveStatus()).state).toBe('disconnected');
    await setToken(); expect((await svc.getDriveStatus()).state).toBe('connected');
    await setToken({ expiresAt: Date.now() + 30_000 }); expect((await svc.getDriveStatus()).state).toBe('expired'); // dentro del margen de 60 s
    await setToken({ expiresAt: Date.now() - 1000 }); expect((await svc.getDriveStatus()).state).toBe('expired');
    expect(await svc.isSignedIn()).toBe(false);
  });

  it('needsAttention: vencida, sin respaldos, respaldo viejo o error posterior al último respaldo', async () => {
    await fresh(); await setToken();
    expect((await svc.getDriveStatus()).needsAttention).toBe(true); // conectada pero sin respaldos aún
    await repo.setSetting('lastBackupDate', new Date().toISOString());
    expect(await svc.getDriveStatus()).toMatchObject({ needsAttention: false, daysSinceUpload: 0 });
    await repo.setSetting('lastBackupDate', new Date(Date.now() - 8 * day).toISOString());
    expect(await svc.getDriveStatus()).toMatchObject({ needsAttention: true, daysSinceUpload: 8 });
    await repo.setSetting('lastBackupDate', new Date(Date.now() - 2 * day).toISOString());
    expect((await svc.getDriveStatus()).needsAttention).toBe(false);
    await repo.setSetting('driveLastError', { at: new Date().toISOString(), code: 'network', message: 'x', where: 'api' });
    expect((await svc.getDriveStatus()).needsAttention).toBe(true);
    await repo.setSetting('driveLastError', { at: new Date(Date.now() - 5 * day).toISOString(), code: 'network', message: 'x', where: 'api' }); // anterior al último respaldo
    expect((await svc.getDriveStatus()).needsAttention).toBe(false);
    await setToken({ expiresAt: 0 }); expect((await svc.getDriveStatus()).needsAttention).toBe(true);
  });

  it('desconectada no pide atención y desconectar limpia sesión, carpeta y último error', async () => {
    await fresh();
    expect((await svc.getDriveStatus()).needsAttention).toBe(false);
    await setToken(); await repo.setSetting('googleFolderId', 'f'); await repo.setSetting('driveLastError', { at: new Date().toISOString(), code: 'x', message: 'm', where: 'api' });
    await svc.signOutFromGoogle();
    expect(await repo.getSetting('googleToken')).toBeUndefined(); expect(await repo.getSetting('googleFolderId')).toBeUndefined(); expect(await lastError()).toBeUndefined();
  });
});

describe('errores de la API de Drive (visibles, tipados y registrados)', () => {
  const call = () => svc.listBackups();
  const fails = async (status, body, code) => {
    await fresh(); await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async () => res(status, body));
    await expect(call()).rejects.toMatchObject({ name: 'DriveError', code, status });
    expect(await lastError()).toMatchObject({ code, where: 'api' });
  };

  it('401: sesión vencida; el token queda marcado y el estado pasa a "expired"', async () => {
    await fails(401, { error: { message: 'Invalid Credentials' } }, 'auth_expired');
    const st = await svc.getDriveStatus(); expect(st.state).toBe('expired'); expect(st.lastError.message).toBe('Tu sesión de Drive venció. Toca Reconectar.');
  });
  it('403 por cuota: sin espacio', async () => { await fails(403, { error: { message: 'x', errors: [{ reason: 'storageQuotaExceeded' }] } }, 'quota'); });
  it('403 otro: permiso rechazado, con el detalle de Drive', async () => {
    await fails(403, { error: { message: 'Insufficient Permission' } }, 'forbidden');
    expect((await lastError()).message).toContain('Insufficient Permission');
  });
  it('500: error de Drive con el código HTTP', async () => { await fails(500, { error: { message: 'Backend Error' } }, 'http'); expect((await lastError()).message).toContain('(500)'); });

  it('sin red (fetch lanza): network', async () => {
    await fresh(); await setToken(); await repo.setSetting('googleFolderId', 'f1');
    globalThis.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    await expect(call()).rejects.toMatchObject({ code: 'network' });
    expect(await lastError()).toMatchObject({ code: 'network' });
  });

  it('sin sesión: not_connected; con sesión vencida: auth_expired (sin llamar a Drive)', async () => {
    await fresh();
    await expect(call()).rejects.toMatchObject({ code: 'not_connected' });
    await setToken({ expiresAt: Date.now() - 1000 });
    await expect(call()).rejects.toMatchObject({ code: 'auth_expired' });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('un respaldo subido con éxito borra el último error y guarda la fecha', async () => {
    await fresh(); await setToken(); await repo.setSetting('googleFolderId', 'f1');
    await repo.setSetting('driveLastError', { at: new Date().toISOString(), code: 'network', message: 'x', where: 'api' });
    globalThis.fetch = vi.fn(async (url, opts) => (String(url).includes('/upload/') ? res(200, { id: 'a1', name: 'n' }) : res(200, { files: [] })));
    await svc.uploadBackup('{}', 'n.json');
    expect(await lastError()).toBeUndefined(); expect(await repo.getSetting('lastBackupDate')).toBeTruthy();
  });

  it('un fallo al rotar respaldos no tumba el respaldo ya subido', async () => {
    await fresh(); await setToken(); await repo.setSetting('googleFolderId', 'f1');
    let listed = 0;
    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes('/upload/')) return res(200, { id: 'a1', name: 'n' });
      listed += 1; return res(500, { error: { message: 'boom' } });
    });
    const file = await svc.performDriveBackup({ a: 1 });
    expect(file.id).toBe('a1'); expect(listed).toBeGreaterThan(0);
  });
});

describe('carpeta de backups en un teléfono nuevo (sin googleFolderId)', () => {
  const folders = (files) => vi.fn(async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('q=')) return res(200, { files });
    if (opts.method === 'POST') return res(200, { id: 'NUEVA' });
    return res(200, {});
  });
  const creates = () => globalThis.fetch.mock.calls.filter(([u, o]) => o?.method === 'POST' && !String(u).includes('/upload/'));

  it('busca por nombre y por tipo carpeta, sin papelera, ordenada por antigüedad', async () => {
    await fresh(); await setToken();
    globalThis.fetch = folders([{ id: 'F1', createdTime: '2026-01-01T00:00:00Z' }]);
    await svc.ensureBackupFolder();
    const q = decodeURIComponent(String(globalThis.fetch.mock.calls[0][0]));
    expect(q).toContain("name='Iron Commander Backups'"); expect(q).toContain("mimeType='application/vnd.google-apps.folder'");
    expect(q).toContain('trashed=false'); expect(q).toContain('orderBy=createdTime');
    expect(q).not.toContain('createdTime desc');
  });

  it('si ya existe, la reusa y NO crea otra; queda guardada', async () => {
    await fresh(); await setToken();
    globalThis.fetch = folders([{ id: 'F1', createdTime: '2026-01-01T00:00:00Z' }]);
    expect(await svc.ensureBackupFolder()).toBe('F1');
    expect(creates()).toHaveLength(0);
    expect(await repo.getSetting('googleFolderId')).toBe('F1');
  });

  it('si hay varias, usa la más antigua aunque Drive las devuelva en otro orden', async () => {
    await fresh(); await setToken();
    globalThis.fetch = folders([
      { id: 'NUEVA2', createdTime: '2026-06-01T00:00:00Z' },
      { id: 'ORIGINAL', createdTime: '2025-02-01T00:00:00Z' },
      { id: 'MEDIA', createdTime: '2026-01-01T00:00:00Z' },
    ]);
    expect(await svc.ensureBackupFolder()).toBe('ORIGINAL');
    expect(creates()).toHaveLength(0);
  });

  it('si no existe ninguna, crea una; con caché no consulta nada', async () => {
    await fresh(); await setToken();
    globalThis.fetch = folders([]);
    expect(await svc.ensureBackupFolder()).toBe('NUEVA');
    expect(creates()).toHaveLength(1);
    globalThis.fetch = vi.fn();
    expect(await svc.ensureBackupFolder()).toBe('NUEVA');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('carpeta de backups borrada en Drive', () => {
  const route = (state) => vi.fn(async (url, opts = {}) => {
    const u = String(url);
    state.calls.push(`${opts.method || 'GET'} ${u.includes('/upload/') ? 'upload' : u.includes('q=') ? (u.includes('in+parents') || u.includes('in%20parents') ? 'list' : 'buscar') : 'crear'}`);
    if (u.includes('/upload/')) { const parent = JSON.parse(opts.body.split('\r\n')[3]).parents[0]; return parent === 'vieja' && !state.viejaExiste ? res(404, { error: { message: 'File not found: vieja.' } }) : res(200, { id: 'a1', name: 'n' }); }
    if (u.includes('q=') && (u.includes('in+parents') || u.includes('in%20parents'))) return state.listaOk ? res(200, { files: [] }) : res(404, { error: { message: 'File not found' } });
    if (u.includes('q=')) return res(200, { files: [] });
    return res(200, { id: 'nueva' });
  });

  it('upload: 404 con la carpeta cacheada → limpia la caché, crea la carpeta de nuevo y reintenta UNA vez', async () => {
    await fresh(); await setToken(); await repo.setSetting('googleFolderId', 'vieja');
    const state = { calls: [], viejaExiste: false };
    globalThis.fetch = route(state);
    const file = await svc.uploadBackup('{}', 'n.json');
    expect(file.id).toBe('a1');
    expect(await repo.getSetting('googleFolderId')).toBe('nueva');
    expect(state.calls).toEqual(['POST upload', 'GET buscar', 'POST crear', 'POST upload']);
    expect(await lastError()).toBeUndefined(); // el éxito posterior limpia el 404 registrado
  });

  it('si el reintento también da 404, el error sale (no hay bucle)', async () => {
    await fresh(); await setToken(); await repo.setSetting('googleFolderId', 'vieja');
    globalThis.fetch = vi.fn(async (url) => (String(url).includes('/upload/') ? res(404, { error: { message: 'nope' } }) : String(url).includes('q=') ? res(200, { files: [] }) : res(200, { id: 'nueva' })));
    await expect(svc.uploadBackup('{}', 'n.json')).rejects.toMatchObject({ code: 'not_found' });
    expect(globalThis.fetch.mock.calls.filter(([u]) => String(u).includes('/upload/')).length).toBe(2);
  });

  it('un 404 sin carpeta cacheada no reintenta', async () => {
    await fresh(); await setToken();
    globalThis.fetch = vi.fn(async (url) => (String(url).includes('/upload/') ? res(404, {}) : String(url).includes('q=') ? res(200, { files: [] }) : res(200, { id: 'nueva' })));
    await expect(svc.uploadBackup('{}', 'n.json')).rejects.toMatchObject({ code: 'not_found' });
    expect(globalThis.fetch.mock.calls.filter(([u]) => String(u).includes('/upload/')).length).toBe(1);
  });

  it('listBackups también se recupera de la carpeta borrada', async () => {
    await fresh(); await setToken(); await repo.setSetting('googleFolderId', 'vieja');
    const state = { calls: [], listaOk: false };
    globalThis.fetch = vi.fn(async (url) => {
      const u = String(url);
      if (u.includes('in+parents') || u.includes('in%20parents')) { state.calls.push('list'); return state.calls.filter((c) => c === 'list').length === 1 ? res(404, {}) : res(200, { files: [{ id: 'x' }] }); }
      if (u.includes('q=')) return res(200, { files: [] });
      return res(200, { id: 'nueva' });
    });
    expect(await svc.listBackups()).toEqual([{ id: 'x' }]);
    expect(await repo.getSetting('googleFolderId')).toBe('nueva');
  });
});

describe('mensajes', () => {
  it('userMessage: los errores de Drive se muestran tal cual, sin el prefijo "Error: Error:"', async () => {
    await fresh();
    expect(errs.userMessage(new errs.DriveError('network', 'Sin conexión.'))).toBe('Sin conexión.');
    expect(errs.userMessage(new Error('boom'))).toBe('No se pudo completar la acción con Drive (boom).');
    expect(errs.userMessage(null)).toBe('No se pudo completar la acción con Drive.');
    expect(errs.userMessage(new errs.DriveError('x', ''))).toBe('No se completó la conexión con Google. Inténtalo de nuevo.'); // nunca un aviso vacío
  });
  it('ningún mensaje usa voseo', async () => {
    await fresh();
    for (const m of Object.values(errs.DRIVE_MESSAGES)) expect(m).not.toMatch(/\b(podés|tenés|hacé|tocá|conectá|inténtalo\b.*vos|revisá|permití|volvé|anotá)\b/i);
  });
});
