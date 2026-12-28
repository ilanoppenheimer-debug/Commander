import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Pantalla } from './Pantalla';
import { Fuerza } from '../calculadora/Fuerza';
import { Cargar } from '../calculadora/Cargar';
import { useEquipo } from '../calculadora/useEquipo';
import { useRevisarLimites } from '../calculadora/useRevisarLimites';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { computeExercise1RM } from '../../utils/strengthMath';
import { isUnsetRpe } from '../../utils/rpe';
import { EQUIPMENT_LABEL_ES } from '../../utils/exerciseVariant';

const ARMABLE = ['barbell', 'smith']; // en landmine se carga un solo extremo; en el resto no hay barra que armar
const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);
const titulo = (t) => <h2 className="flex-1 min-w-0 pr-8 truncate text-center font-cond font-extrabold text-2xl leading-none uppercase">{t}</h2>;

function CargarEncima({ barUnit, onClose }) {
  const equipo = useEquipo();
  useRevisarLimites();
  return (
    <Pantalla label="Cargar" capa="z-[95]" testid="cargar-encima" onClose={onClose} accion={titulo('Cargar')}>
      <div className="h-full flex flex-col -mx-[18px] px-4 pb-3">
        {equipo && <Cargar {...equipo} barUnit={barUnit} capa={96} barraAparte />}
      </div>
    </Pantalla>
  );
}

// Fuerza de un ejercicio, encima de Progreso: parte de su mejor serie y no pisa lo escrito en la pestaña. «Volver» deja todo donde estaba.
export function CalculadoraSobre({ history, barUnit, ejercicio, onClose }) {
  const unit = barUnit === 'lb' ? 'lb' : 'kg';
  const [valores, setValores] = useState(() => {
    const top = computeExercise1RM(ejercicio.name, history, { weeksBack: 12, equipment: ejercicio.equipment }).topSets[0];
    return { kg: String(top?.weight ?? ''), reps: String(top?.reps ?? ''), rpe: !top || isUnsetRpe(top.rpe) ? '' : String(top.rpe) };
  });
  const [medios, setMedios] = useState(false);
  const [cargar, setCargar] = useState(false);
  const usar = useCalculatorStore((s) => s.usar);
  const nombreImplemento = EQUIPMENT_LABEL_ES[ejercicio.implemento];
  return createPortal(
    <>
      <Pantalla label="Calculadora" capa="z-[90]" testid="calculadora" onClose={onClose} accion={titulo(ejercicio.name)}>
        <div className="h-full flex flex-col -mx-[18px] px-4 pb-3 pt-1">
          <Fuerza
            valores={valores} onValores={setValores} medios={medios} onMedios={() => setMedios(!medios)} unit={unit} capa={91}
            implemento={nombreImplemento ? mayuscula(nombreImplemento) : null}
            redondear={(v) => Math.round(v * 2) / 2} // como el número grande de Progreso
            onCarga={ARMABLE.includes(ejercicio.implemento) ? (w) => { usar({ peso: String(w), unit }); setCargar(true); } : null}
          />
        </div>
      </Pantalla>
      {cargar && <CargarEncima barUnit={barUnit} onClose={() => setCargar(false)} />}
    </>,
    document.body,
  );
}
