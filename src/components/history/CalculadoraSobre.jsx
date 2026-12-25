import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Pantalla } from './Pantalla';
import { Mode2Calc } from '../calculator/Mode2Calc';
import { redondo } from '../../utils/progresoData';

// La calculadora de Fuerza con un ejercicio ya puesto, encima de Progreso: «volver» deja todo donde estaba.
export function CalculadoraSobre({ history, barUnit, ejercicio, onClose }) {
  const [puesto, setPuesto] = useState(ejercicio);
  return createPortal(
    <Pantalla label="Calculadora" capa="z-[90]" testid="calculadora" onClose={onClose}>
      <div className="-mx-4">
        <Mode2Calc
          history={history} barUnit={barUnit} mostrar1RM={redondo}
          preselectedExercise={puesto?.name ?? null} preselectedEquipment={puesto?.equipment ?? null}
          onClearPreselection={() => setPuesto(null)}
        />
      </div>
    </Pantalla>,
    document.body,
  );
}
