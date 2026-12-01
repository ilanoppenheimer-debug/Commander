import {
  DEFAULT_INVENTORY_STATE,
  DEFAULT_EXERCISE_DB,
  EQUIPMENT_TYPES,
  DEFAULT_MODES,
  SET_TYPES,
} from "./constants/gymConstants";
import { calculatePlates } from "./utils/plateMath";
import { roundToIncrement, toKg, toLb, formatNum } from "./utils/weightUtils";
import { playTacticalAlarm } from "./services/audioService";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import InputGroup from "./components/ui/InputGroup";
import ToggleSwitch from "./components/ui/ToggleSwitch";
import TrendModal from "./components/modals/TrendModal";
import { setBackgroundMode, normalizeBackgroundMode } from "./features/restBackground";
import { variantLabel } from "./utils/exerciseVariant";
import ExerciseSelectorModal from "./components/modals/ExerciseSelectorModal";
import AdvancedTimer from "./features/AdvancedTimer";
import WorkTab from "./components/work/WorkTab";
import { BlocksTab } from "./components/blocks/BlocksTab";
import { getActiveBlocks } from "./db/blocks";
import { BlockReportModal } from "./components/blocks/BlockReportModal";
import ActiveSession from "./components/ActiveSession";
import ErrorFallback from "./components/ErrorFallback";
import Toast from "./components/ui/Toast";
import AppHeader from "./components/layout/AppHeader";
import BottomNav from "./components/layout/BottomNav";
import PostSessionBanner from "./components/PostSessionBanner";
import DurationAlarmModal from "./components/modals/DurationAlarmModal";
import { ConfirmProvider } from "./components/ui/ConfirmDialog";
import { trashRoutine, purgeExpiredTrash } from "./db/trash";
import SettingsModal from "./components/settings/SettingsModal";
import Modal from "./components/ui/Modal";
import HistoryTab from "./components/history/HistoryTab";
import RoutinesTab from "./components/routines/RoutinesTab";
import SessionDetailModal from "./components/history/SessionDetailModal";
import SessionEditor from "./components/history/SessionEditor";
import PreSessionModal from "./components/modals/PreSessionModal";
import { useHistory, useRoutines, useCustomExercises, useActiveBlocksLive, useAllBlocksLive } from "./db/hooks";
import { migrateFromLocalStorageIfNeeded, fixHardcodedRoutineIds, sanitizeInvalidSetValues } from "./db/migrations";
import { migrateLegacyModes } from "./db/migrations/migrateLegacyModes";
import { migrateMainLiftTags } from "./db/migrations/migrateMainLiftTags";
import { migrateAddNotesFields } from "./db/migrations/migrateAddNotesFields";
import { migrateMuscleGroups } from "./db/migrations/migrateMuscleGroups";
import { migrateBackfillBlock2A } from "./db/migrations/migrateBackfillBlock2A";
import { migrateCleanupResidualBlocks } from "./db/migrations/migrateCleanupResidualBlocks";
import RoutineImportWizard from "./components/import/RoutineImportWizard";
import CoachContextModal from "./components/import/CoachContextModal";
import { buildRoutineClone, findActiveByName, uniqueRoutineName } from "./utils/routineNaming";
import { updateRoutineFromSession } from "./utils/routineUpdate";
import { stripRuntimeFields } from "./utils/runtimeFields";
import { attributeBlocks, buildCompletedSession, pruneUnperformedExercises } from "./utils/sessionCompletion";
import { DURATION_ALARM_THRESHOLD_SEC } from "./constants/sessionConstants";
import { saveSession, saveRoutine, markRoutinePerformed, addCustomExercise, removeCustomExercise, getSetting, setSetting } from "./db/repository";
import { useSessionStore } from "./stores/sessionStore";
import { createBackup, downloadBackupAsFile, createAutoBackup } from "./services/backupService";
import { isSignedIn, performDriveBackup } from "./services/googleDriveService";
import { logger } from "./services/logger";
import {
  Settings, TrendingUp, Shield, Zap, AlertTriangle, Loader2, Link as LinkIcon,
  Pause, RotateCcw, RefreshCw, ClipboardList,
  Flame, Utensils, Calculator, Minus, BarChart2, LayoutGrid, Layers, Clock
} from 'lucide-react';

function AppMain() {
  // ── Dexie live-query data ──────────────────────────────────────────────────
  const dbHistory         = useHistory();
  const dbRoutines        = useRoutines();
  const dbCustomExercises = useCustomExercises();
  const dbActiveBlocks    = useActiveBlocksLive();
  const dbAllBlocks       = useAllBlocksLive();

  // ── Zustand session store ──────────────────────────────────────────────────
  const session    = useSessionStore(s => s.session);
  const storeStart = useSessionStore(s => s.startSession);
  const storeFinish= useSessionStore(s => s.finishSession);
  const storeDiscard= useSessionStore(s => s.discardSession);

  // ── Settings (React state, loaded from Dexie on mount) ────────────────────
  const [activeTab,    setActiveTab]    = useState('routines');
  const [barWeight,    setBarWeight]    = useState(20);
  const [barUnit,      setBarUnit]      = useState('kg');
  const [inventory,    setInventory]    = useState(DEFAULT_INVENTORY_STATE);
  const [modes,        setModes]        = useState(DEFAULT_MODES);
  const [activeModeId, setActiveModeId] = useState('standard');
  const [historyMode,  setHistoryMode]  = useState('log');
  const [accent,       setAccent]       = useState('amber');

  // ── UI state ───────────────────────────────────────────────────────────────
  const [showSettings,       setShowSettings]       = useState(false);
  // Menú ⋮ / edición de nombre: estado POR FILA (_id de Dexie). El routine.id puede repetirse entre filas (backups previos
  // a la deduplicación), y con él se abrían todos los menús / ediciones del mismo id a la vez.
  const rowKey = (r) => r._id ?? r.id;
  const [editingTemplateId,  setEditingTemplateId]  = useState(null);
  const [templateMenuUp,     setTemplateMenuUp]     = useState(false); // el menú ⋮ se abre hacia arriba si abajo no entra
  const [editingTemplateName,setEditingTemplateName]= useState("");
  const [showImportModal,    setShowImportModal]    = useState(false);
  const [routineToDelete,    setRoutineToDelete]    = useState(null);
  const [notification,       setNotification]       = useState(null);
  const [trendExercise,      setTrendExercise]      = useState(null);
  const [trendEquipment,     setTrendEquipment]     = useState(null); // variant when opened from a session's exercise
  const [isMigrating,        setIsMigrating]        = useState(true);
  const [detailSession,      setDetailSession]      = useState(null);
  const [editingSession,     setEditingSession]     = useState(null);
  const [historySearch,      setHistorySearch]      = useState('');
  const [historyExFilter,    setHistoryExFilter]    = useState('');
  const [historyPeriod,      setHistoryPeriod]      = useState('all');
  const [historySort,        setHistorySort]        = useState('newest');
  const [platesSubTab,       setPlatesSubTab]       = useState('target');
  const [workSubTab,         setWorkSubTab]         = useState('strength');
  const [showPreSessionPreview,    setShowPreSessionPreview]    = useState(false);
  const [restBgMode,                setRestBgMode]               = useState('music');
  const [globalIncrementOverrides, setGlobalIncrementOverrides] = useState({});
  const [preSessionRoutine,     setPreSessionRoutine]     = useState(null);
  const [showCoachContext,      setShowCoachContext]      = useState(false);
  const [reportBlock,           setReportBlock]           = useState(null);
  const [showPostSessionBanner, setShowPostSessionBanner] = useState(false);
  const [pendingDurationSave,   setPendingDurationSave]   = useState(null);
  const [templatesExpanded,     setTemplatesExpanded]     = useState(false);
  const [showArchivedTemplates, setShowArchivedTemplates] = useState(false);

  // Guard: only persist settings to Dexie after initial load is complete
  const isSettingsLoaded = useRef(false);

  // ── Accent CSS var ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.accent = accent;
    }
  }, [accent]);

  // ── Migration + initial Dexie load ────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setIsMigrating(true);
      await migrateFromLocalStorageIfNeeded();
      await fixHardcodedRoutineIds();
      await sanitizeInvalidSetValues();
      await migrateLegacyModes();
      migrateMainLiftTags();
      await migrateAddNotesFields();
      await migrateMuscleGroups();
      await migrateBackfillBlock2A();
      await migrateCleanupResidualBlocks();
      // Papelera: elimina de verdad lo que lleva 30 días o más (con backup previo). No bloquea la carga.
      purgeExpiredTrash().catch(() => {});

      // Load settings from Dexie
      const keys = ['barWeight','barUnit','accent','activeModeId','activeTab','historyMode','modes','inventory','showPreSessionPreview','restBackgroundMode','globalIncrementOverrides'];
      const values = await Promise.all(keys.map(k => getSetting(k)));
      const s = Object.fromEntries(keys.map((k, i) => [k, values[i]]));

      if (s.barWeight !== undefined) setBarWeight(s.barWeight);
      if (s.barUnit   !== undefined) setBarUnit(s.barUnit);
      if (s.accent    !== undefined) setAccent(s.accent);
      if (s.activeModeId !== undefined) setActiveModeId(s.activeModeId);
      if (s.activeTab !== undefined) setActiveTab(s.activeTab);
      if (s.historyMode !== undefined) setHistoryMode(s.historyMode);
      if (s.modes !== undefined && Array.isArray(s.modes) && s.modes.length > 0) setModes(s.modes);
      if (s.inventory !== undefined) {
        // Bug 1 fix: spread defaults first, then user data (user data wins)
        setInventory({
          kg: { ...DEFAULT_INVENTORY_STATE.kg, ...(s.inventory?.kg || {}) },
          lb: { ...DEFAULT_INVENTORY_STATE.lb, ...(s.inventory?.lb || {}) },
        });
      }

      if (s.showPreSessionPreview !== undefined) setShowPreSessionPreview(s.showPreSessionPreview);
      // old values: 'full' = Completo; 'pip', 'off' or nothing = PiP
      setRestBgMode(normalizeBackgroundMode(s.restBackgroundMode));
      if (s.globalIncrementOverrides !== undefined && s.globalIncrementOverrides !== null) setGlobalIncrementOverrides(s.globalIncrementOverrides);

      // Hydrate active session from Dexie
      await useSessionStore.getState().hydrateFromDb();

      isSettingsLoaded.current = true;
      setIsMigrating(false);
    })();
  }, []);

  // ── Persist settings to Dexie on change (after initial load) ─────────────
  useEffect(() => { if (isSettingsLoaded.current) setSetting('barWeight', barWeight); }, [barWeight]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('barUnit', barUnit); }, [barUnit]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('accent', accent); }, [accent]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('activeModeId', activeModeId); }, [activeModeId]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('activeTab', activeTab); }, [activeTab]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('historyMode', historyMode); }, [historyMode]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('modes', modes); }, [modes]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('inventory', inventory); }, [inventory]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('showPreSessionPreview', showPreSessionPreview); }, [showPreSessionPreview]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('globalIncrementOverrides', globalIncrementOverrides); }, [globalIncrementOverrides]);
  useEffect(() => { setBackgroundMode(restBgMode); if (isSettingsLoaded.current) setSetting('restBackgroundMode', restBgMode); }, [restBgMode]);

  // ── Auto backup check on load ─────────────────────────────────────────────
  useEffect(() => {
    if (isMigrating) return;
    (async () => {
      try {
        const lastBackup = await getSetting('lastBackupDate');
        const oneDayMs = 24 * 60 * 60 * 1000;
        const needsBackup = !lastBackup || (Date.now() - new Date(lastBackup).getTime() > oneDayMs);
        if (needsBackup && await isSignedIn()) {
          const backup = await createBackup();
          await performDriveBackup(backup);
          logger.info('Auto-backup completed on app open');
        }
      } catch { /* non-blocking */ }
    })();
  }, [isMigrating]);

  // One toast slot: a new message cancels the previous message's timeout (it used to close
  // the new toast early). The 3rd arg is the duration in ms, or `{ duration, action }` where
  // `action: { label, onClick }` adds a button (e.g. "DESHACER"); tapping the text closes it.
  const notifyTimeoutRef = useRef(null);
  const showNotify = (msg, type = 'info', opts = 3000) => {
    const { duration = 3000, action = null } = typeof opts === 'number' ? { duration: opts } : (opts || {});
    clearTimeout(notifyTimeoutRef.current);
    setNotification({ msg, type, action });
    notifyTimeoutRef.current = setTimeout(() => setNotification(null), duration);
  };

  // Reminder at the start of every session (not on reload): the alarm plays on the media
  // channel and the web can't read or set the system volume, so it is always shown.
  const volumeHintNonce = useSessionStore(s => s.volumeHintNonce);
  useEffect(() => {
    if (volumeHintNonce > 0) showNotify('🔊 Subí el volumen multimedia: la alarma usa ese canal', 'info', 5000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volumeHintNonce]);

  // ── Derived safe refs ──────────────────────────────────────────────────────
  const safeRoutines   = useMemo(() => Array.isArray(dbRoutines)        ? dbRoutines.filter(Boolean)        : [], [dbRoutines]);
  const activeRoutines   = useMemo(() => safeRoutines.filter(r => !r.archived), [safeRoutines]);
  const archivedRoutines = useMemo(() => safeRoutines.filter(r => r.archived), [safeRoutines]);
  const safeHistory    = useMemo(() => Array.isArray(dbHistory)         ? dbHistory.filter(Boolean)         : [], [dbHistory]);
  const safeCustomExs  = useMemo(() => Array.isArray(dbCustomExercises) ? dbCustomExercises.filter(Boolean) : [], [dbCustomExercises]);
  const safeActiveBlocks = useMemo(() => Array.isArray(dbActiveBlocks)  ? dbActiveBlocks.filter(Boolean)     : [], [dbActiveBlocks]);
  const blocksById = useMemo(() => {
    const map = new Map();
    (Array.isArray(dbAllBlocks) ? dbAllBlocks : []).filter(Boolean).forEach(b => map.set(b.id, b));
    return map;
  }, [dbAllBlocks]);
  const isTraining      = session !== null;

  const tabs = [
    { id: 'routines', label: 'Rutinas',   icon: ClipboardList },
    { id: 'history',  label: 'Historial', icon: Clock },
    { id: 'blocks',   label: 'Bloques',   icon: Layers },
    { id: 'work',     label: 'Fuerza',    icon: TrendingUp },
  ];

  // ── Actions ────────────────────────────────────────────────────────────────
  const createRoutine = async () => {
    const newRoutine = { id: `routine-${Date.now()}`, name: uniqueRoutineName('Nueva Plantilla', safeRoutines), lastPerformed: null, exercises: [], archived: false };
    await saveRoutine(newRoutine);
    setPreSessionRoutine(newRoutine);
  };

  const startRoutineFromTemplate = (routine) => {
    if (!routine) return;
    if (showPreSessionPreview) {
      setPreSessionRoutine(routine);
    } else {
      storeStart(routine);
    }
  };

  const startFreestyleSession = () => {
    storeStart(null);
  };

  // Everything that happens AFTER saveSession — unchanged order/logic from before
  // the duration-alarm sprint. Shared by the normal path and all 3 dialog branches.
  const finalizeAndSave = async (completedSession, { safeFinalExercises, templateExercises = safeFinalExercises, sessionName, saveAsTemplate, matchedBlocks, untaggedCount = 0 }) => {
    await saveSession(completedSession);

    // "Última vez" de la plantilla de origen (y de la que se actualiza, si es otra).
    const performedIds = new Set([completedSession.routineId, saveAsTemplate && saveAsTemplate.updateRoutineId].filter(Boolean));
    for (const rid of performedIds) await markRoutinePerformed(rid, completedSession.completedAt);

    if (saveAsTemplate && saveAsTemplate.updateRoutineId) {
      // Sesión de una plantilla (o conflicto de nombre resuelto con "Actualizar la existente"): solo peso y reps.
      await updateRoutineFromSession(saveAsTemplate.updateRoutineId, { exercises: safeFinalExercises });
    } else if (saveAsTemplate) {
      const newRoutine = {
        id: `routine-${Date.now()}`,
        // El modal ya resuelve los conflictos; esto es solo la red de seguridad de la regla de nombres únicos.
        name: uniqueRoutineName(sessionName || 'Nueva Plantilla', safeRoutines),
        lastPerformed: new Date().toISOString(),
        // La plantilla nueva conserva todo lo planificado, también lo que no llegaste a hacer.
        exercises: stripRuntimeFields(templateExercises).map(ex => ({
          ...ex,
          sets: Array.isArray(ex?.sets) ? ex.sets.map(s => ({ ...s, weight: 0, reps: 0 })) : [],
        })),
      };
      await saveRoutine(newRoutine);
    }

    storeFinish();
    if (untaggedCount > 0) {
      showNotify(
        `Misión finalizada — ${untaggedCount} ejercicio${untaggedCount !== 1 ? 's' : ''} sin tag, no cuentan para la atribución al bloque`,
        "info"
      );
    } else {
      showNotify("Misión Finalizada Exitosamente", "success");
    }
    setShowPostSessionBanner(true);
    logger.info('Session finished', { name: sessionName, exercises: safeFinalExercises.length });

    // Non-blocking local auto-backup
    createAutoBackup('session-completed').catch(() => {});

    // Non-blocking Drive backup after session
    (async () => {
      try {
        if (await isSignedIn()) {
          const backup = await createBackup();
          await performDriveBackup(backup);
        }
      } catch { /* non-blocking */ }
    })();
  };

  const handleFinishMission = async (sessionName, finalExercises, saveAsTemplate) => {
    const allExercises = Array.isArray(finalExercises) ? finalExercises : [];
    // Solo se guardan los ejercicios con al menos una serie completada; sin ninguno, no se guarda nada
    // (el modal ya no ofrece guardar; esta es la red de seguridad).
    const safeFinalExercises = pruneUnperformedExercises(allExercises);
    if (safeFinalExercises.length === 0) {
      showNotify("Esta sesión no tiene series registradas: no se guardó", "info");
      return;
    }

    // Backup before any writes
    await createAutoBackup('pre-data-sprint').catch(() => {});

    // Compute blockIds at the moment of save — single query, reused for both stamp and increment
    let blockIds = [];
    let matchedBlocks = [];
    let untaggedCount = 0;
    try {
      ({ blockIds, matchedBlocks, untaggedCount } = attributeBlocks(await getActiveBlocks(), safeFinalExercises));
    } catch { /* non-blocking — blockIds stays [] */ }

    const completedSession = buildCompletedSession({ sessionName, exercises: safeFinalExercises, session, blockIds });

    const extras = { safeFinalExercises, templateExercises: allExercises, sessionName, saveAsTemplate, matchedBlocks, untaggedCount };

    // Edge case: session left open way too long — pause and ask before trusting
    // durationSec. The session itself is saved in full either way; only this one
    // field is in question.
    if (completedSession.durationSec > DURATION_ALARM_THRESHOLD_SEC) {
      setPendingDurationSave({ completedSession, extras });
      return;
    }

    await finalizeAndSave(completedSession, extras);
  };

  const resolveDurationKeep = async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    setPendingDurationSave(null);
    await finalizeAndSave(completedSession, extras);
  };

  const resolveDurationDiscard = async () => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = { ...completedSession };
    delete next.durationSec;
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  };

  const resolveDurationCorrect = async (minutes) => {
    if (!pendingDurationSave) return;
    const { completedSession, extras } = pendingDurationSave;
    const next = { ...completedSession, durationSec: Math.round(minutes * 60) };
    setPendingDurationSave(null);
    await finalizeAndSave(next, extras);
  };

  const confirmDeleteRoutine = async () => {
    if (routineToDelete) {
      await trashRoutine(routineToDelete); // routineToDelete es el _id de la FILA
      setRoutineToDelete(null);
      showNotify("Plantilla enviada a la Papelera (30 días).");
    }
  };

  const toggleArchiveRoutine = async (e, routine) => {
    e.stopPropagation();
    // Desarchivar vuelve a la lista activa: no puede quedar repetida con otra activa.
    if (routine.archived) {
      const dup = findActiveByName(routine.name, safeRoutines, routine);
      if (dup) { showNotify(`Ya hay una plantilla activa llamada "${dup.name}". Renombrá una antes de restaurarla.`, "error"); return; }
    }
    // eslint-disable-next-line no-unused-vars
    const { archivedByBlockId, archivedAt, ...rest } = routine; // restaurar borra el rastro del cierre de bloque
    await saveRoutine({ ...rest, archived: !routine.archived });
    showNotify(routine.archived ? "Plantilla restaurada." : "Plantilla archivada.");
  };

  const duplicateRoutine = async (e, routine) => {
    e.stopPropagation();
    const newRoutine = buildRoutineClone(routine, safeRoutines, {
      id: `routine-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      now: new Date().toISOString(),
    });
    await saveRoutine(newRoutine);
    showNotify("Plantilla Clonada", "success");
  };

  const startEditingTemplateName = (e, routine) => {
    e.stopPropagation();
    setEditingTemplateId(rowKey(routine));
    setEditingTemplateName(routine.name);
  };

  const saveTemplateName = async (e, routine) => {
    e.stopPropagation();
    const newName = editingTemplateName || 'Sin Nombre';
    // Entre las ACTIVAS no puede haber dos con el mismo nombre (sin mayúsculas ni tildes). Las archivadas pueden repetir.
    if (!routine.archived) {
      const dup = findActiveByName(newName, safeRoutines, routine);
      if (dup) { showNotify(`Ya hay una plantilla activa llamada "${dup.name}".`, "error"); return; }
    }
    await saveRoutine({ ...routine, name: newName });
    setEditingTemplateId(null);
    showNotify("Nombre actualizado.");
  };

  const handleDownload = async () => {
    try {
      await downloadBackupAsFile();
      showNotify("Backup descargado", "success");
    } catch (e) {
      showNotify("Error al exportar", "error");
    }
  };

  if (isMigrating) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4">
        <Loader2 size={48} className="text-accent-500 animate-spin" />
        <p className="text-slate-400 font-mono text-sm animate-pulse">Iniciando base de datos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-accent-500 selection:text-slate-900 overflow-hidden flex flex-col relative">

      {notification && (
        <Toast
          notification={notification}
          onDismiss={() => { clearTimeout(notifyTimeoutRef.current); setNotification(null); }}
        />
      )}

      <AdvancedTimer />

      <AppHeader
        isTraining={isTraining}
        history={safeHistory}
        onHome={() => { if (!isTraining) setActiveTab('routines'); }}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="flex-1 overflow-y-auto max-w-md md:max-w-5xl lg:max-w-6xl xl:max-w-[88rem] mx-auto w-full p-4 md:px-6 lg:px-8 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] relative">

        {isTraining && activeTab === 'routines' && session && (
          <ErrorBoundary FallbackComponent={ErrorFallback}>
            <ActiveSession
              key={session.id || 'active-session'}
              onFinishMission={handleFinishMission}
              onDiscardSession={() => { storeDiscard(); showNotify("Sesión descartada.", "info"); }}
              history={safeHistory}
              customExercises={safeCustomExs}
              addCustomExercise={addCustomExercise}
              removeCustomExercise={removeCustomExercise}
              barUnit={barUnit}
              showNotify={showNotify}
              globalIncrementOverrides={globalIncrementOverrides}
            />
          </ErrorBoundary>
        )}

        {!isTraining && activeTab === 'routines' && (
          <RoutinesTab
            activeBlocks={safeActiveBlocks} history={safeHistory}
            activeRoutines={activeRoutines} archivedRoutines={archivedRoutines}
            templatesExpanded={templatesExpanded} setTemplatesExpanded={setTemplatesExpanded}
            showArchivedTemplates={showArchivedTemplates} setShowArchivedTemplates={setShowArchivedTemplates}
            editingTemplateId={editingTemplateId} setEditingTemplateId={setEditingTemplateId}
            editingTemplateName={editingTemplateName} setEditingTemplateName={setEditingTemplateName}
            templateMenuUp={templateMenuUp} setTemplateMenuUp={setTemplateMenuUp}
            rowKey={rowKey}
            onOpenBlockReport={(block) => setReportBlock(block)}
            onOpenCoachContext={() => setShowCoachContext(true)}
            onOpenImport={() => setShowImportModal(true)}
            onStartFreestyle={startFreestyleSession} onDownload={handleDownload}
            onCreateRoutine={createRoutine} onStartRoutine={startRoutineFromTemplate}
            onStartEditName={startEditingTemplateName} onSaveName={saveTemplateName}
            onCloneRoutine={duplicateRoutine} onToggleArchive={toggleArchiveRoutine}
            onRequestDelete={(id) => setRoutineToDelete(id)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            history={safeHistory} blocksById={blocksById} barUnit={barUnit}
            historyMode={historyMode} setHistoryMode={setHistoryMode}
            historySearch={historySearch} setHistorySearch={setHistorySearch}
            historyExFilter={historyExFilter} setHistoryExFilter={setHistoryExFilter}
            historyPeriod={historyPeriod} setHistoryPeriod={setHistoryPeriod}
            historySort={historySort} setHistorySort={setHistorySort}
            onDownload={handleDownload}
            onOpenSettings={() => { setShowSettings(true); }}
            onStartTraining={() => { setActiveTab('routines'); startFreestyleSession(); }}
            onOpenSession={setDetailSession}
            onEditSession={setEditingSession}
            onOpenTrend={(name, equipment) => { setTrendEquipment(equipment); setTrendExercise(name); }}
          />
        )}

        {trendExercise && (
          <TrendModal exName={trendExercise} equipment={trendEquipment} label={variantLabel(trendExercise, trendEquipment)} history={safeHistory} barUnit={barUnit} onClose={() => { setTrendExercise(null); setTrendEquipment(null); }} />
        )}

        {detailSession && !editingSession && (
          <SessionDetailModal
            session={detailSession}
            barUnit={barUnit}
            onClose={() => setDetailSession(null)}
            onEdit={(s) => { setDetailSession(null); setEditingSession(s); }}
            onDeleted={() => setDetailSession(null)}
            onOpenTrend={(name, equipment = null) => { setDetailSession(null); setTrendEquipment(equipment); setTrendExercise(name); }}
            onGoToRoutines={(name) => { setDetailSession(null); setActiveTab('routines'); showNotify(`Plantilla creada: ${name}`, 'success'); }}
          />
        )}

        {editingSession && (
          <SessionEditor
            session={editingSession}
            barUnit={barUnit}
            customExercises={safeCustomExs}
            addCustomExercise={addCustomExercise}
            removeCustomExercise={removeCustomExercise}
            history={safeHistory}
            onSaved={(updated) => { setEditingSession(null); showNotify('Cambios guardados', 'success'); }}
            onCancel={() => setEditingSession(null)}
          />
        )}

        {preSessionRoutine && (
          <PreSessionModal
            routine={preSessionRoutine}
            customExercises={safeCustomExs}
            addCustomExercise={addCustomExercise}
            removeCustomExercise={removeCustomExercise}
            history={safeHistory}
            onStart={(modifiedRoutine) => { setPreSessionRoutine(null); storeStart(modifiedRoutine); }}
            onCancel={() => setPreSessionRoutine(null)}
          />
        )}

        {activeTab === 'blocks' && (
          <ErrorBoundary FallbackComponent={ErrorFallback}>
            <BlocksTab />
          </ErrorBoundary>
        )}
        {activeTab === 'work' && (
          <WorkTab
            workSubTab={workSubTab} setWorkSubTab={setWorkSubTab}
            platesSubTab={platesSubTab} setPlatesSubTab={setPlatesSubTab}
            history={safeHistory} barUnit={barUnit} barWeight={barWeight} inventory={inventory}
          />
        )}
      </main>

      <BottomNav tabs={tabs} activeTab={activeTab} isTraining={isTraining} onSelect={setActiveTab} />

      {showSettings && (
        <SettingsModal
          inventory={inventory} setInventory={setInventory}
          barWeight={barWeight} setBarWeight={setBarWeight}
          barUnit={barUnit} setBarUnit={setBarUnit}
          accent={accent} setAccent={setAccent}
          showNotify={showNotify}
          onClose={() => setShowSettings(false)}
          onGoToHistory={() => { setActiveTab('history'); setShowSettings(false); }}
          showPreSessionPreview={showPreSessionPreview}
          setShowPreSessionPreview={setShowPreSessionPreview}
          restBgMode={restBgMode}
          setRestBgMode={setRestBgMode}
          globalIncrementOverrides={globalIncrementOverrides}
          setGlobalIncrementOverrides={setGlobalIncrementOverrides}
        />
      )}

      {routineToDelete && (
        <Modal isOpen onClose={() => setRoutineToDelete(null)} size="sm">
          <div className="bg-slate-900 w-full rounded-xl border border-red-500/50 shadow-2xl p-6">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="p-3 bg-red-900/20 rounded-full text-red-500"><AlertTriangle size={32} /></div>
              <h3 className="text-lg font-bold text-white">¿Eliminar Plantilla?</h3>
              <p className="text-sm text-slate-400">Va a la Papelera 30 días: podés restaurarla desde Ajustes › Datos.</p>
              <div className="flex gap-2 w-full mt-2">
                <button onClick={() => setRoutineToDelete(null)} className="flex-1 py-2 rounded bg-slate-800 text-slate-300 font-bold text-sm">Cancelar</button>
                <button onClick={confirmDeleteRoutine} className="flex-1 py-2 rounded bg-red-600 text-white font-bold text-sm shadow-lg shadow-red-900/20">Confirmar</button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {showImportModal && (
        <RoutineImportWizard
          onClose={() => setShowImportModal(false)}
          onSaved={() => showNotify('Plantilla importada', 'success')}
          onNotify={showNotify}
          onStartSession={(routine) => {
            setShowImportModal(false);
            startRoutineFromTemplate(routine);
          }}
        />
      )}

      {showCoachContext && (
        <CoachContextModal onClose={() => setShowCoachContext(false)} />
      )}

      {reportBlock && (
        <BlockReportModal block={reportBlock} onClose={() => setReportBlock(null)} />
      )}


      {pendingDurationSave && (
        <DurationAlarmModal
          durationSec={pendingDurationSave.completedSession.durationSec}
          onKeepAsIs={resolveDurationKeep}
          onDiscardDuration={resolveDurationDiscard}
          onCorrect={resolveDurationCorrect}
          onCancel={() => setPendingDurationSave(null)}
        />
      )}

      {showPostSessionBanner && !isTraining && (
        <PostSessionBanner
          onGenerate={() => { setShowCoachContext(true); setShowPostSessionBanner(false); }}
          onClose={() => setShowPostSessionBanner(false)}
        />
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes popIn { 0% { transform: scale(0.8); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes slideInRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
        .animate-pop-in { animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
        .animate-slide-in-right { animation: slideInRight 0.3s ease-out forwards; }
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 20px); }
        .overflow-x-auto::-webkit-scrollbar { display: none; }
        .overflow-x-auto { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ConfirmProvider>
        <AppMain />
      </ConfirmProvider>
    </ErrorBoundary>
  );
}
