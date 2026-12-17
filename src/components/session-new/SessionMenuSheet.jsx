import { ArrowUpDown, Settings } from 'lucide-react';
import { Sheet, SheetRow } from './Sheet';

// ⋯ de la cabecera: Ordenar ejercicios y Ajustes (Ajustes solo si la vista recibe cómo abrirlos).
export function SessionMenuSheet({ onClose, onOrder, onSettings }) {
  const run = (fn) => () => { onClose(); fn(); };
  return (
    <Sheet title="Sesión" onClose={onClose} label="Opciones de la sesión">
      <SheetRow icon={<ArrowUpDown size={22} />} onClick={run(onOrder)}>Ordenar ejercicios</SheetRow>
      {onSettings && <SheetRow icon={<Settings size={22} />} onClick={run(onSettings)}>Ajustes</SheetRow>}
    </Sheet>
  );
}
