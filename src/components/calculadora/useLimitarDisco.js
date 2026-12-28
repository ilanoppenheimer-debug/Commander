import { useEffect, useState } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { useAtras } from '../../utils/atras';

// El disco tocado y su límite, igual en Cargar y en el teclado de la sesión. La fila se cierra al elegir, al tocar fuera y con «atrás».
export function useLimitarDisco({ unit, capa, activo = true }) {
  const limites = useCalculatorStore((s) => s.limites[unit]) ?? {};
  const usar = useCalculatorStore((s) => s.usar);
  const [marcado, setMarcado] = useState(null); // { p, i }
  const cerrar = () => setMarcado(null);
  useAtras(cerrar, { capa, activo: activo && marcado != null });
  useEffect(() => {
    if (!marcado) return undefined;
    const fuera = (e) => { if (!e.target.closest?.('[data-fila-limite],[data-plate]')) setMarcado(null); };
    document.addEventListener('click', fuera);
    return () => document.removeEventListener('click', fuera);
  }, [marcado]);
  const limitar = (p, max) => {
    usar((st) => {
      const de = { ...st.limites[unit] };
      if (max == null) delete de[p]; else de[p] = max;
      return { limites: { ...st.limites, [unit]: de } };
    });
    cerrar();
  };
  return {
    limites, hay: Object.keys(limites).length > 0, marcado: activo ? marcado : null, cerrar, limitar,
    tocar: (d) => setMarcado(marcado?.i === d.i ? null : { p: d.weight, i: d.i }),
    quitar: () => { usar((st) => ({ limites: { ...st.limites, [unit]: {} } })); cerrar(); },
  };
}
