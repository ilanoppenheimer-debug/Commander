import { Sheet } from '../session-new/Sheet';
import { PLATE_CONFIG, DEFAULT_INVENTORY_STATE } from '../../constants/gymConstants';
import { plateColor } from '../../utils/plateDrawing';
import { coma } from '../../utils/portada';
import { Anillos } from './Anillos';

// «Discos que hay» (DISCOS.md §1): es lo ÚNICO de la calculadora que se guarda, y solo al tocar un disco aquí.
// Apagar escribe 0; encender, la cantidad de fábrica. Los demás discos y la otra unidad no se tocan.
export function HojaDiscos({ unit, inventory, setInventory, limites, onUnidad, onApagar, onQuitarLimites, onClose }) {
  const stock = inventory?.[unit] ?? {};
  const alternar = (p) => {
    const hay = stock[p] > 0;
    setInventory((prev) => ({ ...prev, [unit]: { ...prev[unit], [p]: hay ? 0 : DEFAULT_INVENTORY_STATE[unit][p] } }));
    if (hay) onApagar(p);
  };
  return (
    <Sheet label="Discos que hay" onClose={onClose}>
      <div className="flex items-center justify-between gap-2 mb-5">
        <h3 className="font-cond font-extrabold text-[26px] leading-none uppercase">Discos que hay</h3>
        <div role="group" aria-label="Unidad" className="flex shrink-0 rounded-full bg-ic-bg">
          {['kg', 'lb'].map((u) => (
            <button key={u} type="button" aria-pressed={unit === u} onClick={() => onUnidad(u)} className={`h-11 w-[52px] rounded-full text-[15px] font-bold ${unit === u ? 'bg-ic-text text-ic-bg' : 'text-ic-muted'}`}>{u}</button>
          ))}
        </div>
      </div>
      <Anillos
        discos={Object.keys(PLATE_CONFIG[unit]).map(Number)} unit={unit} color={(p) => plateColor(p, unit)}
        botones={(p) => {
          const hay = stock[p] > 0;
          const max = limites[p];
          return { apagado: !hay, extra: hay && max != null ? `×${max}` : null, 'aria-pressed': hay, 'aria-label': `Disco de ${coma(p)} ${unit}${hay && max != null ? `, máximo ${max} por lado` : ''}`, onClick: () => alternar(p) };
        }}
      />
      {Object.keys(limites).length > 0 && (
        <button type="button" onClick={onQuitarLimites} className="w-full h-11 mt-3 text-[15px] font-semibold text-ic-text">Quitar límites</button>
      )}
      <button type="button" onClick={onClose} className="w-full h-14 mt-4 rounded-full bg-volt text-on-volt font-cond font-extrabold text-xl tracking-wider">LISTO</button>
    </Sheet>
  );
}
