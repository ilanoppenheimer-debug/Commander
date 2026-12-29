import { useEffect, useState } from 'react';

// Cuánto tapa el teclado del teléfono por abajo (el navegador no achica la página, solo lo visible).
export function useTeclado() {
  const [tapado, setTapado] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const medir = () => setTapado(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    medir();
    vv.addEventListener('resize', medir); vv.addEventListener('scroll', medir);
    return () => { vv.removeEventListener('resize', medir); vv.removeEventListener('scroll', medir); };
  }, []);
  return tapado;
}
