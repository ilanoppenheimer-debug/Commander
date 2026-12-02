import React from 'react';
import { Info } from 'lucide-react';

// Toast de App (un solo slot). Pieza sin estado: movida tal cual desde App.jsx (E2 del refactor). El estado y el
// temporizador siguen en App (showNotify); `onDismiss` = limpiar el timeout y cerrar, igual que antes. El botón de
// acción cierra primero y después ejecuta su onClick, en ese orden.
export default function Toast({ notification, onDismiss }) {
  return (
    <div onClick={onDismiss} className={`fixed top-4 left-1/2 -translate-x-1/2 z-[300] w-max max-w-[90vw] cursor-pointer px-4 py-2 rounded-full font-bold text-xs shadow-xl animate-fade-in-down flex items-center gap-2 ${notification.type === 'error' ? 'bg-red-600 text-white' : notification.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-slate-800 border border-sky-500 text-sky-400'}`}>
      <Info size={14} />
      {notification.msg}
      {notification.action && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
            notification.action.onClick();
          }}
          className="-my-2 -mr-2 ml-1 min-h-[44px] min-w-[88px] px-3 rounded-full text-[11px] font-black tracking-wider uppercase text-white bg-sky-600 hover:bg-sky-500 active:bg-sky-700"
        >
          {notification.action.label}
        </button>
      )}
    </div>
  );
}
