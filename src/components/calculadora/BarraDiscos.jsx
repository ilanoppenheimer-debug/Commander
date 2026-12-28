import { useLayoutEffect, useRef, useState } from 'react';
import { plateColor, plateSize } from '../../utils/plateDrawing';
import { coma } from '../../utils/portada';

export const BG = { red: 'bg-int-red text-white', blue: 'bg-int-blue text-white', yellow: 'bg-int-yellow text-ic-bg', green: 'bg-int-green text-white', white: 'bg-ic-text text-ic-bg', grey: 'bg-ic-faint text-white' };
const COMODO = 47; // px por disco para que se pueda tocar (44) con su separación

// Los iguales y seguidos se juntan («×N») solo cuando no caben de a uno.
export const agrupar = (discos, ancho) => {
  const uno = discos.map((d, i) => ({ ...d, n: 1, i }));
  if (uno.length * COMODO <= ancho) return uno;
  return uno.reduce((out, d) => {
    const g = out.find((x) => x.weight === d.weight && x.unit === d.unit);
    if (g) { g.n += 1; g.i = d.i; } else out.push({ ...d });
    return out;
  }, []);
};

// Un lado de la barra, con el número en cada disco. Tocar uno llama a `onTocar(disco)`.
export function BarraDiscos({ discos, unit, onTocar, rotulo, marcado }) {
  const caja = useRef(null);
  const [ancho, setAncho] = useState(312);
  useLayoutEffect(() => {
    const medir = () => { if (caja.current?.clientWidth) setAncho(caja.current.clientWidth - 48); };
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, []);
  const grupos = agrupar(discos, ancho);
  const Disco = onTocar ? 'button' : 'span';
  const porDisco = Math.min(46, grupos.length ? ancho / grupos.length - 3 : 46);
  return (
    <div ref={caja} data-testid="barra-discos" className="relative h-full -mx-4 flex items-center overflow-hidden">
      <span aria-hidden="true" className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 bg-ic-line" />
      <span aria-hidden="true" className="relative ml-10 mr-1 w-2 h-[34%] rounded-sm bg-ic-faint" />
      {grupos.map((d) => (
        <Disco // toda la altura del dibujo, para que los chicos también se puedan tocar
          key={d.i} data-plate={d.weight} data-unit={d.unit}
          {...(onTocar ? { type: 'button', onClick: () => onTocar(d), 'aria-label': `${rotulo} disco de ${coma(d.weight)} ${d.unit}${d.n > 1 ? `, ${d.n} iguales` : ''}` } : {})}
          className="relative h-full py-1.5 shrink-0 mr-[3px] flex items-center"
          aria-pressed={marcado === undefined || marcado === null ? undefined : marcado === d.i}
          style={{ width: porDisco }}
        >
          <span className={`w-full flex flex-col items-center justify-center rounded-md font-cond font-extrabold leading-none ${BG[plateColor(d.weight, d.unit)]} ${marcado === d.i ? 'ring-[3px] ring-ic-text ring-offset-2 ring-offset-ic-bg' : ''}`} style={{ height: `${plateSize(d.weight, d.unit).h}%` }}>
            <span className={porDisco < 24 ? '[writing-mode:vertical-rl] text-xs' : porDisco < 36 ? 'text-xs' : 'text-[22px]'}>{coma(d.weight)}</span>
            {d.unit !== unit && <span className="text-[10px]">{d.unit}</span>}
            {d.n > 1 && <span className="text-[11px]">×{d.n}</span>}
          </span>
        </Disco>
      ))}
    </div>
  );
}
