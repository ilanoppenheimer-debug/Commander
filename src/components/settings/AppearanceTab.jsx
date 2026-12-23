import React from 'react';
import { Sparkles } from 'lucide-react';
import { ACCENT_PRESETS } from '../../constants/gymConstants';
import { REST_BG_MODES } from '../../features/restBackground';
import { useDesignStore } from '../../stores/designStore';

// Pestaña "Apariencia" de Ajustes: sin estado propio; todo llega por props (el estado vive en App).
export default function AppearanceTab({ accent, setAccent, showPreSessionPreview, setShowPreSessionPreview, restBgMode, setRestBgMode }) {
  const newDesign = useDesignStore(s => s.newDesign);
  const setNewDesign = useDesignStore(s => s.setNewDesign);
  return (
      <section>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Sparkles size={14} /> Apariencia
        </h3>
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-3">Color de acento</div>
          <div className="flex flex-wrap gap-3">
            {ACCENT_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => setAccent(p.id)}
                title={p.label}
                className={`w-10 h-10 rounded-full border-2 transition-all active:scale-95 ${accent === p.id ? "border-white ring-2 ring-white/40 scale-110" : "border-slate-700 hover:border-slate-500"}`}
                style={{ backgroundColor: p.swatch }}
              >
                <span className="sr-only">{p.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 mt-4 space-y-4">
          {!newDesign && ( // diseño nuevo: las plantillas inician directo (el valor guardado no se toca)
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-white">Editor antes de iniciar</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Al iniciar una plantilla, abre un editor primero.</div>
            </div>
            <button
              type="button"
              onClick={() => setShowPreSessionPreview(v => !v)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors ${showPreSessionPreview ? 'bg-accent-600' : 'bg-slate-700'}`}
            >
              <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform ${showPreSessionPreview ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
          )}
          <div>
            <div className="text-sm font-bold text-white">Descanso fuera de la app</div>
            <div className="text-[10px] text-slate-500 mt-0.5 mb-2">Se aplica desde el próximo descanso.</div>
            <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-600" role="radiogroup" aria-label="Descanso fuera de la app">
              {REST_BG_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={restBgMode === m.id}
                  onClick={() => setRestBgMode(m.id)}
                  className={`flex-1 min-h-[44px] px-2 rounded text-xs font-bold ${restBgMode === m.id ? 'bg-accent-600 text-black' : 'text-slate-400'}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="mt-2 space-y-1">
              {REST_BG_MODES.map((m) => (
                <div key={m.id} className={`text-[10px] ${restBgMode === m.id ? 'text-slate-300' : 'text-slate-500'}`}>{m.hint}</div>
              ))}
            </div>
          </div>
        </div>
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 mt-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-white">Diseño nuevo · en prueba</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Puedes volver al actual cuando quieras.</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={newDesign}
              aria-label="Diseño nuevo"
              onClick={() => setNewDesign(!newDesign)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors ${newDesign ? 'bg-accent-600' : 'bg-slate-700'}`}
            >
              <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform ${newDesign ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>
      </section>
  );
}
