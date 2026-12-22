import { LandmineDrawing } from './LandmineDrawing';
import { fmtEs } from './format';
import { platesPerSide, plateColor, plateSize } from '../../utils/plateDrawing';
import { platesForLoad } from '../../utils/lastre';

const BG = { red: 'bg-int-red', blue: 'bg-int-blue', yellow: 'bg-int-yellow', green: 'bg-int-green', white: 'bg-ic-text', grey: 'bg-ic-faint' };
const num = (n) => String(n).replace('.', ',');
export const DISC_EQUIPMENT = ['barbell', 'landmine']; // los únicos implementos con panel de discos

// Cómo armar el KG que está escrito (solo lectura). Lo único que se toca son los chips, para apagar un disco que no está libre.
// Barra: discos por lado, restando la barra. Landmine: completos en un extremo, sin restarla (como en la tarjeta). Sin cálculo propio.
export function DiscPanel({ equipment, weight, unit = 'kg', inventory, barWeight, off, onToggle }) {
  const stock = inventory?.[unit] ?? {};
  const plates = Object.keys(stock).filter((p) => Number(stock[p]) > 0).map(Number).sort((a, b) => b - a);
  const usable = Object.fromEntries(plates.filter((p) => !off.includes(p)).map((p) => [p, stock[p]]));
  const landmine = equipment === 'landmine';
  const written = parseFloat(weight) > 0;
  const load = !written ? null : landmine ? platesForLoad({ load: weight, inventory: usable }) : platesPerSide({ weight, barWeight, inventory: usable });

  return (
    <div data-testid="disc-panel" className="mt-2 rounded-2xl bg-ic-bg px-3 py-2">
      <div className="h-16 flex items-center justify-between gap-3">
        {!load ? (
          <span className="w-full text-center text-sm text-ic-muted">{written ? 'No se arma con estos discos' : ''}</span>
        ) : (
          <>
            {landmine ? (
              <span aria-hidden="true" className="shrink-0"><LandmineDrawing plates={load} unit={unit} size={64} /></span>
            ) : (
              <span aria-hidden="true" data-testid="panel-barbell" className="flex items-center h-16 shrink-0 overflow-hidden">
                <span className="w-7 h-1.5 bg-ic-faint" />
                <span className="w-1.5 h-5 rounded-sm bg-ic-faint" />
                {load.map((p, i) => { const { w, h } = plateSize(p, unit); return (
                  <span key={i} data-plate={p} className={`${BG[plateColor(p, unit)]} rounded-[3px] ml-0.5`} style={{ width: Math.min(w, 60 / load.length + 3), height: h * 0.64 }} />
                ); })}
                <span className="w-2.5 h-1.5 bg-ic-faint ml-0.5" />
              </span>
            )}
            <span className="min-w-0 text-right">
              <span data-testid="disc-list" className={`block font-cond font-extrabold leading-tight ${load.length > 4 ? 'text-lg' : 'text-[26px]'}`}>{load.length ? load.map(num).join('\u00a0· ') : 'Solo la barra'}</span>
              <span className="block text-xs text-ic-muted">{landmine ? 'en un extremo' : `por lado · barra ${fmtEs(barWeight)}`}</span>
            </span>
          </>
        )}
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {plates.map((p) => {
          const isOff = off.includes(p);
          return (
            <button key={p} type="button" onClick={() => onToggle(p)} aria-pressed={!isOff} aria-label={`Disco de ${num(p)}`} className="h-11 flex-1 min-w-[36px] flex items-center justify-center">
              <span className={`h-[30px] w-full flex items-center justify-center gap-1 rounded-[9px] border-[1.5px] ${isOff ? 'border-dashed border-ic-line text-ic-faint' : 'border-transparent bg-ic-surface text-ic-text'}`}>
                <span aria-hidden="true" className={`w-1 h-4 rounded-sm ${BG[plateColor(p, unit)]} ${isOff ? 'opacity-25' : ''}`} />
                <span className={`font-cond font-extrabold text-base ${isOff ? 'line-through' : ''}`}>{num(p)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
