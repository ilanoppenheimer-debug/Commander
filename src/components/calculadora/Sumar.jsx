import { useState } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { useAtras } from '../../utils/atras';
import { plateColor } from '../../utils/plateDrawing';
import { coma } from '../../utils/portada';
import { toKg, toLb } from '../../utils/weightUtils';
import { Teclado, escribir } from './Teclado';
import { BarraDiscos } from './BarraDiscos';
import { FilaDiscos } from './FilaDiscos';
import { HojaDiscos } from './HojaDiscos';
import { Anillos } from './Anillos';
import { BARRAS, barraEn, PASTILLA, NUMERO, BLOQUE_NUMERO, tamanoNumero, DIBUJO } from './comun';

const redondear = (n, dec) => Math.round(n * 10 ** dec) / 10 ** dec;

export function Sumar({ inventory, setInventory, barWeight, barUnit }) {
  const s = useCalculatorStore();
  const principal = barUnit === 'lb' ? 'lb' : 'kg'; // el total y la barra van en la unidad de Equipo
  const otra = principal === 'kg' ? 'lb' : 'kg';
  const unidadDiscos = s.unidadDiscos ?? principal;
  const barra = barraEn(principal, s.barra, barWeight, barUnit);
  const [enBarra, setEnBarra] = useState(false);
  const [hoja, setHoja] = useState(false);
  const [nuevo, setNuevo] = useState(true);
  useAtras(() => setEnBarra(false), { capa: 40, activo: enBarra }); // bajo la hoja (47)

  const mezcla = s.puestos.some((p) => p.unit !== principal);
  const total = (u) => {
    const en = (v, desde) => (desde === u ? v : u === 'kg' ? toKg(v, desde) : toLb(v, desde));
    return redondear(s.puestos.reduce((n, p) => n + 2 * en(p.weight, p.unit), en(barra, principal)), mezcla || u !== principal ? 1 : 2);
  };
  const escribirBarra = (v) => s.usar({ barra: { valor: v, unit: principal } });
  const valorBarra = enBarra && !nuevo && s.barra?.unit === principal ? s.barra.valor : String(barra);
  const stock = inventory?.[unidadDiscos] ?? {};
  const limites = s.limites[unidadDiscos] ?? {};
  const sinLimite = (p) => s.usar((st) => { const de = { ...st.limites[unidadDiscos] }; delete de[p]; return { limites: { ...st.limites, [unidadDiscos]: de } }; });

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1">
      <div className={`${BLOQUE_NUMERO} justify-center`}>
        <p data-testid="total-suma" aria-label={`Total ${coma(total(principal))} ${principal}`} className={NUMERO} style={tamanoNumero(coma(total(principal)), '80px')}>{coma(total(principal))}</p>
      </div>

      <FilaDiscos unit={principal} barra={valorBarra} enBarra={enBarra} onBarra={() => { setEnBarra(!enBarra); setNuevo(true); }} conLimites={Object.keys(limites).length > 0} onDiscos={() => setHoja(true)} />

      <div data-testid="dibujo" className={DIBUJO}>
        <BarraDiscos discos={s.puestos} unit={principal} rotulo="Sacar" onTocar={(d) => s.usar((st) => ({ puestos: st.puestos.filter((_, i) => i !== d.i) }))} />
      </div>

      {enBarra ? (
        <div className="flex flex-col gap-1">
          <div className="grid grid-cols-4 gap-2 px-2 h-[46px] items-center">
            {BARRAS[principal].map((v) => <button key={v} type="button" data-testid="barra-rapida" className={PASTILLA} onClick={() => { escribirBarra(v); setNuevo(true); }}>{v}</button>)}
          </div>
          <Teclado
            onTecla={(t) => { escribirBarra(escribir(valorBarra, t, nuevo)); setNuevo(false); }}
            onBorrar={() => { escribirBarra(valorBarra.slice(0, -1)); setNuevo(false); }}
            onVaciar={() => { escribirBarra(''); setNuevo(false); }}
          />
          <button type="button" onClick={() => setEnBarra(false)} className="shrink-0 h-12 rounded-full bg-volt text-on-volt font-cond font-extrabold text-lg tracking-wider">LISTO</button>
        </div>
      ) : (
        <>
          <div className="shrink-0 h-11 flex items-center justify-between">
            <span data-testid="total-otra" className="text-sm text-ic-muted">{mezcla ? `= ${coma(total(otra))} ${otra}` : ''}</span>
            {s.puestos.length > 0 && <button type="button" className="h-11 px-2 text-[15px] font-semibold text-ic-muted" onClick={() => s.usar({ puestos: [] })}>Vaciar</button>}
          </div>
          <div data-testid="botones-discos" className="shrink-0">
            <Anillos
              discos={Object.keys(stock).map(Number).filter((p) => stock[p] > 0)} unit={unidadDiscos} color={(p) => plateColor(p, unidadDiscos)}
              botones={(p) => ({ 'aria-label': `Agregar disco de ${coma(p)} ${unidadDiscos}`, onClick: () => s.usar((st) => ({ puestos: [...st.puestos, { id: Date.now() + Math.random(), weight: p, unit: unidadDiscos }] })) })}
            />
          </div>
        </>
      )}

      {hoja && (
        <HojaDiscos
          unit={unidadDiscos} inventory={inventory} setInventory={setInventory} limites={limites}
          onUnidad={(u) => s.usar({ unidadDiscos: u })}
          onApagar={sinLimite} onQuitarLimites={() => s.usar((st) => ({ limites: { ...st.limites, [unidadDiscos]: {} } }))}
          onClose={() => setHoja(false)}
        />
      )}
    </div>
  );
}
