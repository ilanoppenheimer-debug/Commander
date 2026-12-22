import { plateColor, plateSize } from '../../utils/plateDrawing';

// Landmine (docs/design/zona1-sesion/dibujos-carga/svg/landmine-*.svg): barra corta inclinada desde el pivote, con los discos en la punta, el más grande más cerca del
// pivote. `plates` = todos los discos (el peso anotado son solo los discos), de mayor a menor; vacío = barra sin discos.
const FILL = { red: 'fill-int-red', blue: 'fill-int-blue', yellow: 'fill-int-yellow', green: 'fill-int-green', white: 'fill-ic-text', grey: 'fill-ic-faint' };
const COS = Math.cos((38 * Math.PI) / 180); const SIN = Math.sin((38 * Math.PI) / 180);
const START = 44; const GAP = 3; const EMPTY_BAR = 67;
const dims = (p, unit) => { const h = plateSize(p, unit).h; return h >= 100 ? { w: 13, h: 84 } : h >= 72 ? { w: 10, h: 60 } : h >= 48 ? { w: 8, h: 42 } : { w: 6, h: 32 }; };

// Si los discos no caben en la caja de 138, se comprime solo su ancho (y la separación): la altura dice qué disco es.
function layout(plates, unit) {
  let run = 0;
  const items = plates.map((p) => { const d = dims(p, unit); const at = run; run += d.w + GAP; return { p, ...d, at, end: at + d.w }; });
  let k = 1;
  for (const { h, end } of items) {
    k = Math.min(k, (138 - 32 - (h / 2) * SIN - START * COS) / (end * COS), (110 - (h / 2) * COS - START * SIN) / (end * SIN));
  }
  if (items.length) k = Math.min(k, (138 - 32 - (START + 10) * COS) / (items[items.length - 1].end * COS));
  return { items: items.map((i) => ({ ...i, x: START + i.at * k, width: i.w * k })), bar: items.length ? START + items[items.length - 1].end * k + 10 : EMPTY_BAR };
}

export function LandmineDrawing({ plates = [], unit = 'kg', size }) {
  const { items, bar } = layout(plates, unit);
  return (
    <svg width={size} height={size} viewBox="0 0 138 138" aria-hidden="true" data-testid="load-landmine">
      <g className="fill-ic-faint"><rect x="12" y="124" width="40" height="7" rx="2" /><path d="M22 124 L26 110 H38 L42 124Z" /></g>
      <g transform="translate(32 110) rotate(-38)">
        <rect x="0" y="-3.5" width={bar} height="7" rx="2" className="fill-ic-muted" />
        <rect x="36" y="-9" width="6" height="18" rx="2" className="fill-ic-muted" />
        {items.map(({ p, x, width, h }, i) => <rect key={i} data-plate={p} x={x} y={-h / 2} width={width} height={h} rx="2.5" className={FILL[plateColor(p, unit)]} />)}
      </g>
      <circle cx="32" cy="110" r="7" className="fill-ic-muted" />
    </svg>
  );
}
