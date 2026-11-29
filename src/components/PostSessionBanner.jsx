import React from 'react';
import { X } from 'lucide-react';

// Banner "¿Pedís rutina al coach?" tras guardar una sesión. Pieza sin estado: movida tal cual desde App.jsx (E2 del
// refactor). Cuándo se muestra (showPostSessionBanner && !isTraining) lo sigue decidiendo App.
export default function PostSessionBanner({ onGenerate, onClose }) {
  return (
    <div className="fixed bottom-20 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none">
      <div className="bg-slate-900 border border-accent-500/40 rounded-2xl p-3 shadow-2xl max-w-sm w-full flex items-center gap-3 pointer-events-auto animate-fade-in">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white">¿Pedís rutina al coach?</p>
          <p className="text-[10px] text-slate-400">Generá el contexto para pegarlo en Claude.</p>
        </div>
        <button
          onClick={onGenerate}
          className="shrink-0 px-3 py-1.5 bg-accent-600 text-black text-xs font-bold rounded-lg hover:bg-accent-500 transition"
        >
          Generar
        </button>
        <button
          onClick={onClose}
          className="shrink-0 p-1 text-slate-500 hover:text-white transition"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
