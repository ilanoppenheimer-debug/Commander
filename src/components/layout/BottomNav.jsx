import React from 'react';
import { useRestTimerContext } from '../../context/RestTimerContext';
import { clock } from '../session-new/format';

// Barra de pestañas inferior. Pieza sin estado: movida tal cual desde App.jsx (E2 del refactor).
// `compact` («Diseño nuevo» con sesión activa): solo íconos, ~52 px, siempre visible (fija abajo: no se esconde con el scroll). Sin `compact`, el HTML es el de siempre.
export default function BottomNav({ tabs, activeTab, isTraining, onSelect, compact = false }) {
  const rest = useRestTimerContext(); // «Diseño nuevo»: con un descanso corriendo, la pestaña de la sesión muestra el tiempo (sin proveedor, nada)
  if (compact) {
    return (
      <nav aria-label="Secciones" className="fixed bottom-0 left-0 right-0 bg-ic-bg border-t border-ic-line pb-safe z-40" data-testid="bottom-nav-compact">
        <div className="max-w-md md:max-w-xl mx-auto flex justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            // La pestaña de la sesión con un descanso corriendo: el tiempo en volt en lugar del ícono. Tocarla abre la hoja del descanso si ya estás en la sesión;
            // desde otra pestaña te lleva a la sesión (si no, no habría cómo volver a ella mientras el descanso corre).
            const resting = tab.id === 'routines' && !!rest?.running;
            return (
              <button key={tab.id} type="button" onClick={() => (resting && isActive ? rest.openSheet() : onSelect(tab.id))} aria-label={resting ? `${tab.label} · descanso ${clock(rest.displaySecs)}` : tab.label} aria-current={isActive ? 'page' : undefined} className={`flex-1 h-[52px] flex items-center justify-center ${isActive ? 'text-ic-text' : 'text-ic-faint'}`}>
                {resting
                  ? <span data-testid="nav-rest-time" className="font-cond font-extrabold text-[22px] leading-none text-volt tabular-nums">{clock(rest.displaySecs)}</span>
                  : <Icon className="w-6 h-6" strokeWidth={isActive ? 2.4 : 1.8} />}
              </button>
            );
          })}
        </div>
      </nav>
    );
  }
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-xl border-t border-slate-800 pb-safe z-40">
      <div className="max-w-md md:max-w-xl mx-auto flex justify-around p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => onSelect(tab.id)} className={`flex-1 flex flex-col items-center gap-1 p-3 rounded-xl transition-all duration-300 relative ${isActive ? 'text-accent-500' : 'text-slate-500 hover:text-slate-300'}`}>
              {isActive && <span className="absolute -top-1 w-12 h-1 bg-accent-500 rounded-b-full shadow-[0_0_10px_rgb(var(--accent-500)/0.5)]"></span>}
              <Icon className={`w-6 h-6 ${isActive ? 'scale-110 drop-shadow-lg' : 'scale-100'} transition-transform`} />
              <span className="text-[9px] font-bold uppercase tracking-wide">{tab.label}</span>
              {tab.id === 'routines' && isTraining && !isActive && (
                <span className="absolute top-[8px] right-[25%] w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_6px_#10b981]"></span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
