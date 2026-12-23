import React from 'react';
import { Info, CheckCircle2, AlertCircle, AlertTriangle } from 'lucide-react';
import { useNewDesign } from '../../hooks/useNewDesign';

// «Diseño nuevo»: siempre sobre ic-line con texto ic-text; lo que distingue al error y a la advertencia es su ícono, su color y el borde. Volt: solo la acción.
const NEW_KIND = {
  error: { Icon: AlertCircle, icon: 'text-int-red', border: 'border-int-red' },
  warning: { Icon: AlertTriangle, icon: 'text-int-yellow', border: 'border-int-yellow' },
  success: { Icon: CheckCircle2, icon: 'text-int-green', border: 'border-transparent' },
  info: { Icon: Info, icon: 'text-ic-muted', border: 'border-transparent' },
};

// Toast de App (un solo slot). Pieza sin estado: movida tal cual desde App.jsx (E2 del refactor). El estado y el
// temporizador siguen en App (showNotify); `onDismiss` = limpiar el timeout y cerrar, igual que antes. El botón de
// acción cierra primero y después ejecuta su onClick, en ese orden.
export default function Toast({ notification, onDismiss }) {
  const newDesign = useNewDesign();
  const kind = NEW_KIND[notification.type] || NEW_KIND.info;
  const Icon = newDesign ? kind.Icon : Info;
  const skin = newDesign
    ? `bg-ic-line text-ic-text border ${kind.border}`
    : (notification.type === 'error' ? 'bg-red-600 text-white' : notification.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-slate-800 border border-sky-500 text-sky-400');
  return (
    <div onClick={onDismiss} className={`fixed top-4 left-1/2 -translate-x-1/2 z-[300] w-max max-w-[90vw] cursor-pointer px-4 py-2 rounded-full font-bold text-xs shadow-xl animate-fade-in-down flex items-center gap-2 ${skin}`}>
      <Icon size={14} className={newDesign ? `shrink-0 ${kind.icon}` : undefined} />
      {notification.msg}
      {notification.action && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
            notification.action.onClick();
          }}
          className={`-my-2 -mr-2 ml-1 min-h-[44px] min-w-[88px] px-3 rounded-full text-[11px] font-black tracking-wider uppercase ${newDesign ? 'text-volt' : 'text-white bg-sky-600 hover:bg-sky-500 active:bg-sky-700'}`}
        >
          {notification.action.label}
        </button>
      )}
    </div>
  );
}
