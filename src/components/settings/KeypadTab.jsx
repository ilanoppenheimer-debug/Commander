import React from 'react';
import { Timer } from 'lucide-react';
import { DEFAULT_INCREMENTS_BY_EQUIPMENT } from '../keypad/keypadConfig';

// Pestaña "Teclado" (incrementos del teclado custom) de Ajustes: sin estado propio.
export default function KeypadTab({ globalIncrementOverrides, setGlobalIncrementOverrides }) {
  return (
      <section className="space-y-4">
        <div>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2">
            <Timer size={14} /> Teclado personalizado: incrementos
          </h3>
          <p className="text-[10px] text-slate-500 mb-3">
            Botones de ajuste rápido al editar peso. Tap largo sobre un botón ± en el teclado para cambiarlo en el momento.
          </p>
        </div>
        <div className="space-y-2">
          {Object.entries(DEFAULT_INCREMENTS_BY_EQUIPMENT).map(([equip, defaults]) => {
            const cur = globalIncrementOverrides?.weight?.[equip] || defaults.weight;
            const updateInc = (size, val) => {
              setGlobalIncrementOverrides(prev => ({
                ...prev,
                weight: { ...(prev?.weight || {}), [equip]: { ...cur, [size]: val } }
              }));
            };
            const equipLabel = { barbell: 'Barra', dumbbell: 'Mancuernas', cable: 'Polea', machine: 'Máquina', kettlebell: 'Kettlebell', bodyweight: 'Peso corporal', smith: 'Multipower', landmine: 'Landmine', band: 'Banda elástica', other: 'Otro' }[equip] || equip;
            return (
              <div key={equip} className="bg-slate-800 rounded-xl border border-slate-700 p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-slate-200">{equipLabel}</span>
                  <button
                    onClick={() => {
                      setGlobalIncrementOverrides(prev => {
                        const w = { ...(prev?.weight || {}) };
                        delete w[equip];
                        return { ...prev, weight: w };
                      });
                    }}
                    className="text-[10px] text-slate-500 hover:text-slate-300"
                  >
                    Resetear
                  </button>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-500 w-12">Chico:</span>
                  <select
                    value={cur.small}
                    onChange={(e) => updateInc('small', parseFloat(e.target.value))}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200 text-xs"
                  >
                    {defaults.weight.options.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                  <span className="text-slate-500 w-12">Grande:</span>
                  <select
                    value={cur.large}
                    onChange={(e) => updateInc('large', parseFloat(e.target.value))}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200 text-xs"
                  >
                    {defaults.weight.options.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </section>
  );
}
