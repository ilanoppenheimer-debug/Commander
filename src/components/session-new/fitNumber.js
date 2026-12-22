import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Número grande de la serie actual: tamaño según el largo y, si aun así no cabe en su zona, el que quepa. Nunca se sale.
export const baseSize = (text) => { const n = String(text).length; return n <= 2 ? 118 : n === 3 ? 108 : 82; };
export const fitSize = (base, textWidth, zoneWidth) => (textWidth > zoneWidth && zoneWidth > 0 ? Math.floor((base * zoneWidth) / textWidth) : base);

// ref → el <span> del número (inline-block, sin saltos); su zona es el elemento padre. Se mide en el DOM: vale también con la tipografía de respaldo.
export function useFitNumber(text) {
  const ref = useRef(null);
  const [tick, setTick] = useState(0); // se vuelve a medir al girar el teléfono y cuando llega la tipografía
  const fit = () => {
    const el = ref.current; if (!el?.parentElement) return;
    const base = baseSize(text);
    el.style.fontSize = `${base}px`;
    el.style.fontSize = `${fitSize(base, el.offsetWidth, el.parentElement.clientWidth)}px`;
  };
  useLayoutEffect(fit, [text, tick]);
  useEffect(() => {
    const again = () => setTick((t) => t + 1);
    window.addEventListener('resize', again);
    document.fonts?.ready?.then(again);
    return () => window.removeEventListener('resize', again);
  }, []);
  return ref;
}
