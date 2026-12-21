import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRestTimer } from '../hooks/useRestTimer';

// UNA sola instancia del descanso para toda la app (useRestTimer): la burbuja de la vista actual, y con el «Diseño nuevo» la fila del ejercicio, la hoja y el
// ícono de la barra leen ESTA instancia. Dos instancias duplicarían el intervalo, la alarma, el Wake Lock y los listeners del evento.
// `view` = callbacks de la burbuja (abrir/cerrar su hoja); quien dibuja la burbuja los registra en cada render. `sheetOpen` = la hoja del descanso nuevo.
const Ctx = createContext(null);
export const useRestTimerContext = () => useContext(Ctx);

export function RestTimerProvider({ children }) {
  const view = useRef({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const t = useRestTimer({
    onEventStart: () => view.current.onEventStart?.(),
    onEventCancel: () => view.current.onEventCancel?.(),
    onPresetStart: () => view.current.onPresetStart?.(),
  });
  // Descanso en curso y contando (no pausado ni terminado): lo que muestran la fila y el ícono de la barra.
  const running = t.isActive && t.mode === 'timer' && !t.alertInfo;
  useEffect(() => { if (!running) setSheetOpen(false); }, [running]);
  const openSheet = useCallback(() => { if (running) setSheetOpen(true); }, [running]);
  const closeSheet = useCallback(() => setSheetOpen(false), []); // estable: la hoja registra su cierre con él y el hook redibuja cada 250 ms
  const value = { ...t, running, view, sheetOpen, openSheet, closeSheet };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
