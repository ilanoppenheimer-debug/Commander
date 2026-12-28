import { useState } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { useAtras } from '../../utils/atras';
import { PLATE_CONFIG } from '../../constants/gymConstants';
import { plateColor } from '../../utils/plateDrawing';
import { coma } from '../../utils/portada';
import { toKg, toLb } from '../../utils/weightUtils';
import { Teclado, escribir } from './Teclado';
import { BarraDiscos, BG } from './BarraDiscos';
import { BARRAS, barraEn, CHICO, SALTO, numero, CABECERA, BOTONES } from './comun';

const redondear = (n, dec) => Math.round(n * 10 ** dec) / 10 ** dec;

export function Sumar({ barWeight, barUnit }) {
  const s = useCalculatorStore();
  const principal = barUnit === 'lb' ? 'lb' : 'kg';
  const otra = principal === 'kg' ? 'lb' : 'kg';
  const unidadDiscos = s.unidadDiscos ?? principal;
  const unidadBarra = s.unit ?? principal; // la misma barra de Cargar
  const barra = barraEn(unidadBarra, s.barra, barWeight, barUnit);
  const [enBarra, setEnBarra] = useState(false);
  const [nuevo, setNuevo] = useState(true);
  useAtras(() => setEnBarra(false), { capa: 48, activo: enBarra });

  const total = (u) => {
    const en = (v, desde) => (desde === u ? v : u === 'kg' ? toKg(v, desde) : toLb(v, desde));
    const mezcla = s.puestos.some((p) => p.unit !== u) || unidadBarra !== u;
    return redondear(s.puestos.reduce((n, p) => n + 2 * en(p.weight, p.unit), en(barra, unidadBarra)), mezcla ? 1 : 2);
  };
  const escribirBarra = (v) => s.usar({ barra: { valor: v, unit: unidadBarra } });
  const valorBarra = enBarra && !nuevo && s.barra?.unit === unidadBarra ? s.barra.valor : String(barra);
  const discos = Object.keys(PLATE_CONFIG[unidadDiscos]).map(Number).sort((a, b) => b - a);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5">
      <div className={CABECERA}>
        <p data-testid="total-suma" aria-label={`Total ${coma(total(principal))} ${principal}`} className={`min-w-0 ${numero(coma(total(principal)), 3)}`}>{coma(total(principal))}</p>
        <div className={BOTONES}>
          <button type="button" className={CHICO} onClick={() => s.usar({ unidadDiscos: unidadDiscos === 'kg' ? 'lb' : 'kg' })}>Discos {unidadDiscos}</button>
          <button type="button" data-testid="barra-peso" aria-pressed={enBarra} onClick={() => { setEnBarra(!enBarra); setNuevo(true); }} className={`${CHICO} border-2 ${enBarra ? 'border-volt' : 'border-transparent'}`}>
            Barra {coma(valorBarra)}{enBarra ? '' : ' ▾'}
          </button>
        </div>
      </div>

      <div data-testid="dibujo" className="flex-1 min-h-[56px] max-h-[120px]">
        <BarraDiscos discos={s.puestos} unit={principal} rotulo="Sacar" onTocar={(d) => s.usar((st) => ({ puestos: st.puestos.filter((_, i) => i !== d.i) }))} />
      </div>

      <div className="flex items-center justify-between h-11">
        <span data-testid="total-otra" className="text-sm text-ic-muted">= {coma(total(otra))} {otra}</span>
        <button type="button" className="h-11 px-2 text-sm font-semibold text-ic-text" onClick={() => s.usar({ puestos: [] })}>Vaciar</button>
      </div>

      {enBarra ? (
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-4 gap-1.5">
            {BARRAS[unidadBarra].map((v) => <button key={v} type="button" data-testid="salto" className={SALTO} onClick={() => { escribirBarra(v); setNuevo(true); }}>{v}</button>)}
          </div>
          <Teclado
            onTecla={(t) => { escribirBarra(escribir(valorBarra, t, nuevo)); setNuevo(false); }}
            onBorrar={() => { escribirBarra(valorBarra.slice(0, -1)); setNuevo(false); }}
            onVaciar={() => { escribirBarra(''); setNuevo(false); }}
          />
          <button type="button" onClick={() => setEnBarra(false)} className="h-12 rounded-full bg-volt text-on-volt font-cond font-extrabold text-lg tracking-wider">LISTO</button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2" data-testid="botones-discos">
          {discos.map((p) => (
            <button
              key={p} type="button" aria-label={`Agregar disco de ${coma(p)} ${unidadDiscos}`}
              onClick={() => s.usar((st) => ({ puestos: [...st.puestos, { id: Date.now() + Math.random(), weight: p, unit: unidadDiscos }] }))}
              className={`h-16 rounded-2xl font-cond font-extrabold text-2xl active:scale-95 ${BG[plateColor(p, unidadDiscos)]}`}
            >{coma(p)}</button>
          ))}
        </div>
      )}
    </div>
  );
}
