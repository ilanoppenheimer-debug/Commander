import React from 'react';
import { X } from 'lucide-react';
import { useRestTimerContext } from '../../context/RestTimerContext';
import { clock } from '../session-new/format';
import { KettlebellIcon } from '../session-new/KettlebellIcon';
import { EspaldaIcon } from '../icons/EspaldaIcon';
import { requestGoToCurrent } from '../../utils/goToCurrent';

// «Diseño nuevo» (zona 8): la barra tiene siempre la misma forma, dos pestañas a cada lado y el botón redondo al centro, que es «entrenar».
// Sin sesión, la espalda (abre el menú INICIAR; abierto, es la ✕); con sesión y fuera de ella, la pesa rusa o el descanso (vuelve a la sesión); dentro, el descanso o ir a la serie.
const CIRCULO = 'absolute left-1/2 -translate-x-1/2 bottom-0 w-[104px] h-[104px] rounded-full flex flex-col items-center justify-center';
const Tiempo = ({ secs, className }) => <span data-testid="nav-rest-time" className={`font-cond font-extrabold text-[34px] leading-none tabular-nums ${className}`}>{clock(secs)}</span>;

function Centro({ isTraining, enSesion, lista, menuAbierto, onIniciar, onEntrar }) {
  const rest = useRestTimerContext(); // sin proveedor, nada
  const running = !!rest?.running;
  const ending = running && !!rest.alertRed; // últimos 10 s: rojo (dentro de la sesión, un toque lo termina)
  if (!isTraining) {
    return (
      <button
        type="button" data-testid="go-iniciar" onClick={onIniciar} aria-expanded={menuAbierto}
        aria-label={menuAbierto ? 'Cerrar' : lista ? 'Iniciar entrenamiento, hay una rutina lista' : 'Iniciar entrenamiento'}
        className={`${CIRCULO} bg-ic-surface border-[3px] border-ic-line text-ic-text`}
      >
        {menuAbierto ? <X size={40} strokeWidth={2.6} aria-hidden="true" /> : <EspaldaIcon size={92} />}
        {lista && !menuAbierto && <span data-testid="punto-lista" className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-volt border-[3px] border-ic-bg" aria-hidden="true" />}
      </button>
    );
  }
  if (!enSesion) {
    return (
      <button
        type="button" data-testid="volver-sesion" data-ending={ending ? 'true' : 'false'}
        onClick={() => { onEntrar(); requestGoToCurrent(); }}
        aria-label={running ? `Volver a la sesión, descanso ${clock(rest.displaySecs)}` : 'Volver a la sesión'}
        className={`${CIRCULO} ${ending ? 'bg-int-red' : 'bg-ic-surface border-[3px] border-volt text-ic-text'}`}
      >
        {running ? <Tiempo secs={rest.displaySecs} className={ending ? 'text-white' : 'text-volt'} /> : <KettlebellIcon size={52} />}
      </button>
    );
  }
  if (running) {
    return (
      <button
        type="button" data-testid="rest-center" data-ending={ending ? 'true' : 'false'}
        onClick={() => { if (ending) { rest.resetTimer(); rest.closeSheet(); } else rest.openSheet(); }}
        aria-label={ending ? `Terminar descanso ${clock(rest.displaySecs)}` : `Hoja del descanso ${clock(rest.displaySecs)}`}
        className={`${CIRCULO} ${ending ? 'bg-int-red' : 'bg-ic-bg border-[3px] border-volt'}`}
      >
        {ending && <span data-testid="rest-end-icon" className="mb-1.5 block w-6 h-6 rounded-md bg-white" aria-hidden="true" />}
        <Tiempo secs={rest.displaySecs} className={ending ? 'text-white' : 'text-volt'} />
      </button>
    );
  }
  return (
    <button type="button" data-testid="go-current" onClick={requestGoToCurrent} aria-label="Ir a la serie en curso" className={`${CIRCULO} bg-ic-surface border-[3px] border-ic-line text-ic-muted`}>
      <KettlebellIcon size={52} />
    </button>
  );
}

export default function BottomNav({ tabs, activeTab, isTraining, onSelect, nuevo = false, enSesion = false, lista = false, menuAbierto = false, onIniciar, onEntrar }) {
  if (nuevo) {
    const half = Math.ceil(tabs.length / 2);
    const tabBtn = (tab) => {
      const Icon = tab.icon;
      const isActive = !enSesion && activeTab === tab.id; // dentro de la sesión ninguna pestaña va marcada
      return (
        <button key={tab.id} type="button" onClick={() => onSelect(tab.id)} aria-label={tab.label} aria-current={isActive ? 'page' : undefined} className={`flex-1 h-[52px] flex items-center justify-center ${isActive ? 'text-ic-text' : 'text-ic-faint'}`}>
          <Icon className="w-6 h-6" strokeWidth={isActive ? 2.4 : 1.8} />
        </button>
      );
    };
    return (
      <nav aria-label="Secciones" className="fixed bottom-0 left-0 right-0 bg-ic-bg border-t border-ic-line pb-safe z-40" data-testid={isTraining ? 'bottom-nav-compact' : 'bottom-nav-plain'}>
        <div className="max-w-md md:max-w-xl mx-auto flex justify-around relative">
          {tabs.slice(0, half).map(tabBtn)}
          <div className="w-[112px] shrink-0" aria-hidden="true" />
          {tabs.slice(half).map(tabBtn)}
          <Centro isTraining={isTraining} enSesion={enSesion} lista={lista} menuAbierto={menuAbierto} onIniciar={onIniciar} onEntrar={onEntrar} />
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
