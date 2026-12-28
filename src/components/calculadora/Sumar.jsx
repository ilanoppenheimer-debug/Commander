import { useCalculatorStore } from '../../stores/calculatorStore';
import { plateColor } from '../../utils/plateDrawing';
import { coma } from '../../utils/portada';
import { toKg, toLb } from '../../utils/weightUtils';
import { Teclado } from './Teclado';
import { BarraDiscos } from './BarraDiscos';
import { FilaDiscos } from './FilaDiscos';
import { Anillos } from './Anillos';
import { useBarraEdicion, NumeroBarra, FilaBarra } from './BarraEdicion';
import { NUMERO, BLOQUE_NUMERO, tamanoNumero, DIBUJO } from './comun';

const redondear = (n, dec) => Math.round(n * 10 ** dec) / 10 ** dec;

// Sin «Discos ▾» (DISCOS.md §4): uno toca lo que ve puesto. Qué discos hay se elige en Cargar.
export function Sumar({ inventory, barWeight, barUnit }) {
  const s = useCalculatorStore();
  const principal = barUnit === 'lb' ? 'lb' : 'kg'; // el total y la barra van en la unidad de Equipo
  const otra = principal === 'kg' ? 'lb' : 'kg';
  const unidadDiscos = s.unidadDiscos ?? principal;
  const otraDiscos = unidadDiscos === 'kg' ? 'lb' : 'kg';
  const edicion = useBarraEdicion({ unit: principal, barWeight, barUnit });

  const mezcla = s.puestos.some((p) => p.unit !== principal);
  const total = (u) => {
    const en = (v, desde) => (desde === u ? v : u === 'kg' ? toKg(v, desde) : toLb(v, desde));
    return redondear(s.puestos.reduce((n, p) => n + 2 * en(p.weight, p.unit), en(edicion.barra, principal)), mezcla || u !== principal ? 1 : 2);
  };
  const stock = inventory?.[unidadDiscos] ?? {};

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1">
      {edicion.abierta ? <NumeroBarra edicion={edicion} /> : (
        <>
          <div className={`${BLOQUE_NUMERO} justify-center`}>
            <p data-testid="total-suma" aria-label={`Total ${coma(total(principal))} ${principal}`} className={NUMERO} style={tamanoNumero(coma(total(principal)), '80px')}>{coma(total(principal))}</p>
          </div>
          <FilaDiscos unit={principal} barra={edicion.valor} onBarra={edicion.abrir} />
        </>
      )}

      <div data-testid="dibujo" className={DIBUJO}>
        <BarraDiscos discos={s.puestos} unit={principal} rotulo="Sacar" onTocar={edicion.abierta ? undefined : (d) => s.usar((st) => ({ puestos: st.puestos.filter((_, i) => i !== d.i) }))} />
      </div>

      {edicion.abierta ? (
        <>
          <div data-testid="fila-extra" className="shrink-0 h-[46px] flex items-center"><FilaBarra edicion={edicion} /></div>
          <Teclado onTecla={edicion.tecla} onBorrar={edicion.borrar} onVaciar={edicion.vaciar} />
        </>
      ) : (
        <>
          <div className="shrink-0 h-11 flex items-center justify-between">
            <span className="flex items-center gap-3">
              <button type="button" className="h-11 min-w-11 px-2 text-[15px] font-semibold text-ic-muted whitespace-nowrap" onClick={() => s.usar({ unidadDiscos: otraDiscos })}>Usar {otraDiscos}</button>
              <span data-testid="total-otra" className="text-sm text-ic-muted">{mezcla ? `= ${coma(total(otra))} ${otra}` : ''}</span>
            </span>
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
    </div>
  );
}
