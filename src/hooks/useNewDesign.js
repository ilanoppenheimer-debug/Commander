import { useEffect } from 'react';
import { useDesignStore } from '../stores/designStore';

// ¿Está encendido el «Diseño nuevo»? Se puede llamar desde cualquier componente.
export const useNewDesign = () => useDesignStore(s => s.newDesign);

// Pone data-design="new" en <html> con el interruptor encendido (para CSS de zona) y lo quita al apagar: apagado, <html> queda idéntico a antes.
export function useDesignCssVar(newDesign) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (newDesign) document.documentElement.dataset.design = 'new';
    else delete document.documentElement.dataset.design;
  }, [newDesign]);
}
