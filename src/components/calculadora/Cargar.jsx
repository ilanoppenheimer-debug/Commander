import { useEffect, useState } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { useAtras } from '../../utils/atras';
import { solveSide, nearestLoads } from '../../utils/plateSolver';
import { coma } from '../../utils/portada';
import { applyDelta, getIncrementsFor } from '../keypad/keypadConfig';
import { Teclado, escribir } from './Teclado';
import { BarraDiscos } from './BarraDiscos';
import { FilaDiscos } from './FilaDiscos';
import { HojaDiscos } from './HojaDiscos';
import { useBarraEdicion, NumeroBarra, FilaBarra } from './BarraEdicion';
import { PASTILLA, NUMERO, BLOQUE_NUMERO, tamanoNumero, DIBUJO } from './comun';

const PASO = 'shrink-0 w-14 h-12 rounded-full border border-ic-line font-cond font-extrabold text-lg text-ic-muted tabular-nums';

// Sin `setInventory` (Cargar abierto encima de Progreso) no hay «Discos ▾». `capa`: la del «atrás» de lo que se abre aquí.
export function Cargar({ inventory, setInventory, barWeight, barUnit, globalIncrementOverrides, capa = 40 }) {
  const s = useCalculatorStore();
  const unit = s.unit ?? (barUnit === 'lb' ? 'lb' : 'kg');
  const edicion = useBarraEdicion({ unit, barWeight, barUnit, capa }); // bajo la hoja (47)
  const [marcado, setMarcado] = useState(null); // disco de la barra que se está limitando: { p, i }
  const [hoja, setHoja] = useState(false);
  const [nuevo, setNuevo] = useState(true); // el primer dígito reemplaza lo que había
  useAtras(() => setMarcado(null), { capa, activo: marcado != null });
  useEffect(() => { // tocar fuera cierra la fila del disco
    if (!marcado) return undefined;
    const fuera = (e) => { if (!e.target.closest?.('[data-fila-limite],[data-plate]')) setMarcado(null); };
    document.addEventListener('click', fuera);
    return () => document.removeEventListener('click', fuera);
  }, [marcado]);

  const { barra, abierta: enBarra } = edicion;
  const stock = inventory?.[unit] ?? {};
  const limites = s.limites[unit] ?? {};
  // Hay o no hay: cada disco que está en Equipo se supone de sobra, salvo que tenga un límite de este rato.
  const usable = Object.fromEntries(Object.keys(stock).filter((p) => stock[p] > 0).map((p) => [p, limites[p] == null ? Infinity : limites[p] * 2]));

  const peso = parseFloat(s.peso);
  const lado = peso > 0 ? solveSide(peso, barra, usable) : [];
  const cercanos = lado ? null : nearestLoads(peso, barra, usable);

  const limitar = (p, max) => {
    s.usar((st) => {
      const de = { ...st.limites[unit] };
      if (max == null) delete de[p]; else de[p] = max;
      return { limites: { ...st.limites, [unit]: de } };
    });
    setMarcado(null);
  };
  const ponerPeso = (v) => { s.usar({ peso: String(v) }); setNuevo(true); setMarcado(null); edicion.cerrar(); };

  // Tocar una tecla también cierra la fila del disco: es tocar fuera.
  const tecla = (t) => {
    if (enBarra) edicion.tecla(t); else { s.usar((st) => ({ peso: escribir(st.peso, t, nuevo) })); setNuevo(false); }
  };
  const borrar = () => { if (enBarra) edicion.borrar(); else { s.usar((st) => ({ peso: st.peso.slice(0, -1) })); setNuevo(false); } };
  const vaciar = () => { if (enBarra) edicion.vaciar(); else { s.usar({ peso: '' }); setNuevo(false); } };

  const paso = getIncrementsFor('weight', 'barbell', null, globalIncrementOverrides).small;
  const puestos = marcado ? (lado || []).filter((p) => p === marcado.p).length : 0;
  // 0 y los menores que los puestos; si son muchos, 0 y los cuatro más altos.
  const opciones = [...Array(puestos).keys()];
  if (opciones.length > 5) opciones.splice(1, opciones.length - 5);

  const boton = (d, signo) => (
    <button type="button" data-testid="paso" className={PASO} onClick={() => ponerPeso(applyDelta(s.peso, d))}>{signo}{coma(paso)}</button>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1">
      {enBarra ? <NumeroBarra edicion={edicion} /> : (
        <>
          <div className={`${BLOQUE_NUMERO} justify-between gap-2 px-2 [@media(max-width:340px)]:px-0`}>
            {boton(-paso, '−')}
            <button type="button" data-testid="peso-objetivo" aria-label={`Peso ${coma(s.peso) || 'vacío'} ${unit}`} onClick={() => setNuevo(true)} className={`flex-1 min-w-0 min-h-11 ${NUMERO}`} style={tamanoNumero(coma(s.peso), 'clamp(176px, calc(100vw - 188px), 196px)')}>
              {coma(s.peso)}
            </button>
            {boton(paso, '+')}
          </div>
          <FilaDiscos unit={unit} barra={edicion.valor} onBarra={() => { setMarcado(null); setNuevo(true); edicion.abrir(); }} conLimites={Object.keys(limites).length > 0} onDiscos={setInventory && (() => { setMarcado(null); setHoja(true); })} />
        </>
      )}

      <div data-testid="dibujo" className={DIBUJO}>
        {lado ? (
          <BarraDiscos discos={lado.map((weight) => ({ weight, unit }))} unit={unit} rotulo="Limitar" marcado={marcado?.i} onTocar={enBarra ? undefined : (d) => setMarcado(marcado?.i === d.i ? null : { p: d.weight, i: d.i })} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-2">
            <p role="status" className="text-sm text-ic-muted">No se arma con estos discos</p>
            <div className={`flex gap-2 ${enBarra ? 'invisible' : ''}`}>
              {[cercanos.abajo, cercanos.arriba].filter((v) => v != null).map((v) => (
                <button key={v} type="button" data-testid="peso-cercano" onClick={() => ponerPeso(v)} className="h-11 min-w-[96px] px-4 rounded-full border border-ic-line font-cond font-extrabold text-xl text-ic-text">{coma(v)}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Casi siempre vacía; guarda su lugar para que nada salte. */}
      <div data-testid="fila-extra" className="shrink-0 h-[46px] flex items-center justify-center">
        {enBarra && <FilaBarra edicion={edicion} />}
        {!enBarra && marcado && puestos > 0 && (
          <div data-fila-limite role="group" aria-label={`De ${coma(marcado.p)} por lado, hoy`} className="flex items-center justify-center gap-2 [@media(max-width:340px)]:gap-1">
            {opciones.length <= 3 && <span aria-hidden="true" className="min-w-0 mr-1 text-[13px] leading-tight text-ic-muted">De {coma(marcado.p)} por lado, hoy</span>}
            {opciones.map((n) => <button key={n} type="button" className={`${PASTILLA} shrink-0 ${limites[marcado.p] === n ? '!bg-ic-text !text-ic-bg' : ''}`} onClick={() => limitar(marcado.p, n)}>{n}</button>)}
            <button type="button" className={`${PASTILLA} shrink-0 px-4 ${limites[marcado.p] == null ? '!bg-ic-text !text-ic-bg' : ''}`} onClick={() => limitar(marcado.p, null)}>Todos</button>
          </div>
        )}
      </div>

      <Teclado onTecla={tecla} onBorrar={borrar} onVaciar={vaciar} />

      {hoja && (
        <HojaDiscos
          unit={unit} inventory={inventory} setInventory={setInventory} limites={limites}
          onUnidad={(u) => { s.usar({ unit: u }); setNuevo(true); }}
          onApagar={(p) => limitar(p, null)} onQuitarLimites={() => s.usar((st) => ({ limites: { ...st.limites, [unit]: {} } }))}
          onClose={() => setHoja(false)}
        />
      )}
    </div>
  );
}
