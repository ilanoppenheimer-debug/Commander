import { KettlebellIcon } from './KettlebellIcon';
import { LastreDrawing } from './LastreDrawing';
import { Silhouette } from './Silhouette';
import { SmithDrawing } from './SmithDrawing';
import { LandmineDrawing } from './LandmineDrawing';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { discosUsables } from '../../utils/discos';
import { canonicalExerciseName, isHungLoad, SILHOUETTE_BY_NAME } from '../../constants/exerciseFamilies';
import { platesForLoad } from '../../utils/lastre';
import { platesPerSide, plateColor, plateSize } from '../../utils/plateDrawing';

const ZONE_W = 138; // ancho de la zona del dibujo en la serie actual
const PLATE_BG = { red: 'bg-int-red', blue: 'bg-int-blue', yellow: 'bg-int-yellow', green: 'bg-int-green', white: 'bg-ic-text', grey: 'bg-ic-faint' };

// Dibujo de la carga según el implemento, en la serie actual:
//  · barra → discos por lado con los colores reales, calculados con plateMath y los discos que hay (utils/discos.js, con los límites de ese rato; si no se puede calcular, sin dibujo);
//  · mancuernas → mancuerna;  · kettlebell → pesa rusa (el mismo dibujo del botón central de la barra);
//  · Smith → dibujo fijo;  · landmine → barra corta con los discos en la punta (lastre: completos, por unidad; sin restar la barra; en la fila plegada, un disco genérico);
//  · máquina / polea → pila de placas;  · peso corporal: sin lastre → silueta del movimiento; con lastre → sus discos (si el inventario no alcanza, silueta); en la
//    fila plegada, siempre la silueta;  · el resto → sin dibujo.
// `weight` = el peso que se ve (real o sugerido). Decorativo: aria-hidden.
export function LoadDrawing({ equipment, weight, barUnit = 'kg', inventory, barWeight, name, small = false }) {
  const limites = useCalculatorStore((s) => s.limites[barUnit]);
  const stock = inventory?.[barUnit];
  const usable = (porDisco) => stock && discosUsables(stock, limites, porDisco);
  if (equipment === 'bodyweight') {
    const canonical = canonicalExerciseName(name);
    const plates = small ? null : platesForLoad({ load: weight, inventory: usable(1) });
    if (plates?.length) return <LastreDrawing plates={plates} hung={isHungLoad(name)} unit={barUnit} />;
    const id = SILHOUETTE_BY_NAME[canonical];
    return id ? <Silhouette id={id} size={small ? 34 : 138} /> : null;
  }
  if (equipment === 'barbell') {
    const side = platesPerSide({ weight, barWeight, inventory: usable(2) });
    if (!side) return null;
    const scale = small ? 0.3 : 1.4;
    // Si no caben en la zona, se comprime solo el ANCHO (la altura dice qué disco es).
    const natural = 18 + side.reduce((a, p) => a + plateSize(p, barUnit).w + 3, 0) + 3 + 8;
    const sx = small ? scale : Math.min(scale, ZONE_W / natural);
    return (
      <span aria-hidden="true" data-testid="load-barbell" className="flex items-center shrink-0" style={{ height: 100 * scale }}>
        <span className="bg-ic-faint" style={{ width: 18 * sx, height: 8 * scale }} />
        {side.map((p, i) => { const { w, h } = plateSize(p, barUnit); return (
          <span key={i} data-plate={p} className={`${PLATE_BG[plateColor(p, barUnit)]} rounded-[3px]`} style={{ width: w * sx, height: h * scale, marginLeft: 3 * sx }} />
        ); })}
        <span className="bg-ic-faint rounded-sm" style={{ width: 8 * sx, height: 20 * scale, marginLeft: 3 * sx }} />
      </span>
    );
  }
  if (equipment === 'smith') return <span aria-hidden="true" className="flex shrink-0"><SmithDrawing size={small ? 34 : 138} /></span>;
  if (equipment === 'landmine') {
    const plates = small ? [20] : platesForLoad({ load: weight, inventory: usable(1) }) || [];
    return <span aria-hidden="true" className="flex shrink-0"><LandmineDrawing plates={plates} unit={small ? 'kg' : barUnit} size={small ? 34 : 138} /></span>;
  }
  if (equipment === 'dumbbell') {
    const width = small ? 28 : 134; const height = (width * 40) / 56;
    return (
      <span aria-hidden="true" data-testid="load-dumbbell" className="flex items-center shrink-0 text-ic-text" style={{ width, height }}>
        <svg width={width} height={height} viewBox="0 0 56 40" fill="currentColor"><rect x="2" y="10" width="8" height="20" rx="2" /><rect x="10" y="4" width="8" height="32" rx="2" /><rect x="18" y="17" width="20" height="6" /><rect x="38" y="4" width="8" height="32" rx="2" /><rect x="46" y="10" width="8" height="20" rx="2" /></svg>
      </span>
    );
  }
  if (equipment === 'kettlebell') {
    return (
      <span aria-hidden="true" data-testid="load-kettlebell" className="flex items-center justify-center shrink-0 text-ic-text">
        <KettlebellIcon size={small ? 28 : 136} />
      </span>
    );
  }
  if (equipment === 'machine' || equipment === 'cable') {
    const bar = small ? 4 : 19; const w = small ? 24 : 118;
    return (
      <span aria-hidden="true" data-testid="load-stack" className="flex flex-col shrink-0" style={{ width: w, gap: small ? 2 : 6 }}>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < 2 ? 'bg-ic-line' : 'bg-ic-text'} style={{ height: bar }} />)}
      </span>
    );
  }
  return null;
}
