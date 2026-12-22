import { KettlebellIcon } from './KettlebellIcon';
import { platesPerSide, plateColor, plateSize } from '../../utils/plateDrawing';

const PLATE_BG = { red: 'bg-int-red', blue: 'bg-int-blue', yellow: 'bg-int-yellow', green: 'bg-int-green', white: 'bg-ic-text', grey: 'bg-ic-faint' };

// Dibujo de la carga según el implemento, en la serie actual:
//  · barra → discos por lado con los colores reales, calculados con plateMath y el inventario de Equipo (si no se puede calcular, sin dibujo);
//  · mancuernas → mancuerna;  · kettlebell → pesa rusa (el mismo dibujo del botón central de la barra);  · máquina / polea → pila de placas;  · el resto (peso corporal…) → sin dibujo.
// `weight` = el peso que se ve (real o sugerido). Decorativo: aria-hidden.
export function LoadDrawing({ equipment, weight, barUnit = 'kg', inventory, barWeight, small = false }) {
  if (equipment === 'barbell') {
    const side = platesPerSide({ weight, barWeight, inventory: inventory?.[barUnit] });
    if (!side) return null;
    const scale = small ? 0.3 : 1;
    return (
      <span aria-hidden="true" data-testid="load-barbell" className="flex items-center shrink-0" style={{ height: 100 * scale }}>
        <span className="bg-ic-faint" style={{ width: 18 * scale, height: 8 * scale }} />
        {side.map((p, i) => { const { w, h } = plateSize(p, barUnit); return (
          <span key={i} data-plate={p} className={`${PLATE_BG[plateColor(p, barUnit)]} rounded-[3px]`} style={{ width: w * scale, height: h * scale, marginLeft: 3 * scale }} />
        ); })}
        <span className="bg-ic-faint rounded-sm" style={{ width: 8 * scale, height: 20 * scale, marginLeft: 3 * scale }} />
      </span>
    );
  }
  if (equipment === 'dumbbell') {
    const k = small ? 0.5 : 1;
    return (
      <span aria-hidden="true" data-testid="load-dumbbell" className="flex items-center shrink-0 text-ic-text" style={{ width: 56 * k, height: 40 * k }}>
        <svg width={56 * k} height={40 * k} viewBox="0 0 56 40" fill="currentColor"><rect x="2" y="10" width="8" height="20" rx="2" /><rect x="10" y="4" width="8" height="32" rx="2" /><rect x="18" y="17" width="20" height="6" /><rect x="38" y="4" width="8" height="32" rx="2" /><rect x="46" y="10" width="8" height="20" rx="2" /></svg>
      </span>
    );
  }
  if (equipment === 'kettlebell') {
    const size = small ? 28 : 52;
    return (
      <span aria-hidden="true" data-testid="load-kettlebell" className="flex items-center justify-center shrink-0 text-ic-text" style={{ width: 56 * (small ? 0.5 : 1), height: 40 * (small ? 0.5 : 1) }}>
        <KettlebellIcon size={size} />
      </span>
    );
  }
  if (equipment === 'machine' || equipment === 'cable') {
    const bar = small ? 4 : 7; const w = small ? 24 : 40;
    return (
      <span aria-hidden="true" data-testid="load-stack" className="flex flex-col shrink-0" style={{ width: w, gap: 2 }}>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < 2 ? 'bg-ic-line' : 'bg-ic-text'} style={{ height: bar }} />)}
      </span>
    );
  }
  return null;
}
