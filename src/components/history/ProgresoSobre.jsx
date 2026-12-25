import { useState } from 'react';
import { Pantalla } from './Pantalla';
import ProgresoNew, { PROGRESO_INICIAL } from './ProgresoNew';

// Progreso de un ejercicio encima del detalle de una sesión: la misma vista, sin las fichas. Su período y su lista son
// aparte, para no mover lo que está puesto en la pestaña.
export function ProgresoSobre({ history, barUnit, ejercicio, onClose, onOpenSession, onAviso }) {
  const [vista, setVista] = useState(PROGRESO_INICIAL);
  return (
    <ProgresoNew
      history={history} barUnit={barUnit} fijo={ejercicio} vista={vista} setVista={setVista}
      onOpenSession={onOpenSession} onAviso={onAviso}
      marco={(accion, contenido) => <Pantalla label="Progreso" testid="progreso-sobre" accion={accion} onClose={onClose}>{contenido}</Pantalla>}
    />
  );
}
