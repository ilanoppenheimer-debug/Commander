import { useState } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { useAtras } from '../../utils/atras';
import { coma } from '../../utils/portada';
import { escribir } from './Teclado';
import { BARRAS, barraEn, PASTILLA, NUMERO, BLOQUE_NUMERO, tamanoNumero } from './comun';

// Editar la barra (DISCOS.md §3), igual en Cargar y en Sumar: el número grande pasa a ser el de la barra.
// `aparte`: parte de la barra de Equipo y lo que se cambie no pasa a la pestaña (Cargar abierto desde Progreso).
export function useBarraEdicion({ unit, barWeight, barUnit, capa = 40, aparte = false }) {
  const compartida = useCalculatorStore((s) => s.barra);
  const usar = useCalculatorStore((s) => s.usar);
  const [propia, setPropia] = useState(null);
  const guardada = aparte ? propia : compartida;
  const [abierta, setAbierta] = useState(false);
  const [nuevo, setNuevo] = useState(true); // el primer dígito reemplaza lo que había
  const cerrar = () => setAbierta(false);
  useAtras(cerrar, { capa, activo: abierta });
  const barra = barraEn(unit, guardada, barWeight, barUnit);
  const valor = abierta && !nuevo && guardada?.unit === unit ? guardada.valor : String(barra);
  const poner = (v, limpio = false) => {
    const barraNueva = { valor: v, unit };
    if (aparte) setPropia(barraNueva);
    usar(aparte ? {} : { barra: barraNueva });
    setNuevo(limpio);
  };
  return {
    unit, barra, valor, abierta, cerrar,
    abrir: () => { setAbierta(true); setNuevo(true); },
    tecla: (t) => poner(escribir(valor, t, nuevo)),
    borrar: () => poner(valor.slice(0, -1)),
    vaciar: () => poner(''),
    rapida: (v) => poner(v, true),
  };
}

export function NumeroBarra({ edicion }) {
  return (
    <>
      <div className={`${BLOQUE_NUMERO} justify-center`}>
        <p data-testid="numero-barra" className={`${NUMERO} !text-volt`} style={tamanoNumero(coma(edicion.valor), '80px')}>
          {coma(edicion.valor)}<span aria-hidden="true" className="inline-block ml-1 w-[3px] h-[0.75em] align-middle bg-volt" />
        </p>
      </div>
      <p className="shrink-0 h-11 flex items-center justify-center text-sm text-ic-muted">Peso de la barra o máquina, {edicion.unit}</p>
    </>
  );
}

export function FilaBarra({ edicion }) {
  return (
    <div className="w-full grid grid-cols-[1fr_1fr_1fr_1fr_1.5fr] gap-2 px-2 [@media(max-width:340px)]:gap-1.5 [@media(max-width:340px)]:px-0">
      {BARRAS[edicion.unit].map((v) => <button key={v} type="button" data-testid="barra-rapida" className={PASTILLA} onClick={() => edicion.rapida(v)}>{v}</button>)}
      <button type="button" onClick={edicion.cerrar} className="h-11 min-w-0 rounded-full bg-volt text-on-volt font-cond font-extrabold text-lg tracking-wider">LISTO</button>
    </div>
  );
}
