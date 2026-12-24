import { useState } from 'react';
import { fechaCorta, mesDe, redondo } from '../../utils/progresoData';

// La curva de 1RM estimado (zona 7): el eje horizontal va por fecha real. Tocarla muestra el punto más cercano; no abre nada.
const ANCHO = 324;
const ALTO = 140;
const M = { x: 9, arriba: 12, abajo: 8 };

export function CurvaProgreso({ puntos }) {
  const [tocado, setTocado] = useState(null);
  const tiempos = puntos.map((p) => p.date.getTime());
  const valores = puntos.map((p) => p.est1RM);
  const t0 = tiempos[0]; const t1 = tiempos.at(-1);
  const min = Math.min(...valores); const max = Math.max(...valores);
  const x = (t) => (t1 === t0 ? ANCHO / 2 : M.x + ((t - t0) / (t1 - t0)) * (ANCHO - 2 * M.x));
  const y = (v) => (max === min ? ALTO / 2 : ALTO - M.abajo - 12 - ((v - min) / (max - min)) * (ALTO - M.arriba - M.abajo - 12));
  const linea = puntos.map((p, i) => `${x(tiempos[i])},${y(p.est1RM)}`).join(' ');
  const marcado = tocado != null && tocado < puntos.length ? tocado : null;

  const tocar = (e) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - caja.left) / (caja.width || ANCHO)) * ANCHO;
    let cerca = 0;
    tiempos.forEach((t, i) => { if (Math.abs(x(t) - px) < Math.abs(x(tiempos[cerca]) - px)) cerca = i; });
    setTocado(cerca);
  };

  // Meses del primero, del medio y del último punto (con el año si la curva cruza más de uno).
  const conAño = new Date(t0).getFullYear() !== new Date(t1).getFullYear();
  const meses = [...new Set([t0, (t0 + t1) / 2, t1].map((t) => mesDe(t, conAño)))];

  return (
    <div>
      <p data-testid="punto-tocado" className="h-5 text-center text-[13px] text-ic-muted">
        {marcado != null && <>{fechaCorta(tiempos[marcado])} · <strong className="text-ic-text">{redondo(puntos[marcado].est1RM)}</strong></>}
      </p>
      <svg data-testid="curva" viewBox={`0 0 ${ANCHO} ${ALTO}`} onClick={tocar} role="img" aria-label="Curva de 1RM estimado" className="block w-full h-auto overflow-visible">
        <line x1="0" y1={ALTO - M.abajo} x2={ANCHO} y2={ALTO - M.abajo} stroke="currentColor" className="text-ic-line" />
        {puntos.length > 1 && (
          <>
            <polygon points={`${x(t0)},${ALTO - M.abajo} ${linea} ${x(t1)},${ALTO - M.abajo}`} className="fill-volt opacity-10" />
            <polyline points={linea} fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="stroke-volt" />
          </>
        )}
        <circle cx={x(t1)} cy={y(valores.at(-1))} r="5" strokeWidth="3" className="fill-ic-bg stroke-volt" />
        {marcado != null && <circle data-testid="marca" cx={x(tiempos[marcado])} cy={y(puntos[marcado].est1RM)} r="5" className="fill-volt" />}
      </svg>
      <div className="flex justify-between text-[11px] text-ic-muted">
        {meses.length === 1 ? <span className="mx-auto">{meses[0]}</span> : meses.map((m) => <span key={m}>{m}</span>)}
      </div>
    </div>
  );
}
