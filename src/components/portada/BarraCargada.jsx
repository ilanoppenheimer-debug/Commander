import { discosHasta, coma } from '../../utils/portada';
import { discosUsables } from '../../utils/discos';
import { plateColor, plateSize } from '../../utils/plateDrawing';

const COLOR = { red: 'bg-int-red', blue: 'bg-int-blue', yellow: 'bg-int-yellow', green: 'bg-int-green', white: 'bg-ic-text', grey: 'bg-ic-faint' };

// Una barra cargada con el peso al centro y sus discos a cada lado. Decorativa: el texto que la lee va en quien la usa.
// Con muchos discos se angostan para caber (flex), no se achican de alto: el más grande mide 64 px; en la portada, hasta 68 si
// sobra alto (--mas-disco, ver index.css).
export function BarraCargada({ peso, barra, stock, fondo = 'bg-ic-bg' }) {
  const discos = discosHasta(peso, barra, discosUsables(stock)); // hay o no hay; sin límites: es un registro
  const disco = (p, i) => { const { w, h } = plateSize(p); return <span key={i} data-plate={p} className={`${COLOR[plateColor(p)]} min-w-[2px] rounded-[3px]`} style={{ width: w * 1.36, height: `calc((64px + var(--mas-disco, 0px)) * ${h / 100})` }} />; };
  const collar = <span className="h-[14px] w-1.5 shrink-0 rounded-sm bg-ic-muted" />;
  return (
    <span aria-hidden="true" className="relative flex items-center" style={{ height: 'calc(64px + var(--mas-disco, 0px))' }}>
      <span className="absolute inset-x-0 h-1.5 rounded-[3px] bg-[#4A5059]" />
      <span className="relative flex flex-1 min-w-0 items-center justify-end gap-0.5">{[...discos].reverse().map(disco)}{collar}</span>
      <span data-testid="peso-barra" className={`relative w-[132px] shrink-0 whitespace-nowrap text-center font-cond font-extrabold text-[length:calc(48px+var(--mas-disco,0px)/2)] leading-[52px] tabular-nums ${peso > 0 ? '' : 'text-ic-faint'} ${fondo}`}>
        {peso > 0 ? coma(peso) : '—'}
      </span>
      <span className="relative flex flex-1 min-w-0 items-center gap-0.5">{collar}{discos.map(disco)}</span>
    </span>
  );
}
