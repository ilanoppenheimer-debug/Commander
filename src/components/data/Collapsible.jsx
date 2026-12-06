import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

// Secciones plegables de Ajustes → Datos.
// - Section: grande (Respaldos / Mantenimiento). Recuerda abierta/cerrada por dispositivo en localStorage (solo comodidad: si falla, usa el valor por defecto).
// - Disclosure: pequeña, dentro de una sección. No recuerda nada (siempre arranca en defaultOpen).
const KEY = 'datosSecciones';
const readStore = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const writeStore = (id, open) => { try { localStorage.setItem(KEY, JSON.stringify({ ...readStore(), [id]: open })); } catch { /* sin almacenamiento: no se recuerda */ } };

export function Section({ id, title, summary = null, defaultOpen = false, children }) {
  const [open, setOpen] = useState(() => { const v = readStore()[id]; return typeof v === 'boolean' ? v : defaultOpen; });
  const toggle = () => { setOpen((o) => { writeStore(id, !o); return !o; }); };
  return (
    <section data-testid={`datos-seccion-${id}`} className="space-y-4">
      <button
        onClick={toggle}
        aria-expanded={open}
        className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-left"
      >
        {open ? <ChevronDown size={16} className="text-slate-400 shrink-0" /> : <ChevronRight size={16} className="text-slate-400 shrink-0" />}
        <span className="flex-1 text-sm font-black text-white uppercase tracking-wider">{title}</span>
        {!open && summary && <span className="text-[10px] text-slate-500">{summary}</span>}
      </button>
      {open && <div className="space-y-6">{children}</div>}
    </section>
  );
}

export function Disclosure({ title, count = null, defaultOpen = false, danger = false, testId, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div data-testid={testId}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`w-full flex items-center gap-1.5 text-left text-xs font-bold ${danger ? 'text-red-400/90 hover:text-red-300' : 'text-slate-300 hover:text-white'} transition`}
      >
        {open ? <ChevronDown size={14} className="shrink-0" /> : <ChevronRight size={14} className="shrink-0" />}
        {title}{count != null ? ` (${count})` : ''}
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  );
}
