import React from 'react';
import { Dumbbell, Settings } from 'lucide-react';
import { fmtDate } from '../../utils/dateFormat';
import { plural } from '../../utils/plural';

// Encabezado de App. Pieza sin estado: movida tal cual desde App.jsx (E2 del refactor).
export default function AppHeader({ isTraining, history, onHome, onOpenSettings }) {
  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30">
      <div className="max-w-md md:max-w-5xl lg:max-w-6xl xl:max-w-[88rem] mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={onHome}>
          <div className="p-1.5 bg-gradient-to-br from-accent-600 to-red-600 rounded shadow-lg shadow-accent-900/20">
            <Dumbbell className="text-white w-5 h-5" />
          </div>
          <h1 className="text-base font-semibold tracking-wider text-white uppercase leading-none">Iron Cmdr</h1>
        </div>

        {/* Contextual center widget */}
        <div className="flex-1 flex justify-center px-4">
          {isTraining ? (
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Sesión activa
            </span>
          ) : (
            <span className="text-[10px] text-slate-600 font-mono hidden sm:block">
              {history.length > 0
                ? `${plural(history.length, 'sesión')} · Última: ${history[0]?.completedAt ? fmtDate(history[0].completedAt) : '—'}`
                : 'Sin sesiones aún'
              }
            </span>
          )}
        </div>

        <div className="flex gap-2 shrink-0">
          <button onClick={onOpenSettings} className="p-2 text-slate-400 hover:text-white transition-colors" title="Configuración"><Settings className="w-5 h-5" /></button>
        </div>
      </div>

    </header>
  );
}
