import React from 'react';
import { ChevronDown } from 'lucide-react';
import { EQUIPMENT_TYPES } from '../../constants/gymConstants';
import { offeredImplements } from '../../utils/exerciseVariant';

// Selector de implemento de un ejercicio (sesión activa y editor del historial). "Esta variante": los implementos que la variante ofrece
// (tabla de familias, o con los que se usó); el resto va en "Otro". `value` null = "Sin definir".
export default function ImplementSelect({ name, value, history, onChange, ariaLabel }) {
  const mine = offeredImplements(name, history);
  const first = EQUIPMENT_TYPES.filter(eq => mine.includes(eq.id));
  const rest = EQUIPMENT_TYPES.filter(eq => !mine.includes(eq.id));
  return (
    <div className="relative">
      <select
        value={value || ""}
        aria-label={ariaLabel || undefined}
        onChange={(e) => onChange(e.target.value || null)}
        className={`appearance-none bg-slate-800 text-[10px] font-bold uppercase tracking-wider px-2 py-1 pr-6 rounded border focus:outline-none focus:border-accent-500 cursor-pointer ${value ? 'text-slate-300 border-slate-600' : 'text-amber-300 border-amber-500/60'}`}
      >
        <option value="">Sin definir</option>
        {first.length > 0 && (
          <optgroup label="Esta variante">
            {first.map((eq) => <option key={eq.id} value={eq.id}>{eq.label}</option>)}
          </optgroup>
        )}
        {rest.length > 0 && (
          <optgroup label={first.length > 0 ? "Otro" : "Implemento"}>
            {rest.map((eq) => <option key={eq.id} value={eq.id}>{eq.label}</option>)}
          </optgroup>
        )}
      </select>
      <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
    </div>
  );
}
