import { coma } from '../../utils/portada';
import { TEXTO } from './comun';
import { FlechaDiscos } from './FlechaDiscos';

// La fila bajo el número: unidad · Barra ▾ · Discos ▾ (solo en Cargar). La flecha sale si hay límites y los quita.
export function FilaDiscos({ unit, barra, onBarra, onFlecha, onDiscos }) {
  return (
    <div className="shrink-0 flex items-center justify-center gap-1">
      <span data-testid="unidad" className="px-3 [@media(max-width:340px)]:px-2 text-[15px] text-ic-muted">{unit}</span>
      <button type="button" data-testid="barra-peso" onClick={onBarra} className={TEXTO}>
        Barra {coma(barra)} ▾
      </button>
      {onDiscos && <button type="button" onClick={onDiscos} className={TEXTO}>Discos ▾</button>}
      {onFlecha && <FlechaDiscos onClick={onFlecha} />}
    </div>
  );
}
