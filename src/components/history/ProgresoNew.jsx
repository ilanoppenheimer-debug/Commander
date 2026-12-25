import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search, Share, Star, X } from 'lucide-react';
import { SheetFrame } from '../session-new/SheetFrame';
import { CurvaProgreso } from './CurvaProgreso';
import { CalculadoraSobre } from './CalculadoraSobre';
import * as P from '../../utils/progresoData';
import { lineaDeSerie } from '../../utils/sessionView';
import { REFERENCE_LABEL } from '../../utils/trendData';
import { sendExerciseToCoach, SEND_TO_COACH_MESSAGES } from '../../utils/exerciseHistoryLines';
import { getCompanion } from '../../constants/exerciseMetadata';
import { useAtras, atrasManda } from '../../utils/atras';

// Pestaña Progreso, diseño nuevo (zona 7, P2). Muestra datos, no los interpreta. Lo único que escribe son las estrellas.
export const PROGRESO_INICIAL = { key: null, periodo: '3m', lista: 'recientes', cuantas: 20 };
const PUNTO = { 1: 'bg-int-green', 2: 'bg-int-yellow', 3: 'bg-int-red' };
const chip = (on) => `min-h-[40px] max-w-full px-[17px] py-1 rounded-full border-[1.5px] text-sm font-semibold break-words ${on ? 'bg-ic-text text-ic-bg border-ic-text' : 'border-ic-line text-ic-muted'}`;
const subrayado = (on) => `min-h-[40px] text-sm font-semibold border-b-2 ${on ? 'text-ic-text border-ic-text' : 'text-ic-muted border-transparent'}`;

function HojaEjercicios({ entradas, fijadas, onPick, onStar, onClose }) {
  const [texto, setTexto] = useState('');
  const ref = useRef(null);
  useAtras(onClose, { capa: 200 });
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda()) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const vistas = P.buscar(entradas, texto);
  return (
    <SheetFrame label="Ejercicios" dialogRef={ref} alto="h-[calc(100dvh-5rem)]" onBackdrop={onClose} onInside={(e) => e.stopPropagation()}>
      <div className="flex shrink-0 items-center gap-3">
        <h2 className="flex-1 font-cond font-extrabold text-[30px] leading-none uppercase">Ejercicios</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <label className="mt-2 flex h-[46px] shrink-0 items-center gap-2.5 rounded-xl bg-ic-bg px-3.5">
        <Search size={17} className="shrink-0 text-ic-faint" aria-hidden="true" />
        <input type="search" aria-label="Buscar ejercicio" placeholder="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)} className="min-w-0 flex-1 bg-transparent text-[15px] text-ic-text placeholder:text-ic-faint outline-none" />
      </label>
      <ul className="min-h-0 flex-1 overflow-y-auto" aria-label="Todos los ejercicios">
        {vistas.map((e) => {
          const fija = fijadas.has(e.key);
          return (
            <li key={e.key} className="flex items-center gap-1 border-b border-ic-line">
              <button type="button" onClick={() => onPick(e.key)} className="flex-1 min-w-0 min-h-[50px] flex items-center gap-3 text-left">
                <span className="flex-1 min-w-0 truncate text-[15px]">{e.label}</span>
                <span className="shrink-0 text-[13px] text-ic-muted">{e.count}</span>
              </button>
              <button type="button" aria-pressed={fija} aria-label={`${fija ? 'Quitar de fijados' : 'Fijar'}: ${e.name}`} onClick={() => onStar(e.name)} className={`h-11 w-11 -mr-2.5 shrink-0 flex items-center justify-center ${fija ? 'text-ic-text' : 'text-ic-faint'}`}>
                <Star size={19} fill={fija ? 'currentColor' : 'none'} />
              </button>
            </li>
          );
        })}
        {vistas.length === 0 && <li className="py-8 text-center text-sm text-ic-muted">Ningún ejercicio coincide.</li>}
      </ul>
    </SheetFrame>
  );
}

function Fila({ fila, entrada, onOpen }) {
  let cuerpo; let derecha = null;
  if (entrada.kind === 'tiempo') {
    const linea = lineaDeSerie(fila.mejor, { measurement: 'time', companion: getCompanion(entrada.name) });
    cuerpo = (
      <>
        <span>{linea.texto}</span>
        {linea.dificultad && <span className="ml-2 inline-flex items-center gap-1.5 text-[16px] text-ic-muted"><span className={`h-2.5 w-2.5 rounded-full ${PUNTO[linea.dificultad.nivel]}`} />{linea.dificultad.texto}</span>}
        {linea.bpm && <span className="ml-2 text-[16px] text-ic-muted">{linea.bpm}</span>}
      </>
    );
  } else {
    const conEstimado = entrada.kind === 'comparable' || entrada.kind === 'reference';
    const rpe = conEstimado ? Number(fila.mejor.rpe) || null : fila.rpe;
    cuerpo = (
      <>
        <span>{conEstimado ? P.textoSerie(fila.mejor, entrada.implemento) : P.textoSeries(fila.series, entrada.implemento)}</span>
        {rpe && <span className="ml-2 text-[16px] text-ic-muted">@{String(rpe).replace('.', ',')}</span>}
      </>
    );
    if (conEstimado && fila.est != null) derecha = P.redondo(fila.est);
  }
  return (
    <li className="border-b border-ic-line" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 50px' }}>
      <button type="button" data-testid="fila" onClick={() => onOpen(fila.sesion)} className="w-full min-h-[50px] py-2 flex items-center gap-3 text-left">
        <span className="w-[68px] shrink-0 text-[13px] text-ic-muted">{P.fechaCorta(fila.t)}</span>
        <span className="flex-1 min-w-0 font-cond font-extrabold text-[21px] leading-tight break-words">{cuerpo}</span>
        {derecha && <span className="shrink-0 font-cond font-extrabold text-[19px] text-ic-muted">{derecha}</span>}
      </button>
    </li>
  );
}

// En la pestaña, `cabecera` pone el título y las pestañas y van las fichas. Encima del detalle, `fijo` deja un solo ejercicio,
// sin fichas, y `marco` pone la pantalla con «volver».
export default function ProgresoNew({ history, barUnit = 'kg', cabecera, marco, fijo = null, vista, setVista, onOpenSession, onAviso }) {
  const [hoja, setHoja] = useState(false);
  const [calculadora, setCalculadora] = useState(false);
  const [estrellas, setEstrellas] = useState(0); // las marcas viven en localStorage: esto vuelve a leerlas
  const entradas = useMemo(() => P.ejercicios(history), [history]);
  const fijadas = useMemo(() => P.fijados(history, entradas), [history, entradas, estrellas]);
  const actual = fijo ? P.entradaDe(entradas, fijo)
    : entradas.find((e) => e.key === vista.key) || fijadas[0] || entradas[0] || null;
  const chips = actual && !fijadas.some((e) => e.key === actual.key) ? [...fijadas, actual] : fijadas;
  const clavesFijadas = useMemo(() => new Set(fijadas.map((e) => e.key)), [fijadas]);
  const cambiar = (c) => setVista((v) => ({ ...v, ...c }));
  const elegir = (key) => { cambiar({ key, cuantas: PROGRESO_INICIAL.cuantas }); setHoja(false); };

  const conCurva = actual?.kind === 'comparable' || actual?.kind === 'reference';
  const puntos = useMemo(() => (actual ? P.curva(history, actual) : []), [history, actual?.key]);
  const numero = useMemo(() => (actual?.kind === 'comparable' ? P.numeroDelCoach(history, actual) : null), [history, actual?.key]);
  const filas = useMemo(() => (actual ? P.filas(history, actual, puntos) : []), [history, actual?.key, puntos]);
  const mejor = P.mejorPunto(puntos);
  const visibles = P.enPeriodo(puntos, vista.periodo);
  const lista = vista.lista === 'mejores' && actual ? P.mejores(filas, actual) : filas.slice(0, vista.cuantas);

  const enviar = async () => {
    const msg = SEND_TO_COACH_MESSAGES[await sendExerciseToCoach(actual.name, history, actual.equipment)];
    if (msg) onAviso(msg[0], msg[1]);
  };

  const accion = actual && (
    <button type="button" onClick={enviar} aria-label="Enviar al Coach" className={`h-11 w-11 -mr-2.5 flex items-center justify-center ${fijo ? '' : '-my-2'}`}><Share size={21} /></button>
  );

  const contenido = (
    <>
      {cabecera?.(accion)}
      {!actual ? (
        <p className="py-16 text-center text-sm text-ic-muted">Faltan sesiones para ver tu progreso.</p>
      ) : (
        <>
          {fijo ? <h2 className="font-cond font-extrabold text-[32px] leading-none uppercase break-words">{actual.label}</h2> : (
            <div role="group" aria-label="Ejercicio" className="mt-3 flex flex-wrap gap-2">
              {chips.map((e) => <button key={e.key} type="button" aria-pressed={e.key === actual.key} onClick={() => elegir(e.key)} className={chip(e.key === actual.key)}>{e.label}</button>)}
              <button type="button" onClick={() => setHoja(true)} className={chip(false)}>Otros ▾</button>
            </div>
          )}

          {actual.kind === 'comparable' && (numero == null ? (
            <p className="mt-4 flex items-baseline gap-3 text-ic-muted">
              <span data-testid="numero" className="font-cond font-extrabold text-[40px] leading-none">—</span>
              <span className="text-sm font-semibold">1RM estimado</span>
            </p>
          ) : (
            <button type="button" onClick={() => setCalculadora(true)} aria-label={`Calcular series de trabajo con ${P.redondo(numero)}`} className="mt-4 flex w-full items-end gap-2 text-left active:opacity-60">
              <span data-testid="numero" className="font-cond font-extrabold text-[88px] leading-[0.85] tabular-nums">{P.redondo(numero)}</span>
              <span className="min-w-0 text-sm font-semibold leading-tight text-ic-muted">1RM estimado</span>
              <ChevronRight size={28} aria-hidden="true" className="ml-auto shrink-0 self-center text-ic-muted" />
            </button>
          ))}
          {actual.kind === 'reference' && <p className="mt-4 text-sm font-semibold text-ic-muted">{REFERENCE_LABEL}</p>}

          {conCurva && (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-x-4">
                <p data-testid="mejor" className="mr-auto text-[13px] text-ic-muted">{mejor && <>Mejor <strong className="text-ic-text">{P.redondo(mejor.est1RM)}</strong> · {P.fechaCorta(mejor.date.getTime())}</>}</p>
                <div role="group" aria-label="Período" className="flex gap-4">
                  {P.PERIODOS_CURVA.map(([id, rotulo]) => <button key={id} type="button" aria-pressed={vista.periodo === id} onClick={() => cambiar({ periodo: id })} className={subrayado(vista.periodo === id)}>{rotulo}</button>)}
                </div>
              </div>
              {visibles.length === 0
                ? <p className="py-12 text-center text-sm text-ic-muted">Sin series en este período</p>
                : <CurvaProgreso key={`${actual.key}-${vista.periodo}`} puntos={visibles} />}
            </>
          )}

          <div role="group" aria-label="Sesiones" className="mt-3 flex gap-5">
            {[['recientes', 'Recientes'], ['mejores', 'Mejores']].map(([id, rotulo]) => <button key={id} type="button" aria-pressed={vista.lista === id} onClick={() => cambiar({ lista: id })} className={subrayado(vista.lista === id)}>{rotulo}</button>)}
          </div>
          <ul className="pb-4">
            {lista.map((f) => <Fila key={f.sesion._id ?? f.sesion.historyId ?? f.t} fila={f} entrada={actual} onOpen={onOpenSession} />)}
          </ul>
          {vista.lista === 'recientes' && filas.length > vista.cuantas && (
            <button type="button" onClick={() => cambiar({ cuantas: vista.cuantas + PROGRESO_INICIAL.cuantas })} className="mb-4 h-12 w-full text-sm font-semibold text-ic-muted">Ver más</button>
          )}
        </>
      )}
      {calculadora && <CalculadoraSobre history={history} barUnit={barUnit} ejercicio={actual} onClose={() => setCalculadora(false)} />}
      {hoja && (
        <HojaEjercicios entradas={entradas} fijadas={clavesFijadas} onPick={elegir} onClose={() => setHoja(false)}
          onStar={(name) => {
            // Lo que se está mirando se queda, aunque cambie cuál es el primero fijado.
            cambiar({ key: actual?.key ?? null });
            P.alternarEstrella(history, name); setEstrellas((n) => n + 1);
          }}
        />
      )}
    </>
  );
  return marco ? marco(accion, contenido) : contenido;
}
