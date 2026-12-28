import { useEffect } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';

// Los límites de discos se revisan al abrir la pantalla y al volver a la app, no en cada toque.
export function useRevisarLimites() {
  const revisar = useCalculatorStore((s) => s.revisar);
  useEffect(() => {
    revisar();
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [revisar]);
}
