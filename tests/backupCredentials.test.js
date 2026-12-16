// @vitest-environment jsdom
// Los respaldos no llevan credenciales: createBackup excluye googleToken (y cualquier clave que parezca una credencial) y el estado
// de conexión a Drive de este teléfono; restaurar IGNORA esas claves del respaldo (los viejos aún las traen) y CONSERVA las del teléfono.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

let db; let svc; let sec;
beforeAll(async () => {
  ({ db } = await import('../src/db/database.js'));
  svc = await import('../src/services/backupService.js');
  sec = await import('../src/services/backupSecrets.js');
});
const TOKEN = { access_token: 'ya29.SECRETO-LOCAL', expiresAt: 1, email: 'yo@ejemplo.cl' };
const OLD_TOKEN = { access_token: 'ya29.SECRETO-DEL-RESPALDO-VIEJO', expiresAt: 1, email: 'otro@ejemplo.cl' };
const clear = () => Promise.all(db.tables.map((t) => t.clear()));
const settingsMap = async () => Object.fromEntries((await db.settings.toArray()).map((r) => [r.key, r.value]));
const sess = (id) => ({ historyId: id, name: 'LEGS', completedAt: '2026-11-27T22:00:00Z', exercises: [{ id: 'e', name: 'Sentadilla', equipment: 'barbell', sets: [{ weight: 100, reps: 5, completed: true }] }] });
beforeEach(async () => { await clear(); });

describe('createBackup: sin credenciales', () => {
  it('no incluye googleToken ni el token en ninguna parte del JSON, y deja el resto de los ajustes', async () => {
    await db.settings.bulkPut([
      { key: 'googleToken', value: TOKEN }, { key: 'barUnit', value: 'kg' }, { key: 'accent', value: 'amber' },
      { key: 'activeSession', value: { id: 'session-1', name: 'LEGS' } }, { key: 'lastBackupDate', value: '2026-12-01T10:00:00Z' },
    ]);
    await db.history.add(sess('a'));
    const b = await svc.createBackup();
    expect(b.data.settings.map((r) => r.key).sort()).toEqual(['accent', 'activeSession', 'barUnit', 'lastBackupDate']);
    expect(JSON.stringify(b)).not.toContain('SECRETO'); expect(JSON.stringify(b)).not.toContain('yo@ejemplo.cl'); expect(JSON.stringify(b)).not.toContain('googleToken');
    expect(b.counts.history).toBe(1);
    expect((await svc.validateBackup(b)).valid).toBe(true); // el checksum se calcula sobre los datos ya sin el token
  });
  it('tampoco el estado de conexión a Drive de este teléfono (carpeta, último error, intento en curso, id del último archivo)', async () => {
    await db.settings.bulkPut([{ key: 'googleFolderId', value: 'f1' }, { key: 'lastBackupDriveId', value: 'x' }, { key: 'driveLastError', value: { code: 'network' } }, { key: 'driveSignInPending', value: { at: 'now' } }, { key: 'barUnit', value: 'lb' }]);
    expect((await svc.createBackup()).data.settings.map((r) => r.key)).toEqual(['barUnit']);
  });
  it('cualquier clave que parezca una credencial se excluye, aunque sea nueva; las normales no', async () => {
    const secret = ['apiKey', 'api_key', 'client_secret', 'refreshToken', 'password', 'userPassword', 'bearer', 'authorization', 'someToken'];
    const normal = ['activeTab', 'accent', 'barWeight', 'author', 'inventory', 'modes', 'restBackgroundMode', 'showPreSessionPreview'];
    await db.settings.bulkPut([...secret, ...normal].map((key) => ({ key, value: 'x' })));
    expect((await svc.createBackup()).data.settings.map((r) => r.key).sort()).toEqual([...normal].sort());
  });
  it('el respaldo automático (el que se guarda en el teléfono) tampoco lo lleva', async () => {
    await db.settings.bulkPut([{ key: 'googleToken', value: TOKEN }, { key: 'barUnit', value: 'kg' }]);
    await svc.createAutoBackup('prueba');
    const [saved] = await db.backups.toArray();
    expect(JSON.stringify(saved)).not.toContain('SECRETO'); expect(saved.data.settings.map((r) => r.key)).toEqual(['barUnit']);
  });
});

describe('restoreFromBackup: no trae ni pisa el token del teléfono', () => {
  const backupWith = async (settings, extra = {}) => {
    const b = await svc.createBackup();
    const data = { ...b.data, settings, ...extra };
    return { ...b, data, checksum: undefined };
  };

  it('respaldo nuevo (sin token): el token y la carpeta locales se conservan y el resto se restaura', async () => {
    await db.settings.bulkPut([{ key: 'googleToken', value: TOKEN }, { key: 'googleFolderId', value: 'carpeta-local' }, { key: 'barUnit', value: 'kg' }]);
    const b = await svc.createBackup(); // barUnit kg, sin token
    await db.settings.bulkPut([{ key: 'barUnit', value: 'lb' }, { key: 'extra', value: 1 }]);
    await svc.restoreFromBackup(b);
    const s = await settingsMap();
    expect(s.googleToken).toEqual(TOKEN); expect(s.googleFolderId).toBe('carpeta-local');
    expect(s.barUnit).toBe('kg'); expect(s.extra).toBeUndefined(); // restaurar sigue reemplazando el resto
  });

  it('respaldo VIEJO que trae un token: se ignora, el local queda tal cual', async () => {
    await db.settings.bulkPut([{ key: 'googleToken', value: TOKEN }]);
    const old = await backupWith([{ key: 'googleToken', value: OLD_TOKEN }, { key: 'googleFolderId', value: 'carpeta-ajena' }, { key: 'driveLastError', value: { code: 'x' } }, { key: 'barUnit', value: 'lb' }]);
    await svc.restoreFromBackup(old);
    const s = await settingsMap();
    expect(s.googleToken).toEqual(TOKEN); expect(JSON.stringify(s)).not.toContain('DEL-RESPALDO-VIEJO');
    expect(s.googleFolderId).toBeUndefined(); expect(s.driveLastError).toBeUndefined(); // no había en el teléfono: no entran las del respaldo
    expect(s.barUnit).toBe('lb');
  });

  it('respaldo viejo con token y el teléfono SIN sesión de Drive: no queda ningún token', async () => {
    const old = await backupWith([{ key: 'googleToken', value: OLD_TOKEN }, { key: 'barUnit', value: 'lb' }]);
    await svc.restoreFromBackup(old);
    expect(await db.settings.get('googleToken')).toBeUndefined();
    expect((await settingsMap()).barUnit).toBe('lb');
  });

  it('respaldo sin la lista de ajustes: el resto se borra como siempre, pero el token local sobrevive', async () => {
    await db.settings.bulkPut([{ key: 'googleToken', value: TOKEN }, { key: 'barUnit', value: 'kg' }]);
    const b = await svc.createBackup(); const { settings, ...data } = b.data; // eslint-disable-line no-unused-vars
    await svc.restoreFromBackup({ ...b, data, checksum: undefined });
    const s = await settingsMap(); expect(s.googleToken).toEqual(TOKEN); expect(s.barUnit).toBeUndefined();
  });

  it('una clave que parece una credencial en un respaldo se ignora y la local se conserva', async () => {
    await db.settings.bulkPut([{ key: 'apiKey', value: 'LOCAL' }]);
    await svc.restoreFromBackup(await backupWith([{ key: 'apiKey', value: 'DEL-RESPALDO' }, { key: 'barUnit', value: 'kg' }]));
    expect((await settingsMap()).apiKey).toBe('LOCAL');
  });

  it('el resto de la restauración no cambia: historial, plantillas y bloques vuelven', async () => {
    await db.history.add(sess('a')); await db.routines.add({ routineId: 'r1', name: 'PULL', exercises: [] }); await db.blocks.add({ id: 'b1', name: 'B', status: 'draft' });
    await db.settings.put({ key: 'googleToken', value: TOKEN });
    const b = await svc.createBackup();
    await clear(); await db.settings.put({ key: 'googleToken', value: TOKEN }); await db.history.add(sess('otra'));
    await svc.restoreFromBackup(b);
    expect((await db.history.toArray()).map((h) => h.historyId)).toEqual(['a']);
    expect((await db.routines.toArray()).map((r) => r.name)).toEqual(['PULL']); expect((await db.blocks.toArray()).map((x) => x.id)).toEqual(['b1']);
    expect((await settingsMap()).googleToken).toEqual(TOKEN);
  });

  it('un respaldo con el checksum de antes (que incluía el token) sigue validando y restaurando', async () => {
    await db.settings.bulkPut([{ key: 'googleToken', value: OLD_TOKEN }, { key: 'barUnit', value: 'lb' }]);
    const legacyData = { history: [], routines: [], customExercises: [], settings: await db.settings.toArray(), logs: [], blocks: [], trash: [], exerciseMetadata: {}, preferences: {} };
    const legacy = { version: 1, appVersion: '14.1', timestamp: 'x', checksum: await (async () => { const b = new TextEncoder().encode(JSON.stringify(legacyData)); const h = await crypto.subtle.digest('SHA-256', b); return Array.from(new Uint8Array(h)).map((x) => x.toString(16).padStart(2, '0')).join(''); })(), data: legacyData };
    await db.settings.clear(); await db.settings.put({ key: 'googleToken', value: TOKEN });
    expect((await svc.validateBackup(legacy)).valid).toBe(true);
    await svc.restoreFromBackup(legacy);
    const s = await settingsMap(); expect(s.googleToken).toEqual(TOKEN); expect(s.barUnit).toBe('lb');
  });
});

describe('contrato de las claves excluidas', () => {
  it('googleToken está en la lista explícita (no depende solo del patrón por nombre) y las de conexión también', () => {
    expect(sec.SECRET_SETTING_KEYS).toContain('googleToken'); expect(sec.isSecretSetting('googleToken')).toBe(true);
    expect([...sec.DEVICE_ONLY_SETTING_KEYS].sort()).toEqual(['driveLastError', 'driveSignInPending', 'googleFolderId', 'lastBackupDriveId']);
    expect(sec.isSecretSetting('googleFolderId')).toBe(false); // no son secretos: son estado de este teléfono
  });
});

describe('respaldos viejos que se descargan como archivo', () => {
  it('sanitizeBackup quita las claves y recalcula el checksum (que valida); sin claves a quitar devuelve el mismo objeto', async () => {
    await db.settings.bulkPut([{ key: 'googleToken', value: OLD_TOKEN }, { key: 'barUnit', value: 'kg' }]);
    const clean = await svc.createBackup();
    const sha = async (str) => { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)); return Array.from(new Uint8Array(h)).map((x) => x.toString(16).padStart(2, '0')).join(''); };
    const dirtyData = { ...clean.data, settings: await db.settings.toArray() };
    const dirty = { ...clean, data: dirtyData, checksum: await sha(JSON.stringify(dirtyData)), trigger: 'x' }; // un automático de antes: su checksum es el de los datos CON el token
    expect((await svc.validateBackup(dirty)).valid).toBe(true);
    const out = await sec.sanitizeBackup(dirty, sha);
    expect(out.checksum).not.toBe(dirty.checksum);
    expect(JSON.stringify(out)).not.toContain('DEL-RESPALDO-VIEJO'); expect(out.data.settings.map((r) => r.key)).toEqual(['barUnit']);
    expect((await svc.validateBackup(out)).valid).toBe(true);
    expect(await sec.sanitizeBackup(clean, async () => 'x')).toBe(clean);
  });
  it('downloadAutoBackupAsFile baja el archivo SIN el token', async () => {
    const clean = await svc.createBackup();
    const dirty = { ...clean, trigger: 'session-completed', data: { ...clean.data, settings: [{ key: 'googleToken', value: OLD_TOKEN }, { key: 'barUnit', value: 'kg' }] } };
    let blob = null; const create = URL.createObjectURL; const revoke = URL.revokeObjectURL;
    URL.createObjectURL = (b) => { blob = b; return 'blob:x'; }; URL.revokeObjectURL = () => {};
    try { await svc.downloadAutoBackupAsFile(dirty); } finally { URL.createObjectURL = create; URL.revokeObjectURL = revoke; }
    const text = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsText(blob); });
    expect(text).not.toContain('DEL-RESPALDO-VIEJO'); expect(JSON.parse(text).data.settings.map((r) => r.key)).toEqual(['barUnit']);
  });
});

describe('clasificación de TODAS las claves de settings', () => {
  // Si agregas una clave nueva a settings, este test falla hasta que la clasifiques: o es una preferencia normal (va al respaldo) o es una
  // credencial / estado de conexión de este teléfono (se agrega a backupSecrets.js y NO va al respaldo).
  const NORMALES = new Set(['activeSession', 'showPreSessionPreview', 'restBackgroundMode', 'modes', 'lastBackupDate', 'inventory', 'historyMode',
    'globalIncrementOverrides', 'barWeight', 'barUnit', 'activeTab', 'activeModeId', 'accent', 'newDesign']);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
  it('cada clave literal de setSetting/getSetting/deleteSetting está clasificada', () => {
    const found = new Set();
    for (const f of walk('src')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\b(?:setSetting|getSetting|deleteSetting)\(\s*['"`]([A-Za-z0-9_.:-]+)['"`]/g)) found.add(m[1]);
    expect(found.size).toBeGreaterThan(10);
    const sinClasificar = [...found].filter((k) => !NORMALES.has(k) && !sec.isExcludedSetting(k));
    expect(sinClasificar).toEqual([]);
    const all = walk('src').map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    for (const k of ['googleToken', 'googleFolderId', 'lastBackupDriveId', 'driveLastError', 'driveSignInPending']) expect(all).toContain(`'${k}'`); // las excluidas existen de verdad
    for (const k of NORMALES) expect(sec.isExcludedSetting(k)).toBe(false); // y ninguna normal se excluye por error
  });
});
