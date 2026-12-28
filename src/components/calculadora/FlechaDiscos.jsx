import { RotateCcw } from 'lucide-react';

// Volver a usar todos los discos (TECLADO.md §2). Solo se monta si hay límites en la unidad en uso.
export const FlechaDiscos = ({ onClick }) => (
  <button type="button" data-testid="flecha-discos" aria-label="Usar todos los discos" onClick={onClick} className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-ic-text">
    <RotateCcw size={18} aria-hidden="true" />
  </button>
);
