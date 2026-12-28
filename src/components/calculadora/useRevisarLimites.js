import { useEffect } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';

// Los límites de discos se revisan al abrir la pantalla y al volver a la app, no en cada toque.
export function useRevisarLimites(cuenta = true) {
  const revisar = useCalculatorStore((s) => s.revisar);
  useEffect(() => {
    revisar(cuenta);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(cuenta); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [revisar, cuenta]);
}
