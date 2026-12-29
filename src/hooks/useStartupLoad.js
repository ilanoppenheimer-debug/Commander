import { useEffect } from 'react';
import { DEFAULT_INVENTORY_STATE } from '../constants/gymConstants';
import { useSessionStore } from '../stores/sessionStore';
import { getSetting } from '../db/repository';
import { disenoGuardado } from '../stores/designStore';
import { purgeExpiredTrash } from '../db/trash';
import { migrateFromLocalStorageIfNeeded, fixHardcodedRoutineIds, sanitizeInvalidSetValues } from '../db/migrations';
import { migrateLegacyModes } from '../db/migrations/migrateLegacyModes';
import { migrateMainLiftTags } from '../db/migrations/migrateMainLiftTags';
import { inventarioSinGuardar } from './inventarioSinGuardar';
import { migrateAddNotesFields } from '../db/migrations/migrateAddNotesFields';
import { migrateMuscleGroups } from '../db/migrations/migrateMuscleGroups';
import { migrateBackfillBlock2A } from '../db/migrations/migrateBackfillBlock2A';
import { migrateCleanupResidualBlocks } from '../db/migrations/migrateCleanupResidualBlocks';
import { normalizeBackgroundMode } from '../features/restBackground';

// Arranque de la app: migraciones, purga de la Papelera, carga de ajustes desde Dexie y sesión activa. El código y el ORDEN son
// los de AppMain, movidos tal cual (tests/bootOrder.test.js fija la traza). Se preserva a propósito, sin "arreglar":
//   · migrateMainLiftTags se llama SIN await,
//   · purgeExpiredTrash() corre en paralelo con la lectura de los ajustes,
//   · (en usePersistencia, ver useSettingsPersistence) setBackgroundMode se llama antes de que los ajustes carguen.
// Los setters y el ref isSettingsLoaded siguen siendo de App.
export function useStartupLoad({
  isSettingsLoaded, setIsMigrating,
  setBarWeight, setBarUnit, setAccent, setActiveModeId, setActiveTab, setHistoryMode,
  setModes, setInventory, setShowPreSessionPreview, setRestBgMode, setGlobalIncrementOverrides, setNewDesign,
}) {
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
      const keys = ['barWeight','barUnit','accent','activeModeId','activeTab','historyMode','modes','inventory','showPreSessionPreview','restBackgroundMode','globalIncrementOverrides','newDesign'];
      const values = await Promise.all(keys.map(k => getSetting(k)));
      const s = Object.fromEntries(keys.map((k, i) => [k, values[i]]));

      if (s.barWeight !== undefined) setBarWeight(s.barWeight);
      if (s.barUnit   !== undefined) setBarUnit(s.barUnit);
      if (s.accent    !== undefined) setAccent(s.accent);
      if (s.activeModeId !== undefined) setActiveModeId(s.activeModeId);
      // Sin diseño guardado y con la pestaña Bloques del anterior: se muestra «Ahora» sin escribir nada al abrir.
      if (s.activeTab !== undefined) setActiveTab(s.newDesign == null && s.activeTab === 'blocks' ? 'routines' : s.activeTab);
      if (s.historyMode !== undefined) setHistoryMode(s.historyMode);
      if (s.modes !== undefined && Array.isArray(s.modes) && s.modes.length > 0) setModes(s.modes);
      if (s.inventory !== undefined) {
        // Bug 1 fix: spread defaults first, then user data (user data wins)
        const completo = {
          kg: { ...DEFAULT_INVENTORY_STATE.kg, ...(s.inventory?.kg || {}) },
          lb: { ...DEFAULT_INVENTORY_STATE.lb, ...(s.inventory?.lb || {}) },
        };
        if (disenoGuardado(s.newDesign)) inventarioSinGuardar.add(completo); // diseño nuevo: abrir la app no reescribe el inventario (TECLADO.md §4)
        setInventory(completo);
      }

      if (s.showPreSessionPreview !== undefined) setShowPreSessionPreview(s.showPreSessionPreview);
      // old values: 'full' = Completo; 'pip', 'off' or nothing = PiP
      setRestBgMode(normalizeBackgroundMode(s.restBackgroundMode));
      if (s.globalIncrementOverrides !== undefined && s.globalIncrementOverrides !== null) setGlobalIncrementOverrides(s.globalIncrementOverrides);

      setNewDesign(disenoGuardado(s.newDesign));

      // Hydrate active session from Dexie
      await useSessionStore.getState().hydrateFromDb();

      isSettingsLoaded.current = true;
      setIsMigrating(false);
    })();
  }, []);
}
