import { APP_VERSION } from '../constants/appVersion';
import React, { useState, useEffect, useRef } from 'react';
import {
  Cloud, CloudOff, Download, Upload, Trash2, RefreshCw, Database,
  AlertTriangle, Check, Loader2, Eye, EyeOff, X, HardDrive, FileInput
} from 'lucide-react';
import { buildFilename } from '../utils/downloadNaming';
import StrongImportWizard from './import/StrongImportWizard';
import DataReviewPanel from './dataReview/DataReviewPanel';
import TrashPanel from './TrashPanel';
import { Section, Disclosure } from './data/Collapsible';
import { autoBackupLabel } from '../utils/backupLabels';
import { useTrash } from '../db/hooks';
import Modal from './ui/Modal';
import { useConfirm } from './ui/ConfirmDialog';
import {
  signInToGoogle, signOutFromGoogle, isSignedIn, getDriveStatus, preloadGoogleAuth, recoverInterruptedSignIn,
  listBackups, downloadBackupFromDrive, performDriveBackup, SIN_DATOS
} from '../services/googleDriveService';
import { DriveError, userMessage } from '../services/driveErrors';
import {
  createBackup, downloadBackupAsFile, parseBackupFile,
  listAutoBackups, downloadAutoBackupAsFile,
} from '../services/backupService';
import { restaurar } from '../services/restore';
import { db } from '../db/database';
import { getDatabaseCounts, clearAllData } from '../db/repository';
import { clearReady } from '../utils/routineImport/readyRoutine';
import { getSetting, getCustomExercises, getAllHistory } from '../db/repository';
import { getRecentLogs, exportLogsAsText } from '../services/logger';
import { buildExerciseExport } from '../utils/exerciseExport';
import { fmtDateTime, fmtDate } from '../utils/dateFormat';
import { useAtras } from '../utils/atras';

// Líneas de estado de Drive: último respaldo fuera del teléfono (solo cuentan las subidas a Drive) y último error, que queda fijo
// hasta el siguiente éxito para poder diagnosticar sin consola.
function DriveStatusLines({ status }) {
  if (!status) return null;
  const { state, lastUploadAt, daysSinceUpload, lastError, needsAttention } = status;
  return (
    <>
      {state !== 'disconnected' && (
        <p className={`text-[10px] ${needsAttention ? 'text-amber-400' : 'text-slate-500'}`}>
          {lastUploadAt
            ? `Último en Drive: ${fmtDateTime(lastUploadAt)} (${daysSinceUpload === 0 ? 'hoy' : daysSinceUpload === 1 ? 'hace 1 día' : `hace ${daysSinceUpload} días`})`
            : 'Aún no hay respaldos en Drive.'}
          {state === 'expired' ? ' Respaldos automáticos en pausa: reconecta.' : ''}
        </p>
      )}
      {lastError && (
        <p className="text-[10px] text-red-400">Último error de Drive ({fmtDateTime(lastError.at)} · {lastError.code}): {lastError.message}{lastError.hint ? ` ${lastError.hint}` : ''}</p>
      )}
    </>
  );
}

export default function DataBackupTab({ showNotify, onGoToHistory }) {
  const confirm = useConfirm();
  const [driveStatus, setDriveStatus]     = useState(null); // { state: 'disconnected' | 'connected' | 'expired', email, lastUploadAt, lastError, needsAttention… }
  const [driveListError, setDriveListError] = useState(null);
  const [driveLoading, setDriveLoading]   = useState(false);
  const [showStrongWizard, setShowStrongWizard] = useState(false);
  const [driveBackups, setDriveBackups]   = useState([]);
  const [showAllBackups, setShowAllBackups] = useState(false);
  const [counts, setCounts]               = useState(null);
  // Qué se está restaurando (id de Drive, id del automático o 'archivo'): una a la vez.
  const [restaurando, setRestaurando]     = useState(null);
  const [escribiendo, setEscribiendo]     = useState(false); // ya confirmada: la pantalla queda bloqueada hasta recargar
  const [resetConfirm, setResetConfirm]   = useState('');
  const [showLogs, setShowLogs]           = useState(false);
  const [logs, setLogs]                   = useState([]);
  const [logFilter, setLogFilter]         = useState('all');
  const [autoBackups, setAutoBackups]     = useState([]);
  const fileInputRef = useRef(null);
  const [subiendo, setSubiendo] = useState(false);
  const [borrando, setBorrando] = useState(false);
  // «Atrás» no hace nada mientras se guarda, se restaura o se borra (capa vacía sobre Ajustes).
  useAtras(() => {}, { capa: 200, activo: subiendo || !!restaurando || borrando });
  const trash = useTrash();
  const trashCount = Array.isArray(trash) ? trash.length : 0;

  useEffect(() => {
    loadStatus();
    preloadGoogleAuth(); // el script de Google ya cargado cuando llegue el toque en "Conectar"
  }, []);

  const loadStatus = async () => {
    await recoverInterruptedSignIn().catch(() => {}); // un intento que se perdió (página recargada) deja su mensaje
    const [status, counts, autos] = await Promise.all([
      getDriveStatus().catch(() => null),
      getDatabaseCounts().catch(() => null),
      listAutoBackups().catch(() => []),
    ]);
    setDriveStatus(status);
    setCounts(counts);
    setAutoBackups(Array.isArray(autos) ? autos : []);
    if (status?.state === 'connected') loadDriveBackups();
    else { setDriveBackups([]); setDriveListError(null); }
  };

  const loadDriveBackups = async () => {
    try {
      const files = await listBackups();
      setDriveBackups(files);
      setDriveListError(null);
    } catch (e) {
      setDriveBackups([]);
      setDriveListError(userMessage(e));
      getDriveStatus().then(setDriveStatus).catch(() => {}); // un 401 deja el estado en "vencida"
    }
  };

  const handleSignIn = async () => {
    setDriveLoading(true);
    try {
      await signInToGoogle();
      await loadStatus();
      showNotify?.('Conectado a Google Drive', 'success');
    } catch (e) {
      showNotify?.(userMessage(e), 'error');
      loadStatus().catch(() => {}); // la línea de "último error" queda en pantalla
    } finally {
      setDriveLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutFromGoogle();
    setDriveStatus(null);
    loadStatus().catch(() => {});
    setDriveBackups([]);
    showNotify?.('Desconectado de Google Drive', 'info');
  };

  const handleDriveBackupNow = async () => {
    setDriveLoading(true);
    setSubiendo(true);
    try {
      // Con la sesión de Drive vencida, este toque (un gesto del usuario) abre el popup de Google y sigue con la subida.
      if (driveStatus?.state === 'expired') await signInToGoogle();
      const backup = await createBackup();
      const subido = await performDriveBackup(backup);
      await loadStatus();
      showNotify?.(subido ? 'Respaldo subido a Drive' : SIN_DATOS, subido ? 'success' : 'info');
    } catch (e) {
      showNotify?.(userMessage(e), 'error');
      loadStatus().catch(() => {});
    } finally {
      setDriveLoading(false);
      setSubiendo(false);
    }
  };

  const handleDownloadLocal = async () => {
    try {
      const filename = await downloadBackupAsFile();
      showNotify?.(`Descargado: ${filename}`, 'success');
    } catch (e) {
      showNotify?.('Error: ' + String(e), 'error');
    }
  };

  const handleReset = async () => {
    if (resetConfirm !== 'BORRAR') return;
    setBorrando(true);
    try {
      await downloadBackupAsFile(); // safety backup first
      await clearAllData();
      clearReady(); // la rutina lista vive fuera de la base
      showNotify?.('Listo. Recarga la app.', 'success');
    } catch (e) {
      showNotify?.('Error: ' + String(e), 'error');
    }
    setResetConfirm('');
    setBorrando(false);
  };

  // Los tres orígenes pasan por services/restore: validar → confirmar → copia → restaurar → recargar.
  const restaurarDesde = async (origen, leer, { conservar } = {}) => {
    if (restaurando) return;
    setRestaurando(origen);
    let recarga = false;
    try {
      const r = await restaurar({
        leer,
        conservar,
        confirmar: (message) => confirm({ title: '¿Restaurar este respaldo?', message, confirmLabel: 'Restaurar', danger: true }),
        alEscribir: () => setEscribiendo(true),
      });
      recarga = r.estado === 'restaurado';
      if (!recarga) setEscribiendo(false);
      if (r.estado === 'invalido') showNotify?.(`Ese respaldo no sirve: ${r.error}. No se cambió nada.`, 'error');
      if (r.estado === 'fallo') showNotify?.('No se pudo restaurar. No se cambió nada.', 'error');
      if (r.estado === 'sin-copia') await avisarSinCopia();
      if (r.estado === 'a-medias') await avisarAMedias(r.copiaId);
    } catch (e) {
      showNotify?.('Error restaurando: ' + (e instanceof DriveError ? e.message : (e?.message ?? String(e))), 'error');
    } finally {
      if (!recarga) { setEscribiendo(false); setRestaurando(null); loadStatus().catch(() => {}); }
    }
  };

  const avisarSinCopia = async () => {
    const descargar = await confirm({
      title: 'Respaldo sin restaurar',
      message: 'No se pudo guardar la copia. No se cambió nada.',
      confirmLabel: 'Descargar un respaldo',
      cancelLabel: 'Cerrar',
    });
    if (descargar) await handleDownloadLocal();
  };

  const avisarAMedias = async (copiaId) => {
    const descargar = await confirm({
      title: 'Restauración incompleta',
      message: 'No se pudo restaurar todo. La copia de antes de restaurar está en Respaldos automáticos.',
      confirmLabel: 'Descargar la copia',
      cancelLabel: 'Cerrar',
    });
    if (descargar) await downloadAutoBackupAsFile(await db.backups.get(copiaId));
  };

  const handleRestoreFromDrive = (fileId) => restaurarDesde(fileId, () => downloadBackupFromDrive(fileId));

  const handleRestoreFromFile = async (file) => {
    if (!file) return;
    await restaurarDesde('archivo', () => parseBackupFile(file));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRestoreAutoBackup = (backup) => restaurarDesde(backup.id, async () => {
    const entry = await db.backups.get(backup.id);
    if (!entry) throw new Error('Respaldo no encontrado');
    return entry;
  }, { conservar: backup.id });

  const handleShowLogs = async () => {
    const recent = await getRecentLogs(100);
    setLogs(recent);
    setShowLogs(true);
  };

  const handleExportLogs = async () => {
    const text = await exportLogsAsText();
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildFilename('logs', '', 'txt');
    a.click();
    URL.revokeObjectURL(url);
  };

  // Exercise list (families -> variants -> implements), same download pattern as the logs.
  const handleExportExercises = async () => {
    const [custom, history] = await Promise.all([getCustomExercises(), getAllHistory()]);
    const { text } = buildExerciseExport({ customExercises: custom, history });
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildFilename('ejercicios', '', 'txt');
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleBackups = showAllBackups ? driveBackups : driveBackups.slice(0, 5);
  const filteredLogs = logFilter === 'all' ? logs : logs.filter(l => l.level === logFilter);

  return (
    <div className="space-y-6">

      <Section id="respaldos" title="Respaldos" defaultOpen>
      {/* Google Drive */}
      <section>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Cloud size={14} /> Google Drive
        </h3>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-4">
          {driveStatus && driveStatus.state !== 'disconnected' ? (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${driveStatus.state === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                  <span className={`text-xs font-bold ${driveStatus.state === 'connected' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {driveStatus.state === 'connected'
                      ? `Conectado a Google Drive${driveStatus.email ? ` · ${driveStatus.email}` : ''}`
                      : 'Drive conectado · sesión vencida'}
                  </span>
                </div>
                <button onClick={handleSignOut} className="text-[10px] text-slate-500 hover:text-red-400 transition">Desconectar</button>
              </div>

              <DriveStatusLines status={driveStatus} />

              {driveStatus.state === 'expired' && (
                <button
                  onClick={handleSignIn}
                  disabled={driveLoading}
                  className="w-full py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-black font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition"
                >
                  {driveLoading ? <Loader2 size={14} className="animate-spin" /> : <Cloud size={14} />}
                  Reconectar
                </button>
              )}

              <button
                onClick={handleDriveBackupNow}
                disabled={driveLoading}
                className="w-full py-2 bg-accent-600 hover:bg-accent-500 disabled:opacity-50 text-black font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition"
              >
                {driveLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                Respaldar ahora
              </button>

              {driveListError && (
                <p className="text-[11px] text-red-400">No se pudieron leer tus respaldos de Drive: {driveListError}</p>
              )}

              {driveBackups.length > 0 && (
                <Disclosure title="Respaldos en Drive" count={driveBackups.length} testId="drive-backups">
                  <div className="space-y-1">
                    {visibleBackups.map((f) => (
                      <div key={f.id} className="flex items-center justify-between bg-slate-900 rounded-lg px-3 py-2 text-[11px]">
                        <div>
                          <div className="text-slate-300 font-mono truncate max-w-[180px]">{f.name}</div>
                          <div className="text-slate-600">{fmtDate(f.createdTime)}</div>
                        </div>
                        <button
                          onClick={() => handleRestoreFromDrive(f.id)}
                          disabled={!!restaurando || subiendo}
                          className="text-accent-400 hover:text-accent-300 font-bold transition flex items-center gap-1"
                        >
                          {restaurando === f.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                          Restaurar
                        </button>
                      </div>
                    ))}
                  </div>
                  {driveBackups.length > 5 && (
                    <button onClick={() => setShowAllBackups(v => !v)} className="text-[10px] text-slate-500 hover:text-white mt-2 w-full text-center">
                      {showAllBackups ? 'Ver menos' : `Ver todos (${driveBackups.length})`}
                    </button>
                  )}
                </Disclosure>
              )}
            </>
          ) : (
            <>
            <button
              onClick={handleSignIn}
              disabled={driveLoading || !import.meta.env.VITE_GOOGLE_CLIENT_ID}
              className="w-full py-3 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-bold text-sm rounded-lg flex items-center justify-center gap-2 transition border border-slate-600"
            >
              {driveLoading ? <Loader2 size={16} className="animate-spin" /> : <Cloud size={16} />}
              {import.meta.env.VITE_GOOGLE_CLIENT_ID ? 'Conectar con Google Drive' : 'Configura VITE_GOOGLE_CLIENT_ID primero'}
            </button>
            <DriveStatusLines status={driveStatus} />
            </>
          )}
        </div>
      </section>

      {/* Local backup */}
      <section>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <HardDrive size={14} /> En este teléfono
        </h3>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-2">
          <button onClick={handleDownloadLocal} className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition border border-slate-600">
            <Download size={14} /> Descargar respaldo
          </button>
          <label className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition border border-slate-600 cursor-pointer">
            <Upload size={14} /> Restaurar desde archivo
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" disabled={!!restaurando || subiendo} onChange={(e) => handleRestoreFromFile(e.target.files?.[0])} />
          </label>
        </div>
      </section>

      {/* Auto-backups */}
      <section>
        <Disclosure title="Automáticos" count={autoBackups.length} testId="auto-backups">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-3">
          <p className="text-[10px] text-slate-500">
            Al terminar cada sesión y antes de cada cambio grande. Se guardan los últimos 7 de cada tipo.
          </p>
          {autoBackups.length === 0 ? (
            <p className="text-slate-600 text-sm text-center py-2">Aún no hay.</p>
          ) : (
            <ul className="space-y-1">
              {autoBackups.map(b => (
                <li key={b.id} className="flex items-center justify-between bg-slate-900/50 rounded-lg px-3 py-2">
                  <div>
                    <div className="text-[11px] text-slate-300">{fmtDateTime(b.createdAt)}</div>
                    <div className="text-[10px] text-slate-500">{autoBackupLabel(b.trigger)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => downloadAutoBackupAsFile(b)}
                      className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg border border-slate-700 hover:border-slate-500 transition"
                      title="Descargar"
                    >
                      <Download size={12} />
                    </button>
                    <button
                      onClick={() => handleRestoreAutoBackup(b)}
                      disabled={!!restaurando || subiendo}
                      className="p-1.5 text-accent-400 hover:text-accent-300 bg-slate-800 rounded-lg border border-slate-700 hover:border-accent-500/50 transition disabled:opacity-50"
                      title="Restaurar"
                    >
                      {restaurando === b.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        </Disclosure>
      </section>

      </Section>

      <Section id="mantenimiento" title="Mantenimiento" summary={trashCount > 0 ? `Papelera ${trashCount}` : null}>
        {/* Revisar datos: reemplaza los paneles de limpieza de taxonomía (fase 2) y de orden de plantillas; nunca corre sola */}
        <DataReviewPanel showNotify={showNotify} onGoToHistory={onGoToHistory} />

        <TrashPanel showNotify={showNotify} />

      {/* Tus datos: conteos en una línea, logs y exportar ejercicios */}
      {counts && (
        <section>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Database size={14} /> Tus datos
          </h3>
          <p className="text-xs text-slate-300 mb-2" data-testid="data-counts">
            {counts.history} {counts.history === 1 ? 'sesión' : 'sesiones'} · {counts.routines} {counts.routines === 1 ? 'rutina' : 'rutinas'} · {counts.customExercises} {counts.customExercises === 1 ? 'propio' : 'propios'}
          </p>
          <div className="flex gap-2">
            <button onClick={handleShowLogs} className="flex-1 py-2 text-[10px] font-bold text-slate-400 bg-slate-900 rounded-lg border border-slate-700 hover:border-slate-500 flex items-center justify-center gap-1 transition">
              <Eye size={12} /> Ver logs ({counts.logs})
            </button>
            <button onClick={handleExportLogs} className="flex-1 py-2 text-[10px] font-bold text-slate-400 bg-slate-900 rounded-lg border border-slate-700 hover:border-slate-500 flex items-center justify-center gap-1 transition">
              <Download size={12} /> Exportar logs
            </button>
          </div>
          <div className="mt-2">
            <button onClick={handleExportExercises} data-testid="export-exercises" className="w-full py-2 text-[10px] font-bold text-slate-400 bg-slate-900 rounded-lg border border-slate-700 hover:border-slate-500 flex items-center justify-center gap-1 transition">
              <Download size={12} /> Exportar ejercicios
            </button>
          </div>
        </section>
      )}

      {/* Import from Strong */}
      <section>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <FileInput size={14} /> Importar
        </h3>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-2">
          <button
            onClick={() => setShowStrongWizard(true)}
            className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition border border-slate-600"
          >
            <Upload size={14} /> Importar desde Strong app
          </button>
          <p className="text-[10px] text-slate-500 text-center">Tu historial de Strong (.csv)</p>
        </div>
      </section>

      {/* Zona de peligro: siempre cerrada (no se recuerda) */}
      <Disclosure title="Zona de peligro" danger testId="danger-zone">
        <div className="bg-red-950/20 rounded-xl border border-red-900/50 p-4 space-y-3">
          <p className="text-[11px] text-red-300/70">
            Antes de resetear se descarga un respaldo. Escribe <span className="font-mono font-bold text-red-400">BORRAR</span> para confirmar.
          </p>
          <input
            type="text"
            value={resetConfirm}
            onChange={(e) => setResetConfirm(e.target.value)}
            placeholder="Escribe BORRAR"
            className="w-full bg-slate-950 border border-red-900/50 rounded-lg p-2 text-white text-sm font-mono focus:border-red-500 focus:outline-none"
          />
          <button
            onClick={handleReset}
            disabled={resetConfirm !== 'BORRAR'}
            className="w-full py-2 bg-red-700 hover:bg-red-600 disabled:opacity-30 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition"
          >
            <Trash2 size={14} /> Resetear toda la app
          </button>
        </div>
      </Disclosure>
      </Section>

      <p className="text-[10px] text-slate-600 text-center pt-2" data-testid="app-version">Versión {APP_VERSION}</p>

      {showStrongWizard && (
        <StrongImportWizard
          onClose={() => setShowStrongWizard(false)}
          onGoToHistory={() => { setShowStrongWizard(false); onGoToHistory?.(); }}
        />
      )}

      {escribiendo && (
        <Modal isOpen onClose={() => {}} atras={() => {}} closeOnBackdrop={false} closeOnEscape={false} capa="z-[230]" size="sm" align="center">
          <div role="status" data-testid="restaurando" className="bg-slate-900 rounded-2xl border border-slate-700 p-5 flex items-center justify-center gap-3 text-sm font-bold text-white">
            <Loader2 size={18} className="animate-spin" /> Restaurando…
          </div>
        </Modal>
      )}

      {/* Logs modal */}
      {showLogs && (
        <Modal isOpen onClose={() => setShowLogs(false)} atras={() => setShowLogs(false)} size="2xl">
          <div className="bg-slate-900 w-full max-h-[85vh] rounded-t-2xl sm:rounded-2xl border border-slate-700 flex flex-col">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold text-white">Logs del sistema</h3>
              <button onClick={() => setShowLogs(false)} className="p-1 text-slate-400 hover:text-white"><X size={18} /></button>
            </div>
            <div className="flex gap-1 p-3 border-b border-slate-800 shrink-0">
              {['all', 'error', 'warn', 'info', 'debug'].map(l => (
                <button key={l} onClick={() => setLogFilter(l)} className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${logFilter === l ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-white'}`}>{l}</button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px] space-y-1">
              {filteredLogs.length === 0 ? (
                <p className="text-slate-600 text-center py-8">Sin logs</p>
              ) : (
                filteredLogs.map((l, i) => (
                  <div key={i} className={`px-2 py-1 rounded ${l.level === 'error' ? 'bg-red-950/30 text-red-300' : l.level === 'warn' ? 'bg-amber-950/30 text-amber-300' : 'text-slate-400'}`}>
                    <span className="text-slate-600">[{l.timestamp?.slice(11,19)}]</span>{' '}
                    <span className="font-bold uppercase">[{l.level}]</span>{' '}
                    {l.message}
                  </div>
                ))
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
