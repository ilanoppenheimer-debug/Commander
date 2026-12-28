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
import { BARRAS, barraEn, PASTILLA, NUMERO, BLOQUE_NUMERO, tamanoNumero, DIBUJO } from './comun';

const PASO = 'shrink-0 w-14 h-12 rounded-full border border-ic-line font-cond font-extrabold text-lg text-ic-muted tabular-nums';

export function Cargar({ inventory, setInventory, barWeight, barUnit, globalIncrementOverrides }) {
  const s = useCalculatorStore();
  const unit = s.unit ?? (barUnit === 'lb' ? 'lb' : 'kg');
  const [enBarra, setEnBarra] = useState(false);
  const [marcado, setMarcado] = useState(null); // disco de la barra que se está limitando: { p, i }
  const [hoja, setHoja] = useState(false);
  const [nuevo, setNuevo] = useState(true); // el primer dígito reemplaza lo que había
  useAtras(() => { setEnBarra(false); setMarcado(null); }, { capa: 40, activo: enBarra || marcado != null }); // bajo la hoja (47)
  useEffect(() => { // tocar fuera cierra la fila del disco
    if (!marcado) return undefined;
    const fuera = (e) => { if (!e.target.closest?.('[data-fila-limite],[data-plate]')) setMarcado(null); };
    document.addEventListener('click', fuera);
    return () => document.removeEventListener('click', fuera);
  }, [marcado]);

  const barra = barraEn(unit, s.barra, barWeight, barUnit);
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
  const ponerPeso = (v) => { s.usar({ peso: String(v) }); setNuevo(true); setMarcado(null); setEnBarra(false); };
  const escribirBarra = (v) => s.usar({ barra: { valor: v, unit } });
  const valorBarra = enBarra && !nuevo && s.barra?.unit === unit ? s.barra.valor : String(barra);

  const tecla = (t) => {
    if (enBarra) escribirBarra(escribir(valorBarra, t, nuevo)); else s.usar((st) => ({ peso: escribir(st.peso, t, nuevo) }));
    setNuevo(false); // la fila del disco se cierra sola: tocar una tecla es tocar fuera
  };
  const borrar = () => { if (enBarra) escribirBarra(valorBarra.slice(0, -1)); else s.usar((st) => ({ peso: st.peso.slice(0, -1) })); setNuevo(false); };
  const vaciar = () => { if (enBarra) escribirBarra(''); else s.usar({ peso: '' }); setNuevo(false); };
  const enfocarBarra = (on) => { setEnBarra(on); setMarcado(null); setNuevo(true); };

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
      <div className={`${BLOQUE_NUMERO} justify-between gap-2 px-2 [@media(max-width:340px)]:px-0`}>
        {boton(-paso, '−')}
        <button type="button" data-testid="peso-objetivo" aria-label={`Peso ${coma(s.peso) || 'vacío'} ${unit}`} onClick={() => enfocarBarra(false)} className={`flex-1 min-w-0 min-h-11 ${NUMERO}`} style={tamanoNumero(coma(s.peso), 'clamp(176px, calc(100vw - 188px), 196px)')}>
          {coma(s.peso)}
        </button>
        {boton(paso, '+')}
      </div>

      <FilaDiscos unit={unit} barra={valorBarra} enBarra={enBarra} onBarra={() => enfocarBarra(!enBarra)} conLimites={Object.keys(limites).length > 0} onDiscos={() => { setMarcado(null); setHoja(true); }} />

      <div data-testid="dibujo" className={DIBUJO}>
        {lado ? (
          <BarraDiscos discos={lado.map((weight) => ({ weight, unit }))} unit={unit} rotulo="Limitar" marcado={marcado?.i} onTocar={(d) => { setEnBarra(false); setMarcado(marcado?.i === d.i ? null : { p: d.weight, i: d.i }); }} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-2">
            <p role="status" className="text-sm text-ic-muted">No se arma con estos discos</p>
            <div className="flex gap-2">
              {[cercanos.abajo, cercanos.arriba].filter((v) => v != null).map((v) => (
                <button key={v} type="button" data-testid="peso-cercano" onClick={() => ponerPeso(v)} className="h-11 min-w-[96px] px-4 rounded-full border border-ic-line font-cond font-extrabold text-xl text-ic-text">{coma(v)}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Casi siempre vacía; guarda su lugar para que nada salte. */}
      <div data-testid="fila-extra" className="shrink-0 h-[46px] flex items-center justify-center">
        {enBarra && (
          <div className="w-full grid grid-cols-4 gap-2 px-2">
            {BARRAS[unit].map((v) => <button key={v} type="button" data-testid="barra-rapida" className={PASTILLA} onClick={() => { escribirBarra(v); setNuevo(true); }}>{v}</button>)}
          </div>
        )}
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
