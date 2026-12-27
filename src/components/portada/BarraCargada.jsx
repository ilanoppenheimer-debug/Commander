import { discosHasta, coma } from '../../utils/portada';
import { plateColor, plateSize } from '../../utils/plateDrawing';

const COLOR = { red: 'bg-int-red', blue: 'bg-int-blue', yellow: 'bg-int-yellow', green: 'bg-int-green', white: 'bg-ic-text', grey: 'bg-ic-faint' };

// Una barra cargada con el peso al centro y sus discos a cada lado. Decorativa: el texto que la lee va en quien la usa.
// Con muchos discos se angostan para caber (flex), no se achican de alto: el más grande mide 64 px. `estimado`: el número va
// en gris con «≈» y los discos solo con borde, para que no pase por algo levantado.
export function BarraCargada({ peso, barra, stock, fondo = 'bg-ic-bg', estimado = false }) {
  const discos = discosHasta(peso, barra, stock);
  const disco = (p, i) => { const { w, h } = plateSize(p); return <span key={i} data-plate={p} className={`${estimado ? 'border border-ic-faint' : COLOR[plateColor(p)]} min-w-[2px] rounded-[3px]`} style={{ width: w * 1.36, height: h * 0.64 }} />; };
  const collar = <span className="h-[14px] w-1.5 shrink-0 rounded-sm bg-ic-muted" />;
  return (
    <span aria-hidden="true" className="relative flex h-16 items-center">
      <span className="absolute inset-x-0 h-1.5 rounded-[3px] bg-[#4A5059]" />
      <span className="relative flex flex-1 min-w-0 items-center justify-end gap-0.5">{[...discos].reverse().map(disco)}{collar}</span>
      <span data-testid="peso-barra" className={`relative w-[132px] shrink-0 whitespace-nowrap text-center font-cond font-extrabold text-[48px] leading-[52px] tabular-nums ${peso > 0 ? (estimado ? 'text-ic-muted' : '') : 'text-ic-faint'} ${fondo}`}>
        {peso > 0 && estimado && <span className="text-[26px]">≈</span>}{peso > 0 ? coma(peso) : '—'}
      </span>
      <span className="relative flex flex-1 min-w-0 items-center gap-0.5">{collar}{discos.map(disco)}</span>
    </span>
  );
}
