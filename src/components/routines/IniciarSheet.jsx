import { X } from 'lucide-react';
import { Sheet } from '../session-new/Sheet';
import { Acciones, Plantillas } from './RoutinesNew';

// Hoja INICIAR (zona 8): lo que sirve para empezar a entrenar, con las mismas piezas y el mismo comportamiento que la pestaña. Se cierra al iniciar (App).
export function IniciarSheet({ onClose, acciones, plantillas }) {
  return (
    <Sheet onClose={onClose} label="Iniciar">
      <div className="flex items-center justify-between">
        <h2 className="font-cond font-extrabold text-[30px] leading-none uppercase">Iniciar</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <Acciones {...acciones} enHoja />
      <Plantillas {...plantillas} />
    </Sheet>
  );
}
