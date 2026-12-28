import { useEffect, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { BarraCargada } from './BarraCargada';
import { EscaleraCorta } from './Escaleras';
import { HojaLevantamiento } from './HojaLevantamiento';
import { HojaMarcas } from './HojaMarcas';
import { Rpe } from './Rpe';
import { escalera } from '../../utils/marcas';
import { resumenListo, calcularResumen, textoMarca, textoAntes, coma } from '../../utils/portada';
import { redondo } from '../../utils/progresoData';
import { shortBlockName } from '../routines/rutinasText';
import { BloqueHoja } from '../blocks/BloqueHoja';

// El resumen del historial se calcula después de pintar, para no atrasar la apertura, y se guarda en memoria.
function useResumen(history, cargando) {
  const listo = cargando ? null : resumenListo(history);
  const [, setVuelta] = useState(0);
  const anterior = useRef(null); // mientras se rehace, lo que ya estaba en pantalla
  useEffect(() => {
    if (cargando || listo || !history.length) return undefined;
    let espera;
    const cuadro = requestAnimationFrame(() => { espera = setTimeout(() => { calcularResumen(history); setVuelta((n) => n + 1); }, 0); });
    return () => { cancelAnimationFrame(cuadro); clearTimeout(espera); };
  }, [history, listo, cargando]);
  if (cargando || !history.length) return null;
  if (listo) anterior.current = listo;
  return anterior.current;
}

// Primera pestaña del diseño nuevo (docs/design/zona8-ahora/PLAN.md, sección 2): lo levantado. Entrenar es del botón central.
// `tapado`: hay algo que va debajo de las hojas (el editor de una sesión); las hojas esperan sin dibujarse.
export default function Portada({ activeBlocks, history, cargando = false, barWeight, barUnit = 'kg', inventory, tapado = false, onOpenSettings, onVerSesiones, onOpenSession, onProgreso }) {
  const resumen = useResumen(history, cargando);
  const [hoja, setHoja] = useState(null); // nombre del levantamiento, 'marcas' o null
  const [bloque, setBloque] = useState(null); // id del bloque con su hoja abierta
  const barra = barUnit === 'kg' ? Number(barWeight) : 20; // la portada habla siempre en kg
  const stock = inventory?.kg;
  const total = resumen?.total;
  const marca = resumen?.marcas[0];
  const abierto = total?.levantamientos.find((l) => l.name === hoja);

  return (
    <div className="mx-auto max-w-[480px] px-[18px] pt-3">
      <header className="flex items-center justify-between min-h-[44px]">
        <h1 className="font-cond font-extrabold text-[23px] tracking-[1.5px]">IRON <span className="text-volt">CMDR</span></h1>
        <button type="button" onClick={onOpenSettings} aria-label="Configuración" title="Configuración" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><Settings size={22} /></button>
      </header>

      {activeBlocks.map((block) => {
        const n = history.filter((s) => Array.isArray(s.blockIds) && s.blockIds.includes(block.id)).length;
        return (
          <button key={block.id} type="button" onClick={() => setBloque(block.id)} data-testid="bloque" className="w-full min-h-[34px] flex items-center gap-[9px] text-left text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: block.color || '#475569' }} />
            <span className="flex-1 min-w-0 truncate">{shortBlockName(block.name)}</span>
            <span className="shrink-0 whitespace-nowrap text-[13px] text-ic-muted">{block.sessionsTarget ? `${n}/${block.sessionsTarget}` : `Sesión ${n}`}</span>
          </button>
        );
      })}

      {!cargando && !history.length && <p className="mt-16 text-center text-ic-muted">Aquí verás tus marcas</p>}

      <div className="portada-reparto" style={{ '--bloques': activeBlocks.length }}>
      {total && (
        <>
          <div className="mt-2 flex items-end gap-3" data-testid="total">
            <span className={`font-cond font-extrabold leading-[0.8] tabular-nums ${total.kg == null ? 'text-[72px] text-ic-faint' : 'text-[104px] max-[359px]:text-[88px]'}`}>{total.kg == null ? '—' : coma(total.kg)}</span>
            <span className="whitespace-nowrap text-[13.5px] max-[359px]:text-[12.5px] leading-snug text-ic-muted">
              <span className="block">kg de total</span>
              {total.estimado != null && <span className="block">{`Estimado actual ${redondo(total.estimado)}`}</span>}
            </span>
          </div>
          {total.levantamientos.map((l, i) => (
            <button key={l.name} type="button" onClick={() => setHoja(l.name)} data-testid="levantamiento" aria-label={`${l.name}: ${l.peso == null ? 'sin dato' : `${coma(l.peso)} kg`}`} className="block w-full" style={{ marginTop: i ? 'calc(10px + var(--aire) * 11 / 44)' : 'calc(20px + var(--aire) * 8 / 44)' }}>
              <BarraCargada peso={l.peso} barra={barra} stock={stock} />
              <span className="mt-1.5 block text-center font-cond font-extrabold text-[14px] leading-[14px] tracking-[1.2px] uppercase text-ic-muted">{l.name}</span>
            </button>
          ))}
        </>
      )}

      {marca && (
        <>
          <button type="button" onClick={() => onOpenSession(marca.sesion)} data-testid="ultima-marca" style={{ marginTop: 'calc(10px + var(--aire) * 14 / 44)' }} className="w-full h-[88px] flex items-center gap-3 rounded-[18px] bg-ic-surface px-3.5 text-left">
            {/* La columna nunca es más angosta que el récord con su RPE: si falta espacio, cede la escalera. */}
            <span className="grow shrink-0 max-w-full">
              <span className={`block text-[11px] font-semibold tracking-[1.4px] ${marca.nueva ? 'text-volt' : 'text-ic-muted'}`}>{marca.nueva ? 'NUEVA MARCA' : 'ÚLTIMA MARCA'}</span>
              <span className="block whitespace-nowrap font-cond font-extrabold text-[32px] leading-tight">{textoMarca(marca)}<Rpe rpe={marca.rpe} /></span>
              <span className="flex w-0 min-w-full gap-1 text-[13px] text-ic-muted">
                <span className="min-w-0 truncate">{marca.label}</span><span className="shrink-0">{`· ${textoAntes(marca)}`}</span>
              </span>
            </span>
            <EscaleraCorta valores={escalera(marca).map((p) => p.valor)} className={marca.nueva ? 'text-volt' : 'text-ic-text'} />
          </button>
          {resumen.marcas.length > 1 && <button type="button" onClick={() => setHoja('marcas')} className="w-full min-h-[40px] text-sm font-semibold text-ic-muted">Ver marcas</button>}
        </>
      )}
      </div>

      {!tapado && abierto && <HojaLevantamiento levantamiento={abierto} barra={barra} stock={stock} onClose={() => setHoja(null)} onOpenSession={onOpenSession} onProgreso={onProgreso} />}
      {!tapado && bloque && <BloqueHoja key={bloque} id={bloque} history={history} onClose={() => setBloque(null)} onVerSesiones={onVerSesiones} />}
      {!tapado && hoja === 'marcas' && resumen && <HojaMarcas marcas={resumen.marcas} onClose={() => setHoja(null)} onOpenSession={onOpenSession} />}
    </div>
  );
}
