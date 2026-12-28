import React from 'react';
import { Info, ChevronDown } from 'lucide-react';
import { PLATE_CONFIG } from '../../constants/gymConstants';
import { useDesignStore } from '../../stores/designStore';
import DiscosQueHay from './DiscosQueHay';

// Pestaña "Equipo" de Ajustes. El estado expandido/colapsado del inventario vive en SettingsModal (sobrevive al
// cambio de pestaña); el inventario, la barra y su unidad llegan por props desde App.
export default function EquipmentTab({ inventory, setInventory, barWeight, setBarWeight, barUnit, setBarUnit, plateInventoryExpanded, setPlateInventoryExpanded }) {
  const nuevo = useDesignStore((st) => st.newDesign);
  const totalPlateCount = Object.values(inventory?.kg || {}).reduce((s, v) => s + (v || 0), 0)
    + Object.values(inventory?.lb || {}).reduce((s, v) => s + (v || 0), 0);

  const updateCount = (unit, weight, delta) => {
    setInventory((prev) => {
      const currentUnitInventory = prev?.[unit] || {};
      const currentCount = currentUnitInventory[weight] || 0;
      return {
        ...prev,
        [unit]: { ...currentUnitInventory, [weight]: Math.max(0, currentCount + delta) },
      };
    });
  };

  const sortedKg = Object.keys(PLATE_CONFIG.kg).map(Number).sort((a, b) => b - a);
  const sortedLb = Object.keys(PLATE_CONFIG.lb).map(Number).sort((a, b) => b - a);

  return (
      <div className="space-y-6">
        <section>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2"><Info size={14} /> La barra</h3>
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex gap-4">
            <div className="flex-1">
              <label className="text-[10px] uppercase text-slate-400 font-bold">Peso</label>
              <input type="number" value={barWeight} onChange={(e) => setBarWeight(e.target.value)} className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white font-bold mt-1" />
            </div>
            <div className="flex flex-col">
              <label className="text-[10px] uppercase text-slate-400 font-bold mb-1">Unidad</label>
              <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-600">
                {["kg", "lb"].map((u) => (
                  <button key={u} onClick={() => setBarUnit(u)} className={`px-3 py-2 rounded text-xs font-bold ${barUnit === u ? "bg-slate-700 text-white" : "text-slate-500"}`}>{u.toUpperCase()}</button>
                ))}
              </div>
            </div>
          </div>
        </section>
        {nuevo ? <DiscosQueHay inventory={inventory} setInventory={setInventory} barUnit={barUnit} /> : (
        <section>
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <button
              onClick={() => setPlateInventoryExpanded(v => !v)}
              className="w-full flex items-center justify-between p-4"
            >
              <div className="text-left">
                <div className="text-sm font-bold text-white">Inventario de discos</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{totalPlateCount} discos configurados</div>
              </div>
              <ChevronDown
                size={18}
                className={`text-slate-400 transition-transform duration-200 ${plateInventoryExpanded ? 'rotate-180' : ''}`}
              />
            </button>

            {plateInventoryExpanded && (
              <div className="px-4 pb-4 space-y-4 border-t border-slate-700">
                {[{ u: "kg", weights: sortedKg, label: "Kilos" }, { u: "lb", weights: sortedLb, label: "Libras" }].map(({ u, weights, label }) => (
                  <div key={u} className="pt-4">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">{label}</h4>
                    <div className="space-y-2">
                      {weights.map((w) => {
                        const count = inventory?.[u] ? inventory[u][w] || 0 : 0;
                        const cfg = PLATE_CONFIG[u]?.[w];
                        return (
                          <div key={w} className="flex items-center justify-between bg-slate-900/50 p-2 rounded-lg border border-slate-800">
                            <div className="flex items-center gap-3">
                              <div style={{ backgroundColor: cfg?.fill || "#334155", borderColor: cfg?.stroke || "#475569", color: cfg?.text || "#ffffff" }} className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold shadow-sm">{w}</div>
                              <span className="text-slate-400 text-sm font-medium">{w} {u}</span>
                            </div>
                            <div className="flex items-center bg-slate-800 rounded-lg border border-slate-700">
                              <button onClick={() => updateCount(u, w, -2)} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 rounded-l-lg">-2</button>
                              <div className="w-8 text-center font-bold text-white text-sm">{count}</div>
                              <button onClick={() => updateCount(u, w, 2)} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 rounded-r-lg">+2</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
        )}
      </div>
  );
}
