import { useRef } from 'react';
import { Delete } from 'lucide-react';

// Alto de tecla: 44 px en pantallas bajas (640) y hasta 54 en las altas.
const ALTO = 'h-[clamp(44px,calc(44px+(100dvh-640px)*0.05),54px)]';
const TECLA = `${ALTO} flex items-center justify-center rounded-[14px] bg-ic-surface font-cond font-extrabold text-[28px] text-ic-text active:scale-95 select-none`;

// Teclado de 3 columnas (7-8-9 arriba, como el de la sesión). Mantener «borrar» vacía el campo.
export function Teclado({ onTecla, onBorrar, onVaciar }) {
  const largo = useRef(null);
  const vacio = useRef(false);
  const baja = () => { vacio.current = false; largo.current = setTimeout(() => { vacio.current = true; onVaciar(); }, 600); };
  const suelta = () => { clearTimeout(largo.current); };
  return (
    <div className="grid grid-cols-3 gap-1.5" data-testid="teclado-calculadora">
      {['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0'].map((t) => (
        <button key={t} type="button" className={TECLA} onClick={() => onTecla(t)}>{t}</button>
      ))}
      <button
        type="button" aria-label="Borrar" className={`${TECLA} text-ic-muted`}
        onPointerDown={baja} onPointerUp={suelta} onPointerLeave={suelta} onContextMenu={(e) => e.preventDefault()}
        onClick={() => { if (!vacio.current) onBorrar(); vacio.current = false; }}
      >
        <Delete size={24} aria-hidden="true" />
      </button>
    </div>
  );
}

// Lo que queda escrito al tocar una tecla. `nuevo`: el primer dígito reemplaza lo que había. Hasta 4 enteros y 2 decimales.
export const escribir = (actual, tecla, nuevo) => {
  const base = nuevo ? '' : actual;
  if (tecla === ',') return base.includes('.') ? base : `${base || '0'}.`;
  const next = base === '0' ? tecla : base + tecla;
  return /^\d{0,4}(\.\d{0,2})?$/.test(next) ? next : base;
};
