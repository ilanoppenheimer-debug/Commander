import { useState } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { useAtras } from '../../utils/atras';
import { solveSide, nearestLoads } from '../../utils/plateSolver';
import { plateColor } from '../../utils/plateDrawing';
import { coma } from '../../utils/portada';
import { applyDelta, getIncrementsFor } from '../keypad/keypadConfig';
import { Teclado, escribir } from './Teclado';
import { BarraDiscos, BG } from './BarraDiscos';
import { BARRAS, barraEn, CHICO, SALTO, numero, CABECERA, BOTONES } from './comun';

const Cursor = () => <span aria-hidden="true" className="inline-block ml-1 w-[3px] h-[0.75em] align-middle bg-volt" />;

export function Cargar({ inventory, barWeight, barUnit, globalIncrementOverrides }) {
  const s = useCalculatorStore();
  const unit = s.unit ?? (barUnit === 'lb' ? 'lb' : 'kg');
  const [enBarra, setEnBarra] = useState(false);
  const [nuevo, setNuevo] = useState(true); // el primer dígito reemplaza lo que había
  useAtras(() => setEnBarra(false), { capa: 48, activo: enBarra });

  const barra = barraEn(unit, s.barra, barWeight, barUnit);
  const stock = inventory?.[unit] ?? {};
  const limites = s.limites[unit] ?? {};
  const discos = Object.keys(stock).map(Number).filter((p) => Math.floor(stock[p] / 2) > 0).sort((a, b) => b - a);
  const usable = Object.fromEntries(discos.map((p) => [p, limites[p] == null ? stock[p] : Math.min(stock[p], limites[p] * 2)]));

  const peso = parseFloat(s.peso);
  const lado = peso > 0 ? solveSide(peso, barra, usable) : [];
  const cercanos = lado ? null : nearestLoads(peso, barra, usable);

  const limitar = (p, max) => s.usar((st) => {
    const de = { ...st.limites[unit] };
    if (max == null) delete de[p]; else de[p] = max;
    return { limites: { ...st.limites, [unit]: de } };
  });
  const ponerPeso = (v) => { s.usar({ peso: String(v) }); setNuevo(true); };
  const escribirBarra = (v) => s.usar({ barra: { valor: v, unit } });
  const valorBarra = enBarra && !nuevo && s.barra?.unit === unit ? s.barra.valor : String(barra);

  const tecla = (t) => {
    if (enBarra) escribirBarra(escribir(valorBarra, t, nuevo)); else s.usar((st) => ({ peso: escribir(st.peso, t, nuevo) }));
    setNuevo(false);
  };
  const borrar = () => {
    if (enBarra) escribirBarra(valorBarra.slice(0, -1)); else s.usar((st) => ({ peso: st.peso.slice(0, -1) }));
    setNuevo(false);
  };
  const vaciar = () => { if (enBarra) escribirBarra(''); else s.usar({ peso: '' }); setNuevo(false); };
  const enfocarBarra = (on) => { setEnBarra(on); setNuevo(true); };

  const inc = getIncrementsFor('weight', 'barbell', null, globalIncrementOverrides);
  const saltos = [-inc.large, -inc.small, inc.small, inc.large];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 [@media(max-height:700px)]:gap-1">
      <div className={CABECERA}>
        <button type="button" data-testid="peso-objetivo" aria-label={`Peso ${coma(s.peso) || 'vacío'} ${unit}`} onClick={() => enfocarBarra(false)} className={`min-w-0 min-h-11 text-left ${numero(s.peso, 5)}`}>
          {coma(s.peso)}{!enBarra && <Cursor />}
        </button>
        <div className={BOTONES}>
          <button type="button" className={CHICO} aria-label={`Unidad ${unit}`} onClick={() => { s.usar({ unit: unit === 'kg' ? 'lb' : 'kg' }); setNuevo(true); }}>{unit.toUpperCase()}</button>
          <button type="button" data-testid="barra-peso" aria-pressed={enBarra} onClick={() => enfocarBarra(!enBarra)} className={`${CHICO} border-2 ${enBarra ? 'border-volt' : 'border-transparent'}`}>
            Barra {coma(valorBarra)}{enBarra ? <Cursor /> : ' ▾'}
          </button>
        </div>
      </div>

      <div data-testid="dibujo" className={`flex-1 min-h-[56px] ${discos.length > 7 ? 'max-h-[120px]' : 'max-h-[150px]'}`}>
        {lado ? (
          <BarraDiscos discos={lado.map((weight) => ({ weight, unit }))} unit={unit} rotulo="No tengo otro" onTocar={(d) => limitar(d.weight, lado.filter((p) => p === d.weight).length - 1)} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-1.5">
            <p role="status" className="text-sm text-ic-muted">No se arma con estos discos</p>
            <div className="flex gap-2">
              {[cercanos.abajo, cercanos.arriba].filter((v) => v != null).map((v) => (
                <button key={v} type="button" data-testid="peso-cercano" onClick={() => ponerPeso(v)} className="h-11 min-w-[96px] px-4 rounded-full border border-ic-line font-cond font-extrabold text-xl text-ic-text">{coma(v)}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${discos.length > 7 ? Math.ceil(discos.length / 2) : Math.max(discos.length, 1)}, minmax(0, 1fr))` }}>
        {discos.map((p) => {
          const max = limites[p];
          const sin = max === 0;
          return (
            <button
              key={p} type="button" data-testid="chip-disco" aria-pressed={max != null}
              aria-label={`Disco de ${coma(p)}${max == null ? ', sin límite' : `, máximo ${max} por lado`}`}
              onClick={() => limitar(p, max == null ? 0 : null)}
              className={`h-11 min-w-0 flex items-center justify-center gap-1 rounded-xl border-[1.5px] ${sin ? 'border-dashed border-ic-line text-ic-faint' : max != null ? 'border-volt bg-ic-surface text-ic-text' : 'border-transparent bg-ic-surface text-ic-text'}`}
            >
              <span aria-hidden="true" className={`w-1 h-4 shrink-0 rounded-sm ${BG[plateColor(p, unit)]} ${sin ? 'opacity-25' : ''}`} />
              <span className={`font-cond font-extrabold text-base leading-none ${sin ? 'line-through' : ''}`}>{coma(p)}</span>
              {max > 0 && <span className="text-[11px] font-bold text-volt">×{max}</span>}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {enBarra
          ? BARRAS[unit].map((v) => <button key={v} type="button" data-testid="salto" className={SALTO} onClick={() => { escribirBarra(v); setNuevo(true); }}>{v}</button>)
          : saltos.map((d) => <button key={d} type="button" data-testid="salto" className={SALTO} onClick={() => ponerPeso(applyDelta(s.peso, d))}>{d > 0 ? '+' : '−'}{coma(Math.abs(d))}</button>)}
      </div>

      <Teclado onTecla={tecla} onBorrar={borrar} onVaciar={vaciar} />
    </div>
  );
}
