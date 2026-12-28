import { coma } from '../../utils/portada';
import { TEXTO } from './comun';

// La fila bajo el número: unidad · Barra ▾ · Discos ▾. El punto volt avisa que hay algún límite puesto.
export function FilaDiscos({ unit, barra, enBarra, onBarra, conLimites, onDiscos }) {
  return (
    <div className="shrink-0 flex items-center justify-center gap-1">
      <span data-testid="unidad" className="px-3 [@media(max-width:340px)]:px-2 text-[15px] text-ic-muted">{unit}</span>
      <button type="button" data-testid="barra-peso" aria-pressed={enBarra} onClick={onBarra} className={`${TEXTO} ${enBarra ? '!text-volt' : ''}`}>
        Barra {coma(barra)}{enBarra ? '' : ' ▾'}
      </button>
      <button type="button" aria-label={conLimites ? 'Discos, con límites' : 'Discos'} onClick={onDiscos} className={TEXTO}>
        Discos ▾
        {conLimites && <span aria-hidden="true" data-testid="punto-limites" className="absolute top-2 right-0.5 w-1.5 h-1.5 rounded-full bg-volt" />}
      </button>
    </div>
  );
}
