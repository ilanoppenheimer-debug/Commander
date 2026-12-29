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
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import InputGroup from "./components/ui/InputGroup";
import ToggleSwitch from "./components/ui/ToggleSwitch";
import TrendModal from "./components/modals/TrendModal";
import { variantLabel } from "./utils/exerciseVariant";
import ExerciseSelectorModal from "./components/modals/ExerciseSelectorModal";
import AdvancedTimer from "./features/AdvancedTimer";
import { RestTimerProvider } from "./context/RestTimerContext";
import WorkTab from "./components/work/WorkTab";
import { BlocksTab } from "./components/blocks/BlocksTab";
import { BlockReportModal } from "./components/blocks/BlockReportModal";
import { useBarraNueva } from "./hooks/useBarraNueva";
import ActiveSession from "./components/ActiveSession";
import ActiveSessionNew from "./components/ActiveSessionNew";
import ErrorFallback from "./components/ErrorFallback";
import Toast from "./components/ui/Toast";
import AppHeader from "./components/layout/AppHeader";
import BottomNav from "./components/layout/BottomNav";
import PostSessionBanner from "./components/PostSessionBanner";
import { CloseSheet } from "./components/session-new/CloseSheet";
import { useDriveRetry } from "./hooks/useDriveRetry";
import DurationAlarmModal from "./components/modals/DurationAlarmModal";
import { ConfirmProvider, useConfirm } from "./components/ui/ConfirmDialog";
import { trashRoutine } from "./db/trash";
import SettingsModal from "./components/settings/SettingsModal";
import { useDisenoAlAbrir } from './hooks/useDisenoAlAbrir';
import AjustesNew from "./components/ajustes/AjustesNew";
import Modal from "./components/ui/Modal";
import HistoryTab from "./components/history/HistoryTab";
import HistoryNew from "./components/history/HistoryNew";
import { PROGRESO_INICIAL } from "./components/history/ProgresoNew";
import { ProgresoSobre } from "./components/history/ProgresoSobre";
import { SIN_FILTROS } from "./utils/historyView";
import { useAccentCssVar } from "./hooks/useAccentCssVar";
import { useNewDesign, useDesignCssVar } from "./hooks/useNewDesign";
import { useDesignStore } from "./stores/designStore";
import { useStartupLoad } from "./hooks/useStartupLoad";
import { useSettingsPersistence } from "./hooks/useSettingsPersistence";
import { useAutoBackup } from "./hooks/useAutoBackup";
import { useSessionClose } from "./hooks/useSessionClose";
import { useVolumeHint } from "./hooks/useVolumeHint";
import RoutinesTab from "./components/routines/RoutinesTab";
import { MenuIniciar } from './components/routines/MenuIniciar';
import Portada from './components/portada/Portada';
import { useContextCopy } from "./hooks/useContextCopy";
import { useCoachImport } from "./hooks/useCoachImport";
import CoachImport from "./components/coach/CoachImport";
import SessionDetailModal from "./components/history/SessionDetailModal";
import SessionDetailNew from "./components/history/SessionDetailNew";
import SessionEditor from "./components/history/SessionEditor";
import SessionEditorNew from './components/history/SessionEditorNew';
import { useSessionEditSaved } from './hooks/useSessionEditSaved';
import PreSessionModal from "./components/modals/PreSessionModal";
import { useHistory, useRoutines, useCustomExercises, useActiveBlocksLive, useAllBlocksLive } from "./db/hooks";
import RoutineImportWizard from "./components/import/RoutineImportWizard";
import CoachContextModal from "./components/import/CoachContextModal";
import ContextSheet from "./components/import/ContextSheet";
import { SessionExportModal } from "./components/history/SessionExportModal";
import { buildRoutineClone, findActiveByName, uniqueRoutineName } from "./utils/routineNaming";
import { saveRoutine, addCustomExercise, removeCustomExercise } from "./db/repository";
import { useSessionStore } from "./stores/sessionStore";
import { downloadBackupAsFile } from "./services/backupService";
import {
  Settings, TrendingUp, Shield, Zap, AlertTriangle, Loader2, Link as LinkIcon,
  Pause, RotateCcw, RefreshCw, ClipboardList, Home,
  Flame, Utensils, Calculator, Minus, BarChart2, LayoutGrid, Layers, Clock
} from 'lucide-react';
import { useAtras } from './utils/atras';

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
  // Zona 7: Progreso de un ejercicio encima del detalle y, desde su lista, otra sesión encima. Nunca hay más de esas tres.
  const [sobreDetalle,       setSobreDetalle]       = useState(null); // { name, equipment, sesion }
  const [historySearch,      setHistorySearch]      = useState('');
  const [historyExFilter,    setHistoryExFilter]    = useState('');
  const [historyPeriod,      setHistoryPeriod]      = useState('all');
  const [historySort,        setHistorySort]        = useState('newest');
  const [historyFiltros,     setHistoryFiltros]     = useState(SIN_FILTROS); // diseño nuevo (zona 6)
  const [progreso,           setProgreso]           = useState(PROGRESO_INICIAL); // zona 7: ejercicio, período y lista
  const [platesSubTab,       setPlatesSubTab]       = useState('target');
  const [workSubTab,         setWorkSubTab]         = useState('strength');
  const [showPreSessionPreview,    setShowPreSessionPreview]    = useState(false);
  const [restBgMode,                setRestBgMode]               = useState('music');
  const [globalIncrementOverrides, setGlobalIncrementOverrides] = useState({});
  const [preSessionRoutine,     setPreSessionRoutine]     = useState(null);
  const [showCoachContext,      setShowCoachContext]      = useState(false);
  const [reportBlock,           setReportBlock]           = useState(null);
  const [showPostSessionBanner, setShowPostSessionBanner] = useState(false);
  const [closedSession, setClosedSession] = useState(null); // la última sesión guardada (el banner posterior abre su reporte)
  const [exportSession, setExportSession] = useState(null);
  const [driveBackupOffer, setDriveBackupOffer] = useState(false); // sesión de Drive vencida al cerrar: el banner ofrece "Respaldar en Drive"
  const [pendingDurationSave,   setPendingDurationSave]   = useState(null);
  const [closeSheet, setCloseSheet] = useState(null); // hoja de cierre (diseño nuevo): vive acá porque sigue abierta después de guardar; el valor es su key
  const [templatesExpanded,     setTemplatesExpanded]     = useState(false);
  const [showArchivedTemplates, setShowArchivedTemplates] = useState(false);

  // Guard: only persist settings to Dexie after initial load is complete
  const isSettingsLoaded = useRef(false);

  // ── Accent CSS var ─────────────────────────────────────────────────────────
  useAccentCssVar(accent);
  const newDesign = useNewDesign();
  const setNewDesign = useDesignStore(s => s.setNewDesign);
  const disenoLeido = useDisenoAlAbrir();
  useDesignCssVar(disenoLeido && newDesign, disenoLeido && !newDesign);
  const ActiveSessionView = newDesign ? ActiveSessionNew : ActiveSession; // «Diseño nuevo»: otra vista sobre el mismo hook (la vieja no se toca)

  // ── Migration + initial Dexie load ────────────────────────────────────────
  useStartupLoad({
    isSettingsLoaded, setIsMigrating,
    setBarWeight, setBarUnit, setAccent, setActiveModeId, setActiveTab, setHistoryMode,
    setModes, setInventory, setShowPreSessionPreview, setRestBgMode, setGlobalIncrementOverrides, setNewDesign,
  });

  // ── Persist settings to Dexie on change (after initial load) ─────────────
  useSettingsPersistence({
    isSettingsLoaded,
    barWeight, barUnit, accent, activeModeId, activeTab, historyMode, modes, inventory,
    showPreSessionPreview, globalIncrementOverrides, restBgMode, newDesign,
  });

  // ── Auto backup check on load ─────────────────────────────────────────────
  useAutoBackup(isMigrating);

  // One toast slot: a new message cancels the previous message's timeout (it used to close
  // the new toast early). The 3rd arg is the duration in ms, or `{ duration, action }` where
  // `action: { label, onClick }` adds a button (e.g. "DESHACER"); tapping the text closes it.
  const notifyTimeoutRef = useRef(null);
  // `fijo` (el «Deshacer» de una edición): nadie lo tapa mientras dura; lo que llegue se muestra después.
  const fijoRef = useRef(false);
  const enEsperaRef = useRef(null);
  const closeNotify = () => {
    clearTimeout(notifyTimeoutRef.current);
    fijoRef.current = false;
    setNotification(null);
    const siguiente = enEsperaRef.current;
    enEsperaRef.current = null;
    if (siguiente) showNotify(...siguiente);
  };
  const showNotify = (msg, type = 'info', opts = 3000) => {
    const { duration = 3000, action = null, fijo = false } = typeof opts === 'number' ? { duration: opts } : (opts || {});
    if (fijoRef.current && !fijo) { enEsperaRef.current = [msg, type, opts]; return; }
    fijoRef.current = fijo;
    clearTimeout(notifyTimeoutRef.current);
    setNotification({ msg, type, action });
    notifyTimeoutRef.current = setTimeout(closeNotify, duration);
  };

  const avisarEdicion = useSessionEditSaved({ showNotify, setSession: setDetailSession });

  // Aviso de volumen al iniciar cada sesión (no al recargar)
  useVolumeHint(showNotify);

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
  const activeBlockIds  = useMemo(() => safeActiveBlocks.map((b) => b.id), [safeActiveBlocks]);
  const isTraining      = session !== null;
  // «Diseño nuevo» (zona 8): la sesión es un lugar propio. `enSesion` no se guarda y por debajo la pestaña sigue siendo 'routines',
  // así que al apagar el diseño nuevo la sesión se ve en Rutinas, como siempre.
  const [enSesion, setEnSesion] = useState(false);
  const [iniciar, setIniciar] = useState(false); // el menú INICIAR
  const irA = (tab) => { setEnSesion(false); setIniciar(false); setEditingTemplateId(null); setActiveTab(tab); };
  const entrar = () => { setIniciar(false); setEditingTemplateId(null); setActiveTab('routines'); setEnSesion(true); };
  const cerrarIniciar = () => { setIniciar(false); setEditingTemplateId(null); };
  const sesionVisible = isTraining && !!session && activeTab === 'routines' && (!newDesign || enSesion);
  // Cada intento de iniciar (aceptado o no) lleva a la sesión que quedó abierta.
  const startNonce = useSessionStore(s => s.startNonce);
  const startNonceVisto = useRef(startNonce);
  useEffect(() => {
    if (startNonce === startNonceVisto.current) return;
    startNonceVisto.current = startNonce;
    entrar();
  }, [startNonce]);
  // Al abrir la app con una sesión en curso se entra directo a ella.
  useEffect(() => {
    if (!isMigrating && useSessionStore.getState().session && useDesignStore.getState().newDesign) entrar();
  }, [isMigrating]);
  useEffect(() => { if (!isTraining) setEnSesion(false); }, [isTraining]); // guardada, descartada o ida por otra vía
  useEffect(() => { if (!newDesign) setEnSesion(isTraining && activeTab === 'routines'); }, [newDesign, isTraining, activeTab]);

  // «Atrás» sin nada abierto: de la sesión o de otra pestaña, a la primera. En la primera no hay nada registrado y la app se cierra.
  useAtras(() => irA('routines'), { capa: 0, activo: activeTab !== 'routines' || (newDesign && sesionVisible) });
  const fullBleedSession = newDesign && sesionVisible; // la sesión nueva trae su cabecera y va de borde a borde

  const newRoutines = newDesign && activeTab === 'routines' && !sesionVisible; // zona 4: trae su encabezado y su fondo
  const newHistory = newDesign && activeTab === 'history'; // zona 6
  const newCalc = newDesign && activeTab === 'work'; // zona 10

  // «Ver» (o una copia fallida) abre el modal con el texto ya generado; null = lo genera el modal.
  const coach = useCoachImport({ notify: showNotify, onActive: () => entrar() }); // diseño nuevo: pegar → nombres → revisión → iniciar (zona 5)
  const [coachContext, setCoachContext] = useState({ text: null, failed: false });
  const contextCopy = useContextCopy({
    onCopyFailed: (text) => { setCoachContext({ text, failed: true }); setShowCoachContext(true); },
    onError: () => showNotify('No se pudo generar el contexto', 'error'),
  });

  const tabs = [
    newDesign ? { id: 'routines', label: 'Ahora', icon: Home } : { id: 'routines', label: 'Rutinas', icon: ClipboardList },
    { id: 'history',  label: 'Historial', icon: Clock },
    { id: 'blocks',   label: 'Bloques',   icon: Layers },
    newDesign ? { id: 'work', label: 'Calculadora', icon: Calculator } : { id: 'work', label: 'Fuerza', icon: TrendingUp },
  ];
  const barra = useBarraNueva({ nuevo: newDesign, cargando: isMigrating, tabs, activeTab, setActiveTab, historyMode, setHistoryMode, irA, setHistoryFiltros, setHistorySearch });

  // ── Actions ────────────────────────────────────────────────────────────────
  // Plantilla creada desde una sesión: a Rutinas; con el diseño nuevo, a la portada con INICIAR y Plantillas desplegado.
  // Con una sesión en curso, el diseño nuevo no tiene dónde mostrarla: se queda donde está y solo avisa.
  const plantillaCreada = (name) => {
    if (!(newDesign && isTraining)) {
      irA('routines');
      if (newDesign) { setTemplatesExpanded(true); setIniciar(true); }
    }
    showNotify(`Plantilla creada: ${name}`, 'success');
  };
  const createRoutine = async () => {
    const newRoutine = { id: `routine-${Date.now()}`, name: uniqueRoutineName('Nueva Plantilla', safeRoutines), lastPerformed: null, exercises: [], archived: false };
    await saveRoutine(newRoutine);
    setPreSessionRoutine(newRoutine);
  };

  const startRoutineFromTemplate = (routine) => {
    if (!routine) return;
    if (showPreSessionPreview && !newDesign) { // diseño nuevo: inicio directo; el valor del ajuste no se toca
      setPreSessionRoutine(routine);
    } else {
      storeStart(routine);
    }
  };

  const startFreestyleSession = () => {
    storeStart(null);
  };

  const drive = useDriveRetry(newDesign && driveBackupOffer); // diseño nuevo: un solo estado para la hoja y la tarjeta
  // Cierre de la sesión activa (guardar, plantilla, duración inusual): ver src/hooks/useSessionClose.js
  const confirm = useConfirm();
  const { handleFinishMission, resolveDurationKeep, resolveDurationDiscard, resolveDurationCorrect } = useSessionClose({
    session, safeRoutines, showNotify, storeFinish, setShowPostSessionBanner, pendingDurationSave, setPendingDurationSave, confirm, setDriveBackupOffer, setClosedSession,
  });

  const discardReadyRoutine = async () => {
    const { id, name } = coach.ready || {};
    if (id && await confirm({ title: `¿Descartar ${name}?`, message: 'La rutina lista se borra. No se guarda nada de ella.', confirmLabel: 'Descartar', danger: true })) coach.discardReady(id);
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
      if (dup) { showNotify(`Ya hay una plantilla activa «${dup.name}». Renómbrala para restaurar.`, "error"); return; }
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
    showNotify("Plantilla clonada", "success");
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
      showNotify("Respaldo descargado", "success");
    } catch (e) {
      showNotify("Error al exportar", "error");
    }
  };

  if (isMigrating) {
    const aviso = 'Iniciando base de datos...';
    // Hasta saber qué diseño va, nada a la vista.
    if (!disenoLeido) return <div className="invisible"><p>{aviso}</p></div>;
    if (newDesign) {
      return (
        <div className="min-h-screen bg-ic-bg flex flex-col items-center justify-center gap-4">
          <Loader2 size={48} className="text-volt animate-spin" />
          <p className="text-ic-muted text-sm">{aviso}</p>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4">
        <Loader2 size={48} className="text-accent-500 animate-spin" />
        <p className="text-slate-400 font-mono text-sm animate-pulse">{aviso}</p>
      </div>
    );
  }

  return (
    <RestTimerProvider>
    <div className={`${fullBleedSession ? 'h-[100dvh]' : 'min-h-screen'} bg-slate-950 text-slate-200 font-sans selection:bg-accent-500 selection:text-slate-900 overflow-hidden flex flex-col relative`}>

      {notification && (
        <Toast
          notification={notification}
          onDismiss={closeNotify}
        />
      )}

      <AdvancedTimer />

      {!fullBleedSession && !newRoutines && !newHistory && !newCalc && (
        <AppHeader
          isTraining={isTraining}
          history={safeHistory}
          onHome={() => { if (!isTraining) setActiveTab('routines'); }}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      <main className={fullBleedSession
        ? 'flex-1 min-h-0 overflow-y-auto w-full bg-ic-bg pb-[calc(7.25rem+env(safe-area-inset-bottom,0px))] relative'
        : newRoutines || newHistory || newCalc
        ? 'flex-1 overflow-y-auto w-full bg-ic-bg text-ic-text pb-[calc(7.25rem+env(safe-area-inset-bottom,0px))] relative'
        : `flex-1 overflow-y-auto max-w-md md:max-w-5xl lg:max-w-6xl xl:max-w-[88rem] mx-auto w-full p-4 md:px-6 lg:px-8 ${newDesign ? 'pb-[calc(7.25rem+env(safe-area-inset-bottom,0px))]' : 'pb-[calc(6rem+env(safe-area-inset-bottom,0px))]'} relative`}>

        {sesionVisible && (
          <ErrorBoundary FallbackComponent={ErrorFallback}>
            <ActiveSessionView
              key={session.id || 'active-session'}
              onFinishMission={handleFinishMission}
              {...(newDesign ? { onRequestFinish: () => setCloseSheet(session.id || 'close') } : {})}
              onDiscardSession={() => { storeDiscard(); showNotify("Sesión descartada.", "info"); }}
              history={safeHistory}
              customExercises={safeCustomExs}
              addCustomExercise={addCustomExercise}
              removeCustomExercise={removeCustomExercise}
              barUnit={barUnit}
              inventory={inventory}
              barWeight={barWeight}
              onOpenSettings={() => setShowSettings(true)}
              showNotify={showNotify}
              globalIncrementOverrides={globalIncrementOverrides}
              setGlobalIncrementOverrides={setGlobalIncrementOverrides}
            />
          </ErrorBoundary>
        )}

        {newRoutines && (
          <Portada
            activeBlocks={safeActiveBlocks} history={safeHistory} cargando={dbHistory === undefined}
            barWeight={barWeight} barUnit={barUnit} inventory={inventory} tapado={!!editingSession}
            onOpenSettings={() => setShowSettings(true)}
            onVerSesiones={barra.verSesiones}
            onOpenSession={setDetailSession}
            onProgreso={(l) => setSobreDetalle({ name: l.name, equipment: l.equipment, sesion: null })}
          />
        )}

        {!newDesign && !isTraining && activeTab === 'routines' && (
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

        {newHistory && (
          <HistoryNew
            history={safeHistory} blocksById={blocksById} activeBlockIds={activeBlockIds}
            mode={historyMode} search={historySearch} setSearch={setHistorySearch}
            filtros={historyFiltros} setFiltros={setHistoryFiltros}
            onOpenSession={setDetailSession}
            progreso={progreso} setProgreso={setProgreso} onAviso={showNotify} barUnit={barUnit}
            onOpenSettings={() => setShowSettings('restaurar')}
            onStartTraining={() => { if (isTraining) entrar(); else { irA('routines'); setIniciar(true); } }}
          />
        )}

        {!newDesign && activeTab === 'history' && (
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

        {newDesign && detailSession && !editingSession && (
          <SessionDetailNew
            session={detailSession} blocksById={blocksById} barUnit={barUnit} covered={!!sobreDetalle}
            onClose={() => { setSobreDetalle(null); setDetailSession(null); }}
            onEdit={(s) => { setSobreDetalle(null); setDetailSession(null); setEditingSession(s); }}
            onDeleted={() => { setSobreDetalle(null); setDetailSession(null); }}
            onOpenTrend={(name, equipment = null) => setSobreDetalle({ name, equipment, sesion: null })}
            onGoToRoutines={(name) => { setSobreDetalle(null); setDetailSession(null); plantillaCreada(name); }}
            onError={(msg) => showNotify(msg, 'error')}
          />
        )}

        {newDesign && !editingSession && sobreDetalle && (
          <ProgresoSobre
            key={`${sobreDetalle.name}|${sobreDetalle.equipment}`} ejercicio={sobreDetalle} history={safeHistory} barUnit={barUnit} onAviso={showNotify}
            onClose={() => setSobreDetalle(null)}
            onOpenSession={(s) => setSobreDetalle(s._id === detailSession?._id ? null : { ...sobreDetalle, sesion: s })} // la de abajo no se apila de nuevo
          />
        )}

        {newDesign && !editingSession && sobreDetalle?.sesion && (
          <SessionDetailNew
            key={sobreDetalle.sesion._id} session={sobreDetalle.sesion} blocksById={blocksById} barUnit={barUnit}
            onClose={() => setSobreDetalle((v) => ({ ...v, sesion: null }))}
            onEdit={(s) => { setSobreDetalle(null); setDetailSession(null); setEditingSession(s); }}
            onDeleted={() => setSobreDetalle((v) => ({ ...v, sesion: null }))}
            onOpenTrend={(name, equipment = null) => setSobreDetalle({ name, equipment, sesion: null })} // reemplaza: no apila otro Progreso
            onGoToRoutines={(name) => { setSobreDetalle(null); setDetailSession(null); plantillaCreada(name); }}
            onError={(msg) => showNotify(msg, 'error')}
          />
        )}

        {!newDesign && detailSession && !editingSession && (
          <SessionDetailModal
            session={detailSession}
            barUnit={barUnit}
            onClose={() => setDetailSession(null)}
            onEdit={(s) => { setDetailSession(null); setEditingSession(s); }}
            onDeleted={() => setDetailSession(null)}
            onOpenTrend={(name, equipment = null) => { setDetailSession(null); setTrendEquipment(equipment); setTrendExercise(name); }}
            onGoToRoutines={(name) => { setDetailSession(null); plantillaCreada(name); }}
          />
        )}

        {newDesign && editingSession && (
          <SessionEditorNew
            session={editingSession}
            customExercises={safeCustomExs}
            addCustomExercise={addCustomExercise}
            removeCustomExercise={removeCustomExercise}
            history={safeHistory}
            globalIncrementOverrides={globalIncrementOverrides}
            setGlobalIncrementOverrides={setGlobalIncrementOverrides}
            onSaved={(r) => { setEditingSession(null); setDetailSession(r.guardada); avisarEdicion(r); }}
            onCancel={(actual) => { setEditingSession(null); setDetailSession(actual || null); }}
          />
        )}

        {!newDesign && editingSession && (
          <SessionEditor
            session={editingSession}
            barUnit={barUnit}
            customExercises={safeCustomExs}
            addCustomExercise={addCustomExercise}
            removeCustomExercise={removeCustomExercise}
            history={safeHistory}
            onSaved={(updated, info) => { setEditingSession(null); showNotify(info?.driveNote ? `Cambios guardados. ${info.driveNote}` : 'Cambios guardados', info?.driveNote ? 'info' : 'success'); }}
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
            globalIncrementOverrides={globalIncrementOverrides}
            setInventory={setInventory}
          />
        )}
      </main>

      <BottomNav tabs={barra.tabs} activeTab={barra.activa} isTraining={isTraining} onSelect={barra.ir} nuevo={newDesign} enSesion={fullBleedSession} lista={!!coach.ready} menuAbierto={newDesign && iniciar && !session} onIniciar={() => (iniciar ? cerrarIniciar() : setIniciar(true))} onEntrar={entrar} />

      {newDesign && (
        <MenuIniciar
          abierto={iniciar && !session}
          inmediato={!!session}
          onClose={cerrarIniciar}
          acciones={{
            history: safeHistory, copiedAt: contextCopy.copiedAt, copying: contextCopy.busy, onCopyContext: contextCopy.copy,
            onViewContext: () => { setCoachContext({ text: contextCopy.copiedText, failed: false }); setShowCoachContext(true); },
            pasting: coach.loading, onOpenImport: () => coach.paste(), onStartFreestyle: startFreestyleSession,
            ready: coach.ready, readyBusy: coach.readyBusy, onStartReady: coach.startReady, onDiscardReady: discardReadyRoutine,
          }}
          plantillas={{
            activeRoutines, archivedRoutines, templatesExpanded, setTemplatesExpanded, showArchivedTemplates, setShowArchivedTemplates,
            editingTemplateId, setEditingTemplateId, editingTemplateName, setEditingTemplateName, menuUp: templateMenuUp, setMenuUp: setTemplateMenuUp,
            rowKey, onStartRoutine: startRoutineFromTemplate, onStartEditName: startEditingTemplateName, onSaveName: saveTemplateName,
            onToggleArchive: toggleArchiveRoutine, onRequestDelete: (id) => setRoutineToDelete(id),
          }}
        />
      )}

      {showSettings && newDesign && (
        <AjustesNew
          inventory={inventory} setInventory={setInventory}
          barWeight={barWeight} setBarWeight={setBarWeight}
          barUnit={barUnit} setBarUnit={setBarUnit}
          restBgMode={restBgMode} setRestBgMode={setRestBgMode}
          globalIncrementOverrides={globalIncrementOverrides} setGlobalIncrementOverrides={setGlobalIncrementOverrides}
          showNotify={showNotify}
          vistaInicial={showSettings === 'restaurar' ? 'restaurar' : null}
          onClose={() => setShowSettings(false)}
          onGoToHistory={() => { barra.irHistorial(); setShowSettings(false); }}
        />
      )}
      {showSettings && !newDesign && (
        <SettingsModal
          inventory={inventory} setInventory={setInventory}
          barWeight={barWeight} setBarWeight={setBarWeight}
          barUnit={barUnit} setBarUnit={setBarUnit}
          accent={accent} setAccent={setAccent}
          showNotify={showNotify}
          onClose={() => setShowSettings(false)}
          onGoToHistory={() => { barra.irHistorial(); setShowSettings(false); }}
          showPreSessionPreview={showPreSessionPreview}
          setShowPreSessionPreview={setShowPreSessionPreview}
          restBgMode={restBgMode}
          setRestBgMode={setRestBgMode}
          globalIncrementOverrides={globalIncrementOverrides}
          setGlobalIncrementOverrides={setGlobalIncrementOverrides}
        />
      )}

      {routineToDelete && (
        <Modal isOpen atras={() => setRoutineToDelete(null)} onClose={() => setRoutineToDelete(null)} size="sm">
          <div className="bg-slate-900 w-full rounded-xl border border-red-500/50 shadow-2xl p-6">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="p-3 bg-red-900/20 rounded-full text-red-500"><AlertTriangle size={32} /></div>
              <h3 className="text-lg font-bold text-white">¿Borrar plantilla?</h3>
              <p className="text-sm text-slate-400">Va a la Papelera 30 días.</p>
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

      {newDesign && <CoachImport flow={coach} history={safeHistory} customExercises={safeCustomExs} />}

      {showCoachContext && (
        newDesign
          ? <ContextSheet initialText={coachContext.text} copyFailed={coachContext.failed} onCopied={contextCopy.markCopied} onClose={() => setShowCoachContext(false)} />
          : <CoachContextModal onClose={() => setShowCoachContext(false)} />
      )}
      {newDesign && closeSheet && (
        <CloseSheet
          key={closeSheet}
          session={session}
          routines={safeRoutines}
          onSave={handleFinishMission}
          onDiscard={() => { storeDiscard(); showNotify("Sesión descartada.", "info"); }}
          onClose={() => setCloseSheet(null)}
          driveOffer={driveBackupOffer}
          drive={drive}
          onDriveDone={() => setDriveBackupOffer(false)}
        />
      )}
      {exportSession && <SessionExportModal open session={exportSession} onClose={() => setExportSession(null)} />}

      {reportBlock && (
        <BlockReportModal block={reportBlock} onClose={() => setReportBlock(null)} />
      )}


      {!newDesign && pendingDurationSave && (
        <DurationAlarmModal
          durationSec={pendingDurationSave.completedSession.durationSec}
          onKeepAsIs={resolveDurationKeep}
          onDiscardDuration={resolveDurationDiscard}
          onCorrect={resolveDurationCorrect}
          onCancel={() => setPendingDurationSave(null)}
        />
      )}

      {!isTraining && !closeSheet && (showPostSessionBanner || driveBackupOffer) && (
        <PostSessionBanner
          showReport={showPostSessionBanner}
          driveOffer={driveBackupOffer}
          drive={newDesign ? drive : undefined}
          nuevo={newDesign}
          onSend={() => { setExportSession(closedSession); setShowPostSessionBanner(false); }}
          onClose={() => setShowPostSessionBanner(false)}
          onCloseDrive={() => setDriveBackupOffer(false)}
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
    </RestTimerProvider>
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
