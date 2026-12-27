import { useEffect, useState } from 'react';

// La parte visible de la pantalla, como estilo de algo `fixed`. Con el teclado del teléfono abierto, `fixed` sigue midiendo la pantalla
// entera y lo de abajo quedaría detrás.
export function useVisibleArea() {
  const read = () => { const v = window.visualViewport; return v ? { top: v.offsetTop, height: v.height, bottom: 'auto' } : undefined; };
  const [area, setArea] = useState(read);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return undefined;
    const update = () => setArea(read());
    v.addEventListener('resize', update); v.addEventListener('scroll', update);
    return () => { v.removeEventListener('resize', update); v.removeEventListener('scroll', update); };
  }, []);
  return area;
}
