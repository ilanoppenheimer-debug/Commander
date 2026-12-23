import { Check } from 'lucide-react';

// ✓ en volt de «terminado»: el mismo en la tarjeta cerrada y en la fila plegada. Los ✓ de cada serie siguen en gris.
export const DoneCheck = ({ size = 18 }) => <Check data-done-check size={size} strokeWidth={3} aria-hidden="true" className="shrink-0 text-volt" />;

// Ejercicio o superset cerrado y sin series pendientes: un estado, no un botón (tocarlo borraría la hora). Se reabre con «+ Serie» o desmarcando una serie.
export const FinishedState = () => (
  <div role="status" className="h-11 flex items-center justify-center gap-1.5 text-ic-text text-sm font-semibold"><DoneCheck />Finalizado</div>
);
