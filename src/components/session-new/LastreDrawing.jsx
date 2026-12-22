import { plateColor, plateSize } from '../../utils/plateDrawing';

// Lastre (docs/design/zona1-sesion/dibujos-carga/svg/lastre-*.svg): COLGADO (cinturón, cadena por los dos lados y discos de canto) para lo que se hace colgado;
// APOYADO (discos acostados sobre una base, el más grande abajo) para el resto. `plates` viene ordenado de mayor a menor. Colores: los de la barra.
const FILL = { red: 'fill-int-red', blue: 'fill-int-blue', yellow: 'fill-int-yellow', green: 'fill-int-green', white: 'fill-ic-text', grey: 'fill-ic-faint' };
const svg = { width: 138, height: 146, viewBox: '0 0 138 146', 'aria-hidden': true };
const big = (p, unit) => plateSize(p, unit).h;

function Hung({ plates, unit }) {
  // Discos de 16 de ancho cada 19, centrados; con muchos se angostan para que el cinturón no pase de la cadena.
  const k = Math.min(1, 76 / (19 * plates.length - 3));
  const span = (19 * plates.length - 3) * k;
  const belt = span + 18; const left = 69 - belt / 2;
  const x0 = 30; const x1 = left + 2; // la cadena baja de (30, 17) a (borde del cinturón, 94)
  const dx = (x1 - x0) / 77; const angle = (Math.atan2(77, x1 - x0) * 180) / Math.PI; const link = (Math.hypot(x1 - x0, 77) / 7) * 1.24;
  const links = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: x0 + dx * (5.5 + 11 * i), y: 22.5 + 11 * i }));
  return (
    <svg {...svg} data-testid="lastre-colgado">
      <rect x="22" y="4" width="94" height="13" rx="6.5" className="fill-ic-faint" />
      {[1, -1].map((side) => links.map(({ x, y }) => (
        <rect key={`${side}-${y}`} x={-link / 2} y="-3" width={link} height="6" rx="3" fill="none" strokeWidth="2.4" className="stroke-ic-faint"
          transform={`translate(${(side === 1 ? x : 138 - x).toFixed(1)} ${y}) rotate(${(side === 1 ? angle : 180 - angle).toFixed(1)})`} />
      )))}
      <rect x={left} y="94" width={belt} height="8" rx="4" className="fill-ic-faint" />
      {plates.map((p, i) => {
        const h = big(p, unit) >= 100 ? 88 : big(p, unit) >= 72 ? 64 : big(p, unit) >= 48 ? 44 : 32;
        return <rect key={i} data-plate={p} x={69 - span / 2 + 19 * i * k} y={98 - h / 2} width={16 * k} height={h} rx="4" className={FILL[plateColor(p, unit)]} />;
      })}
    </svg>
  );
}

function Resting({ plates, unit }) {
  // Discos de 22 de alto cada 25 y la base de 9: el conjunto va centrado; con muchos se aplastan.
  const k = Math.min(1, 140 / (25 * plates.length + 9));
  const base = 73 + ((25 * plates.length + 9) * k) / 2 - 9 * k;
  return (
    <svg {...svg} data-testid="lastre-apoyado">
      <rect x="8" y={base} width="122" height={9 * k} rx={4.5 * k} className="fill-ic-faint" />
      {plates.map((p, i) => {
        const w = big(p, unit) >= 100 ? 96 : big(p, unit) >= 72 ? 70 : big(p, unit) >= 48 ? 52 : 40;
        return <rect key={i} data-plate={p} x={69 - w / 2} y={base - 25 * (i + 1) * k} width={w} height={22 * k} rx={4 * k} className={FILL[plateColor(p, unit)]} />;
      })}
    </svg>
  );
}

export function LastreDrawing({ plates, hung, unit = 'kg' }) {
  return hung ? <Hung plates={plates} unit={unit} /> : <Resting plates={plates} unit={unit} />;
}
