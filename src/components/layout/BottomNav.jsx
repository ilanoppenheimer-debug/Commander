import React from 'react';
import { useRestTimerContext } from '../../context/RestTimerContext';
import { clock } from '../session-new/format';
import { KettlebellIcon } from '../session-new/KettlebellIcon';
import { requestGoToCurrent } from '../../utils/goToCurrent';

export default function BottomNav({ tabs, activeTab, isTraining, onSelect, compact = false, plain = false }) {
  const rest = useRestTimerContext(); // «Diseño nuevo»: con un descanso corriendo, el botón central de la barra compacta (sin proveedor, nada)
  if (plain) { // «Diseño nuevo» sin sesión: cuatro íconos, con el mismo alto que la barra de la sesión (no salta al iniciar)
    return (
      <nav aria-label="Secciones" className="fixed bottom-0 left-0 right-0 bg-ic-bg border-t border-ic-line pb-safe z-40" data-testid="bottom-nav-plain">
        <div className="max-w-md md:max-w-xl mx-auto flex justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} type="button" onClick={() => onSelect(tab.id)} aria-label={tab.label} aria-current={isActive ? 'page' : undefined} className={`flex-1 h-[52px] flex items-center justify-center ${isActive ? 'text-ic-text' : 'text-ic-faint'}`}>
                <Icon className="w-6 h-6" strokeWidth={isActive ? 2.4 : 1.8} />
              </button>
            );
          })}
        </div>
      </nav>
    );
  }
  if (compact) {
    // Dos pestañas a cada lado y un hueco al centro con el botón redondo (SIEMPRE, mientras hay sesión): con un descanso corriendo es el descanso (tiempo en volt; rojo con cuadrado
    // en los últimos 10 s); sin descanso, una pesa rusa que lleva a la serie en curso. La pestaña de la sesión (Rutinas) conserva su ícono, en negrita mientras hay sesión.
    const half = Math.ceil(tabs.length / 2);
    const tabBtn = (tab) => {
      const Icon = tab.icon;
      const isActive = activeTab === tab.id;
      const isSession = tab.id === 'routines';
      return (
        <button key={tab.id} type="button" onClick={() => onSelect(tab.id)} aria-label={tab.label} aria-current={isActive ? 'page' : undefined} className={`flex-1 h-[52px] flex items-center justify-center ${isActive ? 'text-ic-text' : isSession ? 'text-ic-muted' : 'text-ic-faint'}`}>
          <Icon className="w-6 h-6" strokeWidth={isSession ? 2.8 : isActive ? 2.4 : 1.8} />
        </button>
      );
    };
    const running = !!rest?.running;
    const ending = running && !!rest.alertRed; // últimos 10 s: rojo y un toque lo termina
    return (
      <nav aria-label="Secciones" className="fixed bottom-0 left-0 right-0 bg-ic-bg border-t border-ic-line pb-safe z-40" data-testid="bottom-nav-compact">
        <div className="max-w-md md:max-w-xl mx-auto flex justify-around relative">
          {tabs.slice(0, half).map(tabBtn)}
          <div className="w-[96px] shrink-0" aria-hidden="true" />
          {tabs.slice(half).map(tabBtn)}
          {running ? (
            <button
              type="button" data-testid="rest-center" data-ending={ending ? 'true' : 'false'}
              onClick={() => { if (ending) { rest.resetTimer(); rest.closeSheet(); } else rest.openSheet(); }}
              aria-label={ending ? `Terminar descanso ${clock(rest.displaySecs)}` : `Hoja del descanso ${clock(rest.displaySecs)}`}
              className={`absolute left-1/2 -translate-x-1/2 bottom-0 w-[84px] h-[84px] rounded-full flex flex-col items-center justify-center ${ending ? 'bg-int-red' : 'bg-ic-bg border-[3px] border-volt'}`}
            >
              {ending && <span data-testid="rest-end-icon" className="mb-1 block w-5 h-5 rounded-[5px] bg-white" aria-hidden="true" />}
              <span data-testid="nav-rest-time" className={`font-cond font-extrabold text-[28px] leading-none tabular-nums ${ending ? 'text-white' : 'text-volt'}`}>{clock(rest.displaySecs)}</span>
            </button>
          ) : (
            <button
              type="button" data-testid="go-current"
              onClick={() => { if (activeTab !== 'routines') onSelect('routines'); requestGoToCurrent(); }}
              aria-label="Ir a la serie en curso"
              className="absolute left-1/2 -translate-x-1/2 bottom-0 w-[84px] h-[84px] rounded-full flex items-center justify-center bg-ic-surface border-[3px] border-ic-line text-ic-muted"
            >
              <KettlebellIcon />
            </button>
          )}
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
