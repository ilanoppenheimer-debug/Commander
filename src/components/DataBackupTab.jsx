import React, { useState, useEffect, useRef } from 'react';
import {
  Cloud, CloudOff, Download, Upload, Trash2, RefreshCw, Database,
  AlertTriangle, Check, Loader2, Eye, EyeOff, X, HardDrive, FileInput, History
} from 'lucide-react';
import { buildFilename } from '../utils/downloadNaming';
import StrongImportWizard from './import/StrongImportWizard';
import TaxonomyMigrationPanel from './TaxonomyMigrationPanel';
import DataReviewPanel from './dataReview/DataReviewPanel';
import RoutineDedupePanel from './RoutineDedupePanel';
import TrashPanel from './TrashPanel';
import Modal from './ui/Modal';
import { useConfirm } from './ui/ConfirmDialog';
import {
  signInToGoogle, signOutFromGoogle, isSignedIn, getDriveStatus, preloadGoogleAuth, recoverInterruptedSignIn,
  listBackups, downloadBackupFromDrive, performDriveBackup
} from '../services/googleDriveService';
import { DriveError, userMessage } from '../services/driveErrors';
import {
  createBackup, downloadBackupAsFile, parseBackupFile,
  validateBackup, restoreFromBackup,
  createAutoBackup, listAutoBackups, restoreFromAutoBackup, downloadAutoBackupAsFile,
} from '../services/backupService';
import { getDatabaseCounts, clearAllData } from '../db/repository';
import { getSetting, getCustomExercises, getAllHistory } from '../db/repository';
import { getRecentLogs, exportLogsAsText } from '../services/logger';
import { buildExerciseExport } from '../utils/exerciseExport';
import { fmtDateTime, fmtDate } from '../utils/dateFormat';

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
            ? `Último respaldo fuera del teléfono: ${fmtDateTime(lastUploadAt)} (${daysSinceUpload === 0 ? 'hoy' : daysSinceUpload === 1 ? 'hace 1 día' : `hace ${daysSinceUpload} días`})`
            : 'Aún no hay respaldos en Drive.'}
          {state === 'expired' ? ' Los respaldos automáticos están en pausa hasta que reconectes.' : ''}
        </p>
      )}
      {lastError && (
        <p className="text-[10px] text-red-400">Último error de Drive ({fmtDateTime(lastError.at)} · {lastError.code}): {lastError.message}</p>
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
  const [restoring, setRestoring]         = useState(false);
  const [restoreSource, setRestoreSource] = useState(null);
  const [resetConfirm, setResetConfirm]   = useState('');
  const [showLogs, setShowLogs]           = useState(false);
  const [logs, setLogs]                   = useState([]);
  const [logFilter, setLogFilter]         = useState('all');
  const [autoBackups, setAutoBackups]     = useState([]);
  const [restoringAuto, setRestoringAuto] = useState(null);
  const fileInputRef = useRef(null);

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
    try {
      // Con la sesión de Drive vencida, este toque (un gesto del usuario) abre el popup de Google y sigue con la subida.
      if (driveStatus?.state === 'expired') await signInToGoogle();
      const backup = await createBackup();
      await performDriveBackup(backup);
      await loadStatus();
      showNotify?.('Backup subido a Drive', 'success');
    } catch (e) {
      showNotify?.(userMessage(e), 'error');
      loadStatus().catch(() => {});
    } finally {
      setDriveLoading(false);
    }
  };

  const handleRestoreFromDrive = async (fileId) => {
    setRestoreSource(fileId);
    setRestoring(true);
    try {
      const backup = await downloadBackupFromDrive(fileId);
      const before = await createBackup();
      await restoreFromBackup(backup);
      showNotify?.('Datos restaurados. Recarga la página para ver los cambios.', 'success');
    } catch (e) {
      showNotify?.('Error restaurando: ' + (e instanceof DriveError ? e.message : String(e)), 'error');
    } finally {
      setRestoring(false);
      setRestoreSource(null);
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

  const handleRestoreFromFile = async (file) => {
    if (!file) return;
    setRestoring(true);
    try {
      const backup = await parseBackupFile(file);
      const v = await validateBackup(backup);
      if (!v.valid) throw new Error(v.error);
      await createBackup(); // pre-restore safety backup
      await restoreFromBackup(backup);
      showNotify?.('Datos restaurados. Recarga la página.', 'success');
    } catch (e) {
      showNotify?.('Error: ' + String(e), 'error');
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (resetConfirm !== 'BORRAR') return;
    try {
      await downloadBackupAsFile(); // safety backup first
      await clearAllData();
      showNotify?.('App reseteada. Recarga la página.', 'success');
    } catch (e) {
      showNotify?.('Error: ' + String(e), 'error');
    }
    setResetConfirm('');
  };

  const handleRestoreAutoBackup = async (backup) => {
    const confirmed = await confirm({
      title: '¿Restaurar este respaldo?',
      message: `Esto reemplazará tus datos actuales con el respaldo del ${fmtDateTime(backup.createdAt)}.\nSe creará un respaldo de seguridad antes de continuar.`,
      confirmLabel: 'Restaurar',
      danger: true,
    });
    if (!confirmed) return;
    setRestoringAuto(backup.id);
    try {
      await restoreFromAutoBackup(backup.id);
      showNotify?.('Datos restaurados. Recarga la página para ver los cambios.', 'success');
      await loadStatus();
    } catch (e) {
      showNotify?.('Error restaurando: ' + String(e), 'error');
    } finally {
      setRestoringAuto(null);
    }
  };

  const handleCleanLocalStorage = async () => {
    const confirmed = await confirm({
      title: '¿Borrar el localStorage antiguo?',
      message: 'Esto eliminará el localStorage IronSuiteDataV14 que se mantiene como respaldo desde la migración.\nSolo hacelo si confirmaste que todo funciona bien con la nueva base de datos.',
      confirmLabel: 'Eliminar',
      danger: true,
    });
    if (!confirmed) return;
    localStorage.removeItem('IronSuiteDataV14');
    localStorage.removeItem('ironCmdrExMeta');
    showNotify?.('localStorage antiguo eliminado.', 'success');
  };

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
                Crear backup ahora
              </button>

              {driveListError && (
                <p className="text-[11px] text-red-400">No pude leer tus backups de Drive: {driveListError}</p>
              )}

              {driveBackups.length > 0 && (
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold mb-2">Backups en Drive</div>
                  <div className="space-y-1">
                    {visibleBackups.map((f) => (
                      <div key={f.id} className="flex items-center justify-between bg-slate-900 rounded-lg px-3 py-2 text-[11px]">
                        <div>
                          <div className="text-slate-300 font-mono truncate max-w-[180px]">{f.name}</div>
                          <div className="text-slate-600">{fmtDate(f.createdTime)}</div>
                        </div>
                        <button
                          onClick={() => handleRestoreFromDrive(f.id)}
                          disabled={restoring && restoreSource === f.id}
                          className="text-accent-400 hover:text-accent-300 font-bold transition flex items-center gap-1"
                        >
                          {restoring && restoreSource === f.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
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
                </div>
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
          <HardDrive size={14} /> Backup Local
        </h3>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-2">
          <button onClick={handleDownloadLocal} className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition border border-slate-600">
            <Download size={14} /> Descargar backup a disco
          </button>
          <label className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition border border-slate-600 cursor-pointer">
            <Upload size={14} /> Restaurar desde archivo
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={(e) => handleRestoreFromFile(e.target.files?.[0])} />
          </label>
        </div>
      </section>

      {/* One-off exercise taxonomy cleanup (phase 2) — never runs by itself */}
      <DataReviewPanel showNotify={showNotify} onGoToHistory={onGoToHistory} />

      <TaxonomyMigrationPanel showNotify={showNotify} />

      {/* One-off routine dedupe — never runs by itself, hides once applied */}
      <TrashPanel showNotify={showNotify} />

      <RoutineDedupePanel showNotify={showNotify} />

      {/* Counters */}
      {counts && (
        <section>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Database size={14} /> Base de Datos
          </h3>
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 grid grid-cols-2 gap-3">
            {[
              { label: 'Sesiones', value: counts.history },
              { label: 'Rutinas', value: counts.routines },
              { label: 'Ejercicios Custom', value: counts.customExercises },
              { label: 'Logs', value: counts.logs },
            ].map(({ label, value }) => (
              <div key={label} className="bg-slate-900 rounded-lg p-3 text-center">
                <div className="text-2xl font-black text-white">{value}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider">{label}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button onClick={handleShowLogs} className="flex-1 py-2 text-[10px] font-bold text-slate-400 bg-slate-900 rounded-lg border border-slate-700 hover:border-slate-500 flex items-center justify-center gap-1 transition">
              <Eye size={12} /> Ver logs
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

      {/* Auto-backups */}
      <section>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <History size={14} /> Respaldos automáticos
        </h3>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-3">
          <p className="text-[10px] text-slate-500">
            Se crea uno automáticamente al finalizar cada sesión. Se mantienen los últimos 7.
          </p>
          {autoBackups.length === 0 ? (
            <p className="text-slate-600 text-sm text-center py-2">Aún no hay respaldos automáticos.</p>
          ) : (
            <ul className="space-y-1">
              {autoBackups.map(b => (
                <li key={b.id} className="flex items-center justify-between bg-slate-900/50 rounded-lg px-3 py-2">
                  <div>
                    <div className="text-[11px] text-slate-300">{fmtDateTime(b.createdAt)}</div>
                    <div className="text-[10px] text-slate-500 capitalize">{b.trigger?.replace(/-/g, ' ')}</div>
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
                      disabled={restoringAuto === b.id}
                      className="p-1.5 text-accent-400 hover:text-accent-300 bg-slate-800 rounded-lg border border-slate-700 hover:border-accent-500/50 transition disabled:opacity-50"
                      title="Restaurar"
                    >
                      {restoringAuto === b.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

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
          <p className="text-[10px] text-slate-500 text-center">Trae tu historial de Strong app (.csv)</p>
        </div>
      </section>

      {showStrongWizard && (
        <StrongImportWizard
          onClose={() => setShowStrongWizard(false)}
          onGoToHistory={() => { setShowStrongWizard(false); onGoToHistory?.(); }}
        />
      )}

      {/* Danger zone */}
      <section>
        <h3 className="text-xs font-bold text-red-500/80 uppercase tracking-wider mb-3 flex items-center gap-2">
          <AlertTriangle size={14} /> Zona de Peligro
        </h3>
        <div className="bg-red-950/20 rounded-xl border border-red-900/50 p-4 space-y-3">
          <button
            onClick={handleCleanLocalStorage}
            className="w-full py-2 bg-slate-900 border border-amber-700/50 text-amber-300/80 font-bold text-xs rounded-lg flex items-center justify-center gap-2 hover:border-amber-500/70 hover:text-amber-200 transition"
          >
            <Trash2 size={14} /> Eliminar respaldo localStorage antiguo
          </button>
          <p className="text-[10px] text-slate-600">
            Solo si confirmaste que la migración a IndexedDB fue exitosa.
          </p>
          <div className="border-t border-red-900/30 pt-3" />
          <p className="text-[11px] text-red-300/70">
            Antes de resetear se descarga un backup automático. Escribe <span className="font-mono font-bold text-red-400">BORRAR</span> para confirmar.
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
      </section>

      {/* Logs modal */}
      {showLogs && (
        <Modal isOpen onClose={() => setShowLogs(false)} size="2xl">
          <div className="bg-slate-900 w-full max-h-[85vh] rounded-t-2xl sm:rounded-2xl border border-slate-700 flex flex-col">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold text-white">Logs del Sistema</h3>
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
