import { X } from 'lucide-react';
import { Sheet } from './Sheet';
import { KeypadGrid } from '../keypad/KeypadGrid';
import { useSecondsPad } from '../keypad/useSecondsPad';
import { Segmentos } from '../ajustes/piezas';

const UNIDADES = [{ id: 's', label: 'Segundos' }, { id: 'min', label: 'Minutos' }];

// Teclado de segundos de «Diseño nuevo»: misma lógica que SecondsNumPad y teclas en el orden del teclado de peso.
export function SecondsSheet({ open = true, onClose, initialValue, setIndex, onSave, heading, nombre }) {
  const pad = useSecondsPad({ open, onClose, initialValue, onSave });
  if (!open) return null;
  return (
    <Sheet label="Tiempo" onClose={onClose} capa="z-[48]">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-ic-muted">{heading ?? `SERIE ${setIndex}`}</p>
          <p className="truncate font-cond font-extrabold text-[28px] leading-tight uppercase">{nombre}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <p className="py-1 text-center" data-testid="segundos">
        <span className="font-cond font-extrabold text-[72px] leading-none tabular-nums">{pad.draft || '—'}</span>
        <span className="ml-2 text-base font-semibold text-ic-muted">{pad.unit === 'min' ? 'minutos' : 'segundos'}</span>
      </p>
      <Segmentos label="Unidad" fondo="bg-ic-bg" opciones={UNIDADES} valor={pad.unit} onCambiar={pad.handleSwitchUnit} />
      <KeypadGrid theme="ic" integerOnly onDigit={pad.handleDigit} onDot={() => {}} onBackspace={pad.handleBackspace} onClearField={pad.handleClearField} onSave={pad.handleSave} />
    </Sheet>
  );
}
