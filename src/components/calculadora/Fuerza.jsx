import { useState } from 'react';
import { useAtras } from '../../utils/atras';
import { estimate1RM, calcWorkWeight } from '../../utils/strengthMath';
import { roundToIncrement } from '../../utils/weightUtils';
import { isUnsetRpe } from '../../utils/rpe';
import { coma } from '../../utils/portada';
import { tableReps } from '../session-new/forceTable';
import { Teclado, escribir } from './Teclado';
import { NUMERO } from './comun';

// Fuerza (FUERZA.md): un 1RM, tu serie y las cargas. Sin cálculo propio: estimate1RM y calcWorkWeight, a 2,5.
const REPS = [1, 2, 3, 4, 5, 6, 8, 10];
const RPES = [7, 8, 9];
const MEDIOS = [7.5, 8.5, 9.5];
const CAMPOS = [['kg', 'Kg', /./], ['reps', 'Reps', /^\d{0,2}$/], ['rpe', 'RPE', /^(\d{0,2}|\d{1,2}\.\d?)$/]];
const medio = (v) => Math.round(parseFloat(v) * 2) / 2;
const carga = (oneRM, reps, rpe) => {
  const w = oneRM ? calcWorkWeight(oneRM, reps, rpe) : null;
  return w === null ? null : parseFloat(roundToIncrement(w, 2.5).toFixed(2));
};
const tamano = (texto) => ({ fontSize: `min(clamp(52px, calc(52px + (100dvh - 640px) * 0.31), 96px), calc((min(100vw, 448px) - 80px) / ${(texto.length * 0.5 || 1).toFixed(2)}))` });

// Una carga: se toca si hay dónde armarla (`onCarga`).
function Carga({ w, onCarga, className, children, ...resto }) {
  return onCarga && w != null
    ? <button type="button" onClick={() => onCarga(w)} className={className} {...resto}>{children}</button>
    : <span className={className} {...resto}>{children}</span>;
}

// `valores` {kg, reps, rpe} y `medios` vienen de quien la abre: la pestaña (memoria de la app) o Progreso (solo mientras está abierta).
export function Fuerza({ valores, onValores, medios, onMedios, unit, implemento = null, onCarga = null, redondear = Math.round, capa = 40 }) {
  const [campo, setCampo] = useState(null);
  const [nuevo, setNuevo] = useState(true); // el primer dígito reemplaza lo que había
  useAtras(() => setCampo(null), { capa, activo: campo != null });
  const { kg, reps, rpe } = valores;
  const oneRM = estimate1RM(kg, reps, rpe !== '' ? rpe : null);
  const numero = oneRM ? coma(redondear(oneRM)) : '—';
  // Fuera de la tabla de RPE se calcula como al fallo (Epley): se avisa.
  const alFallo = isUnsetRpe(rpe) ? 'Sin RPE: como al fallo' : parseFloat(rpe) < 6 ? 'RPE menor que 6: como al fallo' : null;

  const regla = CAMPOS.find(([id]) => id === campo)?.[2];
  const poner = (v) => { onValores({ ...valores, [campo]: v }); setNuevo(false); };
  const tecla = (t) => {
    const v = escribir(valores[campo], t, nuevo);
    poner(regla.test(v) ? v : nuevo ? '' : valores[campo]);
  };

  const columnas = medios ? MEDIOS : RPES;
  const alRpe = medio(rpe) >= 6 && medio(rpe) <= 10 ? medio(rpe) : 8;

  return (
    <div data-testid="fuerza" className="flex-1 min-h-0 flex flex-col gap-1 [@media(min-height:700px)]:gap-3">
      <div className="shrink-0 flex flex-col items-center">
        <p data-testid="uno-rm" className={NUMERO} style={tamano(numero)}>{numero}</p>
        <p data-testid="rotulo-1rm" className="text-sm leading-tight text-ic-muted text-center">1RM estimado, {unit}{implemento && ` · ${implemento}`}</p>
        {oneRM && alFallo ? <p className="text-xs leading-tight text-ic-faint">{alFallo}</p> : null}
      </div>

      <div className="shrink-0 grid grid-cols-3 gap-2 px-2">
        {CAMPOS.map(([id, rotulo]) => (
          <button key={id} type="button" aria-pressed={campo === id} aria-label={`${rotulo} ${coma(valores[id]) || 'vacío'}`} data-testid={`campo-${id}`} onClick={() => { setCampo(id); setNuevo(true); }} className="h-[clamp(52px,calc(52px+(100dvh-640px)*0.14),72px)] min-w-0 rounded-2xl bg-ic-surface flex flex-col items-center justify-center">
            <span className="text-[13px] leading-none text-ic-muted">{rotulo}</span>
            <span className={`font-cond font-extrabold text-[28px] leading-none mt-1 tabular-nums ${campo === id ? 'text-volt' : 'text-ic-text'}`}>{coma(valores[id]) || '—'}</span>
          </button>
        ))}
      </div>

      {campo ? (
        <>
          <div data-testid="cinco" className="shrink-0 grid grid-cols-5">
            {tableReps(reps).map((n) => {
              const w = carga(oneRM, n, alRpe);
              return (
                <Carga key={n} w={w} onCarga={onCarga} data-testid="una-de-cinco" className="h-[52px] min-w-0 flex flex-col items-center justify-center">
                  <span className="text-[13px] leading-none text-ic-muted">{n} @{coma(alRpe)}</span>
                  <span className="font-cond font-extrabold text-xl leading-none mt-1.5 tabular-nums">{w == null ? '—' : coma(w)}</span>
                </Carga>
              );
            })}
          </div>
          <div className="mt-1 [@media(min-height:700px)]:mt-4 flex flex-col gap-1">
            <Teclado onTecla={tecla} onBorrar={() => poner(valores[campo].slice(0, -1))} onVaciar={() => poner('')} />
            <button type="button" onClick={() => setCampo(null)} className="shrink-0 h-12 rounded-full bg-volt text-on-volt font-cond font-extrabold text-lg tracking-wider">LISTO</button>
          </div>
        </>
      ) : (
        <div data-testid="tabla" className="flex-1 min-h-0 flex flex-col">
          <button type="button" data-testid="encabezado" onClick={onMedios} aria-label={`Ver RPE ${(medios ? RPES : MEDIOS).map(coma).join(', ')}`} className="shrink-0 h-9 [@media(min-height:700px)]:h-11 grid grid-cols-[2.5rem_1fr_1fr_1fr] items-center text-sm font-semibold text-ic-muted">
            <span />
            {columnas.map((c) => <span key={c}>@{coma(c)}</span>)}
          </button>
          {REPS.map((n) => (
            <div key={n} data-testid="fila-reps" className="flex-1 min-h-[36px] max-h-[46px] grid grid-cols-[2.5rem_1fr_1fr_1fr] items-stretch">
              <span className="self-center pl-1 font-cond font-extrabold text-base text-ic-faint">{n}</span>
              {columnas.map((c) => {
                const w = carga(oneRM, n, c);
                const suya = w != null && Number(reps) === n && medio(rpe) === c; // la serie escrita
                return (
                  <Carga key={c} w={w} onCarga={onCarga} data-testid={`celda-${n}-${c}`} aria-current={suya ? 'true' : undefined} className="min-w-0 flex items-center justify-center">
                    <span className={`h-full max-h-10 w-full max-w-[96px] flex items-center justify-center rounded-full font-cond font-extrabold text-[22px] leading-none tabular-nums ${suya ? 'bg-ic-text text-ic-bg' : 'text-ic-text'}`}>{w == null ? '—' : coma(w)}</span>
                  </Carga>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
