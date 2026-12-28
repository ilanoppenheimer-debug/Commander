import { useState } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { discosUsables } from '../../utils/discos';
import { useLimitarDisco } from './useLimitarDisco';
import { FilaLimite } from './FilaLimite';
import { solveSide, nearestLoads } from '../../utils/plateSolver';
import { coma } from '../../utils/portada';
import { applyDelta, getIncrementsFor } from '../keypad/keypadConfig';
import { Teclado, escribir } from './Teclado';
import { BarraDiscos } from './BarraDiscos';
import { FilaDiscos } from './FilaDiscos';
import { HojaDiscos } from './HojaDiscos';
import { useBarraEdicion, NumeroBarra, FilaBarra } from './BarraEdicion';
import { NUMERO, BLOQUE_NUMERO, tamanoNumero, DIBUJO } from './comun';

const PASO = 'shrink-0 w-14 h-12 rounded-full border border-ic-line font-cond font-extrabold text-lg text-ic-muted tabular-nums';

// Sin `setInventory` (Cargar abierto encima de Progreso) no hay «Discos ▾». `capa`: la del «atrás» de lo que se abre aquí.
export function Cargar({ inventory, setInventory, barWeight, barUnit, globalIncrementOverrides, capa = 40, barraAparte = false }) {
  const s = useCalculatorStore();
  const unit = s.unit ?? (barUnit === 'lb' ? 'lb' : 'kg');
  const edicion = useBarraEdicion({ unit, barWeight, barUnit, capa, aparte: barraAparte }); // bajo la hoja (47)
  const [hoja, setHoja] = useState(false);
  const [nuevo, setNuevo] = useState(true); // el primer dígito reemplaza lo que había
  const disco = useLimitarDisco({ unit, capa });
  const { marcado, limites, limitar } = disco;

  const { barra, abierta: enBarra } = edicion;
  const stock = inventory?.[unit] ?? {};
  const usable = discosUsables(stock, limites);

  const peso = parseFloat(s.peso);
  const lado = peso > 0 ? solveSide(peso, barra, usable) : [];
  const cercanos = lado ? null : nearestLoads(peso, barra, usable);

  const ponerPeso = (v) => { s.usar({ peso: String(v) }); setNuevo(true); disco.cerrar(); edicion.cerrar(); };

  // Tocar una tecla también cierra la fila del disco: es tocar fuera.
  const tecla = (t) => {
    if (enBarra) edicion.tecla(t); else { s.usar((st) => ({ peso: escribir(st.peso, t, nuevo) })); setNuevo(false); }
  };
  const borrar = () => { if (enBarra) edicion.borrar(); else { s.usar((st) => ({ peso: st.peso.slice(0, -1) })); setNuevo(false); } };
  const vaciar = () => { if (enBarra) edicion.vaciar(); else { s.usar({ peso: '' }); setNuevo(false); } };

  const paso = getIncrementsFor('weight', 'barbell', null, globalIncrementOverrides).small;
  const puestos = marcado ? (lado || []).filter((p) => p === marcado.p).length : 0;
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
          <FilaDiscos unit={unit} barra={edicion.valor} onBarra={() => { disco.cerrar(); setNuevo(true); edicion.abrir(); }} onFlecha={disco.hay ? disco.quitar : undefined} onDiscos={setInventory && (() => { disco.cerrar(); setHoja(true); })} />
        </>
      )}

      <div data-testid="dibujo" className={DIBUJO}>
        {lado ? (
          <BarraDiscos discos={lado.map((weight) => ({ weight, unit }))} unit={unit} rotulo="Limitar" marcado={marcado?.i} onTocar={enBarra ? undefined : disco.tocar} />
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
          <FilaLimite disco={marcado.p} puestos={puestos} limite={limites[marcado.p]} onElegir={(max) => limitar(marcado.p, max)} />
        )}
      </div>

      <Teclado onTecla={tecla} onBorrar={borrar} onVaciar={vaciar} />

      {hoja && (
        <HojaDiscos
          unit={unit} inventory={inventory} setInventory={setInventory} limites={limites}
          onUnidad={(u) => { s.usar({ unit: u }); setNuevo(true); }}
          onApagar={(p) => limitar(p, null)}
          onClose={() => setHoja(false)}
        />
      )}
    </div>
  );
}
