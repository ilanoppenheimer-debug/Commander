import React, { useState } from 'react';
import { Settings, X } from 'lucide-react';
import Modal from '../ui/Modal';
import DataBackupTab from '../DataBackupTab';
import AppearanceTab from './AppearanceTab';
import EquipmentTab from './EquipmentTab';
import KeypadTab from './KeypadTab';

const SETTINGS_TABS = [
  { id: 'apariencia',  label: 'Apariencia' },
  { id: 'equipo',      label: 'Equipo'     },
  { id: 'incrementos', label: 'Teclado'    },
  { id: 'datos',       label: 'Datos'      },
];

// Modal de Ajustes. Mantiene solo estado local de UI (pestaña activa e inventario de discos expandido, que sobrevive
// al cambio de pestaña); todos los ajustes persistentes llegan por props y se escriben con los setters de App.
export default function SettingsModal({
  inventory,
  setInventory,
  barWeight,
  setBarWeight,
  barUnit,
  setBarUnit,
  accent,
  setAccent,
  showNotify,
  onClose,
  onGoToHistory,
  showPreSessionPreview,
  setShowPreSessionPreview,
  restBgMode,
  setRestBgMode,
  globalIncrementOverrides,
  setGlobalIncrementOverrides,
}) {
  const [settingsTab, setSettingsTab] = useState('apariencia');
  const [plateInventoryExpanded, setPlateInventoryExpanded] = useState(false);

  return (
    <Modal isOpen onClose={onClose} atras={onClose} size="full">
      <div
        className="bg-slate-900 w-full md:max-w-4xl lg:max-w-5xl h-[90vh] md:h-[85vh] rounded-t-2xl sm:rounded-2xl border border-slate-800 shadow-2xl flex flex-col"
      >
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900 rounded-t-2xl z-20 shrink-0">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5" /> Configuración
          </h2>
          {/* Todo se guarda al tocar cada control: este botón solo cierra. */}
          <button onClick={onClose} aria-label="Cerrar" title="Cerrar" className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition">
            <X size={20} />
          </button>
        </div>

        <div className="flex border-b border-slate-800 px-4 shrink-0 overflow-x-auto">
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSettingsTab(tab.id)}
              className={`px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${
                settingsTab === tab.id
                  ? 'border-accent-500 text-accent-400'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {settingsTab === 'apariencia' && (
            <AppearanceTab
              accent={accent}
              setAccent={setAccent}
              showPreSessionPreview={showPreSessionPreview}
              setShowPreSessionPreview={setShowPreSessionPreview}
              restBgMode={restBgMode}
              setRestBgMode={setRestBgMode}
            />
          )}

          {settingsTab === 'equipo' && (
            <EquipmentTab
              inventory={inventory}
              setInventory={setInventory}
              barWeight={barWeight}
              setBarWeight={setBarWeight}
              barUnit={barUnit}
              setBarUnit={setBarUnit}
              plateInventoryExpanded={plateInventoryExpanded}
              setPlateInventoryExpanded={setPlateInventoryExpanded}
            />
          )}

          {settingsTab === 'incrementos' && (
            <KeypadTab
              globalIncrementOverrides={globalIncrementOverrides}
              setGlobalIncrementOverrides={setGlobalIncrementOverrides}
            />
          )}

          {settingsTab === 'datos' && (
            <DataBackupTab showNotify={showNotify} onGoToHistory={onGoToHistory} />
          )}
        </div>
      </div>
    </Modal>
  );
}
