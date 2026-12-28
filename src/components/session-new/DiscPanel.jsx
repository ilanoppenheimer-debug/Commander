import { useEffect } from 'react';
import { LandmineDrawing } from './LandmineDrawing';
import { fmtEs } from './format';
import { platesPerSide } from '../../utils/plateDrawing';
import { platesForLoad } from '../../utils/lastre';
import { nearestLoads } from '../../utils/plateSolver';
import { discosUsables } from '../../utils/discos';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { BarraDiscos } from '../calculadora/BarraDiscos';
import { FilaLimite } from '../calculadora/FilaLimite';
import { FlechaDiscos } from '../calculadora/FlechaDiscos';
import { useLimitarDisco } from '../calculadora/useLimitarDisco';

export const DISC_EQUIPMENT = ['barbell', 'landmine']; // los únicos implementos con panel de discos
const coma = (n) => String(n).replace('.', ',');

// Los pesos que sí se arman en UN extremo: la barra de largo 0 con todo al doble (la misma cuenta que platesForLoad).
function cercanosExtremo(peso, usable) {
  const { abajo, arriba } = nearestLoads(peso * 2, 0, Object.fromEntries(Object.entries(usable).map(([p, n]) => [p, n * 2])));
  return { abajo: abajo > 0 ? abajo / 2 : null, arriba: arriba > 0 ? arriba / 2 : null };
}

// Cómo armar el KG que está escrito (docs/design/zona10-calculadora/TECLADO.md §3). Con los discos que hay y los límites de ese rato, los mismos de la
// calculadora. Nada de esto toca la sesión: solo tocar un peso cercano escribe en KG (`onPick`), como una tecla.
export function DiscPanel({ equipment, weight, unit = 'kg', inventory, barWeight, onPick, capa = 48, activo = true }) {
  const landmine = equipment === 'landmine';
  const usar = useCalculatorStore((s) => s.usar);
  const disco = useLimitarDisco({ unit, capa, activo });
  const { marcado, limites, cerrar } = disco;
  useEffect(() => { usar({}); }, [usar]); // mirar los discos cuenta como uso
  useEffect(() => { cerrar(); }, [weight]); // eslint-disable-line react-hooks/exhaustive-deps -- escribir cierra la fila

  const usable = discosUsables(inventory?.[unit], limites, landmine ? 1 : 2);
  const peso = parseFloat(weight);
  const carga = !(peso > 0) ? [] : landmine ? platesForLoad({ load: peso, inventory: usable }) : platesPerSide({ weight: peso, barWeight, inventory: usable });
  const cercanos = carga ? null : landmine ? cercanosExtremo(peso, usable) : nearestLoads(peso, barWeight, usable);
  const puestos = marcado && carga ? carga.filter((p) => p === marcado.p).length : 0;
  const barra = () => <BarraDiscos discos={carga.map((p) => ({ weight: p, unit }))} unit={unit} rotulo="Limitar" marcado={marcado?.i} onTocar={(d) => { usar({}); disco.tocar(d); }} />;

  return (
    <div data-testid="disc-panel" className="mt-2 rounded-2xl bg-ic-bg px-4 overflow-hidden [@media(max-width:340px)]:-mx-2">
      <div data-testid="panel-dibujo" className="h-[clamp(72px,calc(100dvh_-_562px),118px)]">
        {!carga ? (
          <div className="h-full flex flex-col items-center justify-center gap-1">
            <p role="status" className="text-sm leading-tight text-ic-muted">No se arma con estos discos</p>
            <div className="flex gap-2">
              {[cercanos.abajo, cercanos.arriba].filter((v) => v != null).map((v) => (
                <button key={v} type="button" data-testid="peso-cercano" onClick={() => onPick(String(v))} className="h-11 min-w-[96px] px-4 rounded-full border border-ic-line font-cond font-extrabold text-xl text-ic-text">{coma(v)}</button>
              ))}
            </div>
          </div>
        ) : landmine ? (
          <div className="h-full flex items-center">
            <span aria-hidden="true" className="h-full aspect-square shrink-0 -ml-2 [@media(max-width:340px)]:w-[60px] [@media(max-width:340px)]:-ml-3 [&>svg]:w-full [&>svg]:h-full"><LandmineDrawing plates={carga} unit={unit} size={118} /></span>
            <span className="h-full flex-1 min-w-0 px-4">{barra()}</span>
          </div>
        ) : barra()}
      </div>
      {/* Alto fijo: el texto, o el límite del disco tocado. */}
      <div data-testid="panel-fila" className="h-[46px] -mx-4 flex items-center justify-center gap-1">
        {puestos > 0 ? (
          <FilaLimite disco={marcado.p} puestos={puestos} limite={limites[marcado.p]} porLado={!landmine} onElegir={(max) => disco.limitar(marcado.p, max)} />
        ) : (
          <>
            <span className="text-[13px] text-ic-muted">{landmine ? 'En un extremo' : `Por lado · barra ${fmtEs(barWeight)}`}</span>
            {disco.hay && <FlechaDiscos onClick={() => { usar({}); disco.quitar(); }} />}
          </>
        )}
      </div>
    </div>
  );
}
