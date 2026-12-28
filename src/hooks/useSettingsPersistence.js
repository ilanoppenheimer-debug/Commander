import { inventarioSinGuardar } from './inventarioSinGuardar';
import { useEffect } from 'react';
import { setSetting } from '../db/repository';
import { setBackgroundMode } from '../features/restBackground';

// Persiste cada ajuste en Dexie cuando cambia (solo después de la carga inicial: isSettingsLoaded). Los 11 efectos y su orden son
// los de AppMain. El de restBgMode llama a setBackgroundMode ANTES de la guarda a propósito (preservado tal cual: al montar aplica
// el modo por defecto antes de cargar los ajustes).
export function useSettingsPersistence({
  isSettingsLoaded,
  barWeight, barUnit, accent, activeModeId, activeTab, historyMode, modes, inventory,
  showPreSessionPreview, globalIncrementOverrides, restBgMode, newDesign,
}) {
  useEffect(() => { if (isSettingsLoaded.current) setSetting('barWeight', barWeight); }, [barWeight]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('barUnit', barUnit); }, [barUnit]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('accent', accent); }, [accent]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('activeModeId', activeModeId); }, [activeModeId]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('activeTab', activeTab); }, [activeTab]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('historyMode', historyMode); }, [historyMode]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('modes', modes); }, [modes]);
  useEffect(() => { if (isSettingsLoaded.current && !inventarioSinGuardar.has(inventory)) setSetting('inventory', inventory); }, [inventory]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('showPreSessionPreview', showPreSessionPreview); }, [showPreSessionPreview]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('globalIncrementOverrides', globalIncrementOverrides); }, [globalIncrementOverrides]);
  useEffect(() => { setBackgroundMode(restBgMode); if (isSettingsLoaded.current) setSetting('restBackgroundMode', restBgMode); }, [restBgMode]);
  useEffect(() => { if (isSettingsLoaded.current) setSetting('newDesign', newDesign); }, [newDesign]);
}
