import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ListFilter, X } from 'lucide-react';
import ProgresoNew from './ProgresoNew';
import { SheetFrame } from '../session-new/SheetFrame';
import { BloquesPantalla } from '../blocks/BloquesPantalla';
import { TOQUE_DE_BARRA } from '../../utils/toqueDeBarra';
import { shortBlockName } from '../routines/rutinasText';
import { SIN_FILTROS, PERIODOS, ORDENES, filtrarSesiones, agrupar, fechaFila, nombresDeEjercicios, favoritosDe1RM } from '../../utils/historyView';
import { getTracked1RM, hasAnyTracked1RMSelection, getExerciseMeta } from '../../constants/exerciseMetadata';
import { isComparable1RMEquipment } from '../../constants/gymConstants';
import { plural } from '../../utils/plural';
import { useAtras, atrasManda } from '../../utils/atras';

// Historial del diseño nuevo (zona 6, H2): sesiones agrupadas, buscador y hoja «Filtrar». El modo, la búsqueda y los filtros viven
// en App (sobreviven al cambio de pestaña); el detalle es un modal encima, así la lista conserva su posición.
const chip = (on) => `min-h-[44px] px-[17px] rounded-full border-[1.5px] text-sm font-semibold ${on ? 'bg-ic-text text-ic-bg border-ic-text' : 'border-ic-line text-ic-muted'}`;
const rotulo = 'text-[11px] font-semibold tracking-[0.12em] uppercase text-ic-muted';

function Chips({ titulo, opciones, valor, onPick, children }) {
  return (
    <section className="mt-4" role="group" aria-label={titulo}>
      <h3 className={rotulo}>{titulo}</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {opciones.map(([id, label]) => <button key={id} type="button" aria-pressed={valor === id} onClick={() => onPick(id)} className={chip(valor === id)}>{label}</button>)}
        {children}
      </div>
    </section>
  );
}

function HojaFiltrar({ history, search, filtros, activeBlockIds, onApply, onClose }) {
  const [borrador, setBorrador] = useState(filtros);
  const [todos, setTodos] = useState(false);
  const ref = useRef(null);
  const nombres = useMemo(() => nombresDeEjercicios(history), [history]);
  const favoritos = useMemo(() => favoritosDe1RM(history, {
    tracked: getTracked1RM, hasSelection: hasAnyTracked1RMSelection(),
    comparable: (ex) => isComparable1RMEquipment(ex.equipment || getExerciseMeta(ex.name)?.equipment || null),
  }), [history]);
  const quedan = useMemo(() => filtrarSesiones(history, { search, ...borrador }, { activeBlockIds }).length, [history, search, borrador, activeBlockIds]);
  useAtras(onClose, { capa: 200 });
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda()) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const cambiar = (cambio) => setBorrador((b) => ({ ...b, ...cambio }));
  // El elegido desde la lista completa queda a la vista aunque no sea favorito.
  const aMano = borrador.exercise && !favoritos.includes(borrador.exercise) ? [...favoritos, borrador.exercise] : favoritos;
  return (
    <SheetFrame label="Filtrar" dialogRef={ref} onBackdrop={onClose} onInside={(e) => e.stopPropagation()}>
      <div className="flex shrink-0 items-center gap-3">
        <h2 className="flex-1 font-cond font-extrabold text-[30px] leading-none uppercase">Filtrar</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <div className="min-h-0 overflow-y-auto pb-1">
        <Chips titulo="Ejercicio" opciones={[['', 'Todos'], ...aMano.map((n) => [n, n])]} valor={borrador.exercise} onPick={(exercise) => cambiar({ exercise })}>
          <button type="button" aria-expanded={todos} onClick={() => setTodos((v) => !v)} className={chip(false)}>Otros {todos ? '▴' : '▾'}</button>
        </Chips>
        {todos && (
          <ul className="mt-2 max-h-56 overflow-y-auto rounded-xl bg-ic-bg" aria-label="Todos los ejercicios">
            {nombres.map((n) => (
              <li key={n}><button type="button" onClick={() => { cambiar({ exercise: n }); setTodos(false); }} className="w-full min-h-[44px] px-4 text-left text-sm border-b border-ic-line">{n}</button></li>
            ))}
          </ul>
        )}
        <Chips titulo="Período" opciones={PERIODOS.filter(([id]) => id !== 'block' || activeBlockIds.length > 0)} valor={borrador.period} onPick={(period) => cambiar({ period })} />
        <Chips titulo="Orden" opciones={ORDENES} valor={borrador.sort} onPick={(sort) => cambiar({ sort })} />
      </div>
      <button type="button" disabled={quedan === 0} onClick={() => onApply(borrador)} className={`mt-4 h-14 shrink-0 rounded-full font-cond font-extrabold text-[21px] tracking-[0.08em] uppercase ${quedan ? 'bg-volt text-on-volt' : 'bg-ic-line text-ic-faint'}`}>
        {quedan ? `Ver ${plural(quedan, 'sesión')}` : 'Sin sesiones'}
      </button>
    </SheetFrame>
  );
}

function Fila({ session, color, onOpen }) {
  const [dia, fecha] = fechaFila(session.completedAt);
  return (
    <li className="border-b border-ic-line" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 58px' }}>
      <button type="button" onClick={() => onOpen(session)} data-testid="sesion" className="w-full h-[58px] flex items-center gap-3 text-left">
        <span className="w-[50px] shrink-0 font-cond font-extrabold text-[14px] leading-[1.25] text-ic-muted"><span className="block">{dia}</span><span className="block whitespace-nowrap">{fecha}</span></span>
        <span className="w-2.5 shrink-0">{color && <span data-testid="fase" className="block h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: color }} />}</span>
        <span className="flex-1 min-w-0 truncate font-cond font-extrabold text-[24px] uppercase">{session.name || 'Entrenamiento Libre'}</span>
        {session.durationSec > 0 && <span className="shrink-0 font-cond font-extrabold text-[14px] text-ic-muted">{Math.round(session.durationSec / 60)} min</span>}
      </button>
    </li>
  );
}

export default function HistoryNew({ history, blocksById, activeBlockIds, mode, search, setSearch, filtros, setFiltros, onOpenSession, onOpenSettings, onStartTraining, progreso, setProgreso, onAviso, barUnit }) {
  const [hoja, setHoja] = useState(false);
  const [bloques, setBloques] = useState(false);
  // La lista deja la barra a la vista: tocar una pestaña la cierra.
  useEffect(() => {
    const cerrar = () => setBloques(false);
    window.addEventListener(TOQUE_DE_BARRA, cerrar);
    return () => window.removeEventListener(TOQUE_DE_BARRA, cerrar);
  }, []);
  const sesiones = useMemo(() => filtrarSesiones(history, { search, ...filtros }, { activeBlockIds }), [history, search, filtros, activeBlockIds]);
  const grupos = useMemo(() => agrupar(sesiones), [sesiones]);
  const periodo = filtros.period === 'block' && activeBlockIds.length === 0 ? 'all' : filtros.period;
  const aplicados = [
    filtros.block ? shortBlockName(blocksById.get(filtros.block)?.name) || 'Bloque' : null,
    filtros.exercise || null,
    periodo !== 'all' ? PERIODOS.find(([id]) => id === periodo)?.[1] : null,
    filtros.sort !== 'newest' ? ORDENES.find(([id]) => id === filtros.sort)?.[1] : null,
  ].filter(Boolean);
  // El color de la fase: solo si la sesión es de un bloque (con dos, elegir uno sería inventar).
  const color = (s) => (s.blockIds?.length === 1 ? blocksById.get(s.blockIds[0])?.color : undefined);

  // Historial y Progreso tienen cada uno su pestaña en la barra: aquí solo va el título, con su botón a la derecha.
  const cabecera = (accion = null) => (
    <div className="flex min-h-[28px] items-center justify-between gap-2">
      <h1 className="font-cond font-extrabold text-[32px] leading-none uppercase">{mode === 'stats' ? 'Progreso' : 'Historial'}</h1>
      {accion}
    </div>
  );

  const verSesiones = (id) => { setSearch(''); setFiltros({ ...SIN_FILTROS, block: id }); setBloques(false); };
  const aBloques = (
    <button type="button" onClick={() => setBloques(true)} className="-my-2 -mr-2 min-h-[44px] min-w-[44px] px-2 text-[15px] font-semibold text-ic-muted">Bloques</button>
  );

  return (
    <div className="mx-auto max-w-[480px] px-[18px] pt-4">
      {mode === 'stats' ? (
        <ProgresoNew history={history} barUnit={barUnit} cabecera={cabecera} vista={progreso} setVista={setProgreso} onOpenSession={onOpenSession} onAviso={onAviso} />
      ) : cabecera(aBloques)}

      {mode === 'stats' ? null : history.length === 0 ? (
        <div className="py-16 space-y-3 text-center">
          <p className="text-sm text-ic-muted">Sin sesiones registradas.</p>
          <p className="text-xs text-ic-faint">Importa tu historial de Strong o inicia una sesión.</p>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={onOpenSettings} className="min-h-[44px] px-4 rounded-full border-[1.5px] border-ic-line text-sm font-semibold">Importar Strong</button>
            <button type="button" onClick={onStartTraining} className="min-h-[44px] px-5 rounded-full bg-volt text-on-volt text-sm font-bold">Iniciar</button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-2.5 flex gap-2">
            <label className="flex-1 min-w-0 h-[46px] flex items-center gap-2.5 rounded-xl bg-ic-surface px-3.5">
              <Search size={17} className="shrink-0 text-ic-faint" aria-hidden="true" />
              <input type="search" aria-label="Buscar" placeholder="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} className="min-w-0 flex-1 bg-transparent text-[15px] text-ic-text placeholder:text-ic-faint outline-none" />
            </label>
            <button type="button" onClick={() => setHoja(true)} aria-label={aplicados.length ? 'Filtrar (con filtros)' : 'Filtrar'} className={`relative h-[46px] w-[46px] shrink-0 rounded-xl bg-ic-surface flex items-center justify-center ${aplicados.length ? 'text-volt' : 'text-ic-text'}`}>
              <ListFilter size={20} />
              {aplicados.length > 0 && <span data-testid="punto" className="absolute right-2 top-2 h-2 w-2 rounded-full bg-volt" />}
            </button>
          </div>
          {aplicados.length > 0 && (
            <p data-testid="aplicados" className="mt-1 flex items-center gap-2 text-[13px] text-ic-muted">
              <span className="flex-1 min-w-0 truncate">{aplicados.join(' · ')}</span>
              <button type="button" onClick={() => setFiltros(SIN_FILTROS)} className="shrink-0 min-h-[36px] font-semibold text-ic-text">Limpiar</button>
            </p>
          )}
          {sesiones.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-ic-muted">Ninguna sesión coincide.</p>
              <button type="button" onClick={() => { setFiltros(SIN_FILTROS); setSearch(''); }} className="mt-2 min-h-[44px] px-4 text-sm font-semibold">Limpiar</button>
            </div>
          ) : grupos.map((g, i) => (
            <section key={`${g.titulo}-${i}`} aria-label={g.titulo}>
              <h2 className={`${rotulo} mt-5`}>{g.titulo}</h2>
              <ul>{g.sesiones.map((s) => <Fila key={s._id ?? s.historyId} session={s} color={color(s)} onOpen={onOpenSession} />)}</ul>
            </section>
          ))}
        </>
      )}
      {bloques && <BloquesPantalla blocksById={blocksById} history={history} onClose={() => setBloques(false)} onVerSesiones={verSesiones} />}
      {hoja && <HojaFiltrar history={history} search={search} filtros={{ ...filtros, period: periodo }} activeBlockIds={activeBlockIds} onApply={(f) => { setFiltros(f); setHoja(false); }} onClose={() => setHoja(false)} />}
    </div>
  );
}
