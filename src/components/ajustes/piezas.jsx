import { ChevronRight } from 'lucide-react';

// Piezas de las pantallas de Ajustes (diseño nuevo).
export const Titulo = ({ children }) => <h2 className="pt-5 pb-1 text-xs font-bold uppercase tracking-[0.14em] text-ic-muted">{children}</h2>;

export const Fila = ({ children, valor, onClick, flecha = true, peligro = false }) => (
  <button type="button" onClick={onClick} className={`w-full min-h-[52px] flex items-center gap-3 border-b border-ic-line text-left text-[17px] font-semibold ${peligro ? 'text-[#F87171]' : 'text-ic-text'}`}>
    <span className="min-w-0 flex-1">{children}</span>
    {valor != null && <span className="shrink-0 text-sm font-normal text-ic-muted">{valor}</span>}
    {flecha && <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ic-faint" />}
  </button>
);

export const Segmentos = ({ label, opciones, valor, onCambiar, fondo = 'bg-ic-surface' }) => (
  <div role="radiogroup" aria-label={label} className={`flex rounded-full ${fondo} p-1`}>
    {opciones.map((o) => (
      <button key={o.id} type="button" role="radio" aria-checked={valor === o.id} onClick={() => onCambiar(o.id)}
        className={`min-h-[44px] flex-1 rounded-full px-1 text-[13px] font-semibold ${valor === o.id ? 'bg-ic-text text-ic-bg' : 'text-ic-muted'}`}>{o.label}</button>
    ))}
  </div>
);

export const Principal = ({ children, ...props }) => (
  <button type="button" {...props} className="w-full min-h-[56px] rounded-[28px] bg-volt px-3 text-on-volt font-cond font-extrabold text-[22px] uppercase tracking-[0.06em] disabled:opacity-50">{children}</button>
);
export const Secundario = ({ children, ...props }) => (
  <button type="button" {...props} className="w-full min-h-[48px] text-[15px] font-semibold text-ic-text disabled:opacity-40">{children}</button>
);
