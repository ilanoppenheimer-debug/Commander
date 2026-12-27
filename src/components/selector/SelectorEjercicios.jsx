import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, Heart, ChevronDown, ChevronRight } from 'lucide-react';
import CreateExerciseModal from '../modals/CreateExerciseModal';
import { useConfirm } from '../ui/ConfirmDialog';
import { Musculo } from '../icons/Musculo';
import { useVisibleArea } from '../../hooks/useVisibleArea';
import { useAtras, atrasManda } from '../../utils/atras';
import { plural } from '../../utils/plural';
import { normalizeExerciseName, sameExercise } from '../../utils/exerciseName';
import { defaultImplement, implementsUsed, EQUIPMENT_LABEL_ES } from '../../utils/exerciseVariant';
import { toggleFavorite, isFavorite } from '../../constants/exerciseMetadata';
import {
  GRUPOS, nombresDelSelector, grupoDe, grupoDelSelector, delGrupo, familiasDe, tamanosDe, porFamilia, esFilaSola,
  buscarEjercicios, empiezanPrimero, recientesDe, propiosIguales,
} from '../../utils/selectorEjercicios';

// Selector de ejercicios del diseño nuevo (docs/design/zona9-selector/PLAN.md). Quien lo abre recibe lo mismo que con el viejo:
// onSelect(nombre, implemento). `pickOnly` (importar rutina): solo elegir, no escribe nada.

const TODOS = { id: 'todos', label: 'Todos' };
const etiquetaDe = (implemento) => { const t = EQUIPMENT_LABEL_ES[implemento] ?? implemento; return t ? t[0].toUpperCase() + t.slice(1) : null; };

// Al elegir, el selector se cierra y el segundo toque de un doble toque caería sobre lo que queda debajo: se ignora si llega
// enseguida y en el mismo sitio. `detail` 0 es el teclado, que no tiene segundo toque.
const ignorarSegundoToque = ({ detail, clientX, clientY }) => {
  if (!detail) return;
  const parar = (e) => { if (Math.hypot(e.clientX - clientX, e.clientY - clientY) < 30) { e.preventDefault(); e.stopPropagation(); } };
  window.addEventListener('click', parar, true);
  setTimeout(() => window.removeEventListener('click', parar, true), 350);
};

const Fila = memo(function Fila({ nombre, implemento, grupo, favorito, abierto, sinDibujo, onElegir, onOpciones }) {
  const dibujo = grupoDelSelector(grupo);
  return (
    <div data-testid="ejercicio" className="flex items-center border-b border-ic-line">
      <button type="button" onClick={(e) => onElegir(nombre, e)} className="flex-1 min-w-0 min-h-[60px] py-1.5 flex items-center gap-[13px] text-left">
        {!sinDibujo && <span className="h-12 w-12 shrink-0 rounded-[14px] bg-ic-surface flex items-center justify-center"><Musculo grupo={dibujo} /></span>}
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-[7px]">
            <span className="min-w-0 break-words text-[17px] leading-snug font-medium">{nombre}</span>
            {favorito && <><Heart size={15} fill="currentColor" aria-hidden="true" data-testid="corazon" className="shrink-0 text-ic-muted" /><span className="sr-only">, favorito</span></>}
          </span>
          {implemento && <span className="block text-[13px] text-ic-muted">{implemento}</span>}
          {dibujo && <span className="sr-only">{`, ${GRUPOS.find((g) => g.id === dibujo).label}`}</span>}
        </span>
      </button>
      {onOpciones && (
        <button type="button" aria-label={`Opciones de ${nombre}`} aria-haspopup="menu" aria-expanded={abierto} onClick={(e) => onOpciones(nombre, e.currentTarget)} className="h-11 w-11 -mr-2.5 shrink-0 flex items-center justify-center text-[22px] leading-none text-ic-faint">⋯</button>
      )}
    </div>
  );
});

// Un menú sobre todo lo demás, bajo el botón que lo abre; si ahí no cabe, arriba. Va fuera de la lista, que lo cortaría.
function Menu({ ancla, raiz, area, label, ancho, separacion = 0, onClose, children }) {
  const caja = useRef(null);
  const [lugar, setLugar] = useState({ top: 0, right: 0 });
  useLayoutEffect(() => {
    const a = ancla.getBoundingClientRect();
    const r = raiz.current.getBoundingClientRect();
    const abajo = a.bottom - r.top + separacion;
    const alto = caja.current.scrollHeight;
    const arriba = a.top - r.top - separacion - alto;
    const top = abajo + alto <= r.height - 8 || arriba < 8 ? abajo : arriba;
    // Sin lugar completo en ningún lado se desplaza por dentro, con 160 px a la vista por lo menos.
    const tope = Math.max(8, Math.min(top, r.height - 8 - Math.min(alto, 160)));
    setLugar({ top: tope, right: r.right - a.right, maxHeight: r.height - 8 - tope });
  }, [ancla, raiz, area, separacion]);
  useEffect(() => {
    caja.current?.focus({ preventScroll: true });
    return () => { if (ancla.isConnected) ancla.focus({ preventScroll: true }); };
  }, [ancla]);
  return (
    <>
      <div data-testid="velo" aria-hidden="true" onClick={onClose} className="absolute inset-0" />
      <div ref={caja} tabIndex={-1} role="menu" aria-label={label} style={{ ...lugar, width: ancho }} className="absolute overflow-y-auto overscroll-contain rounded-[20px] bg-ic-line py-1.5 shadow-2xl outline-none">
        {children}
      </div>
    </>
  );
}

const opcion = 'w-full h-[46px] px-4 flex items-center gap-2.5 text-left text-[15.5px]';
const pestana = (activa) => `flex-1 min-w-0 h-[46px] rounded-[14px] px-1.5 flex items-center justify-center gap-1 text-[15px] font-semibold ${activa ? 'bg-ic-text text-ic-bg' : 'bg-ic-surface text-ic-text'}`;

export default function SelectorEjercicios({ onClose, onSelect, customExercises, addCustomExercise, removeCustomExercise, history = [], pickOnly = false }) {
  const [texto, setTexto] = useState('');
  const [elegida, setElegida] = useState(null); // 'recientes' | 'favoritos' | 'grupo'; null: con la que abre
  const [grupo, setGrupo] = useState(TODOS.id);
  const [abiertas, setAbiertas] = useState(() => new Set());
  const [menu, setMenu] = useState(null); // { ancla, nombre }: ⋯ de una fila; { ancla }: los grupos
  const [formulario, setFormulario] = useState(null); // { existingName } o { initialName }
  const [version, setVersion] = useState(0); // la metadata cambió (favorito, familia, grupo)
  const raiz = useRef(null);
  const yaElegido = useRef(false);
  const area = useVisibleArea();
  const confirm = useConfirm();

  const nombres = useMemo(() => nombresDelSelector(customExercises), [customExercises]);
  const recientes = useMemo(() => recientesDe(history, nombres), [history, nombres]);
  const usados = useMemo(() => implementsUsed(history), [history]);
  const familias = useMemo(() => familiasDe(nombres), [nombres, version]);
  const tamanos = useMemo(() => tamanosDe(familias), [familias]);

  const buscado = normalizeExerciseName(texto) ? texto.trim() : '';
  const activa = elegida ?? (recientes.length ? 'recientes' : 'grupo');
  const plana = !!buscado || activa !== 'grupo';
  const lista = useMemo(() => {
    if (buscado) return empiezanPrimero(buscarEjercicios(nombres, familias, buscado), buscado);
    if (activa === 'recientes') return recientes;
    if (activa === 'favoritos') return nombres.filter(isFavorite);
    return grupo === TODOS.id ? nombres : delGrupo(nombres, grupo);
  }, [buscado, activa, grupo, nombres, recientes, familias, version]);
  const grupos = useMemo(() => (plana ? null : porFamilia(lista, familias, tamanos)), [plana, lista, familias, tamanos]);
  const nombreGrupo = GRUPOS.find((g) => g.id === grupo)?.label ?? TODOS.label;

  // Las filas son `memo`: las funciones que reciben no cambian entre dibujos.
  const alElegir = useRef(null);
  alElegir.current = (nombre, e) => {
    if (yaElegido.current) return;
    yaElegido.current = true;
    if (e) ignorarSegundoToque(e);
    onSelect(nombre, defaultImplement(nombre, history));
  };
  const elegir = useRef((nombre, e) => alElegir.current(nombre, e)).current;
  const opciones = useRef((nombre, ancla) => setMenu({ nombre, ancla })).current;
  const cerrarMenu = () => setMenu(null);

  useAtras(onClose, { capa: 200 });
  useAtras(cerrarMenu, { capa: 201, activo: !!menu });
  useEffect(() => {
    raiz.current?.focus({ preventScroll: true });
    const previo = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previo; };
  }, []);
  // Escape sin CloseWatcher: el menú, después el selector, y nunca lo de debajo. Crear, editar y confirmar atienden el suyo.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || atrasManda() || formulario || document.querySelector('[data-testid="confirm-dialog"]')) return;
      e.stopImmediatePropagation();
      if (menu) cerrarMenu(); else onClose();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [menu, formulario, onClose]);

  const eliminar = async (nombre) => {
    cerrarMenu();
    if (!(await confirm({ title: `¿Eliminar ${nombre}?`, message: 'Sale del selector. Las sesiones y las plantillas que lo usan se conservan.', confirmLabel: 'Eliminar', danger: true }))) return;
    for (const n of propiosIguales(nombre, customExercises)) await removeCustomExercise?.(n);
  };
  const favorito = (nombre) => { toggleFavorite(nombre); setVersion((v) => v + 1); cerrarMenu(); };
  const guardar = (nombre, meta) => {
    const editaba = !!formulario.existingName;
    setFormulario(null);
    if (editaba) { setVersion((v) => v + 1); return; }
    if (meta) addCustomExercise?.(nombre); // sin meta: «usar este», uno que ya existe
    elegir(nombre);
  };

  const fila = (nombre, sinDibujo = false) => (
    <Fila
      key={nombre} nombre={nombre} implemento={etiquetaDe(defaultImplement(nombre, history, usados))} grupo={grupoDe(nombre)} favorito={isFavorite(nombre)}
      sinDibujo={sinDibujo} abierto={menu?.nombre === nombre} onElegir={elegir} onOpciones={pickOnly ? null : opciones}
    />
  );
  const familia = (g) => {
    if (esFilaSola(g)) return fila(g.names[0]);
    const abierta = abiertas.has(g.key);
    const Flecha = abierta ? ChevronDown : ChevronRight;
    return (
      <div key={g.key}>
        <button
          type="button" aria-expanded={abierta} data-testid="familia" className="w-full min-h-[60px] py-1.5 flex items-center gap-[13px] border-b border-ic-line text-left"
          onClick={() => setAbiertas((previas) => { const n = new Set(previas); if (!n.delete(g.key)) n.add(g.key); return n; })}
        >
          <span className="h-12 w-12 shrink-0 rounded-[14px] bg-ic-surface flex items-center justify-center"><Musculo grupo={grupoDelSelector(g.group)} /></span>
          <span className="flex-1 min-w-0">
            <span className="block break-words text-[17px] leading-snug font-medium">{g.label}</span>
            <span className="block text-[13px] text-ic-muted">{plural(g.names.length, 'variante')}</span>
          </span>
          <Flecha size={20} className="mr-0.5 shrink-0 text-ic-faint" />
        </button>
        {abierta && <div className="ml-6 border-l-2 border-ic-line pl-[18px]">{g.names.map((n) => fila(n, true))}</div>}
      </div>
    );
  };

  const vacio = buscado ? 'Sin resultados' : activa === 'favoritos' ? 'Sin favoritos' : activa === 'recientes' ? 'Sin recientes' : 'Sin ejercicios';
  const puedeCrear = !pickOnly && buscado && !nombres.some((n) => sameExercise(n, buscado));

  return (
    <>
      {createPortal(
        <div className="fixed inset-0 z-[200] bg-ic-bg">
        {/* Solo la parte visible: con el teclado abierto, los resultados quedan sobre él. */}
        <div ref={raiz} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Elegir ejercicio" data-testid="selector" className="absolute inset-0 text-ic-text outline-none" style={area}>
          <div className="mx-auto h-full w-full max-w-[480px] flex flex-col" style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top, 0px))' }}>
            <div className="shrink-0 px-[18px] pb-2">
              <div className="h-11 flex items-center">
                <h2 className="flex-1 font-cond font-extrabold text-[32px] leading-none">EJERCICIO</h2>
                {!pickOnly && <button type="button" onClick={() => setFormulario({ initialName: '' })} className="h-11 px-3.5 text-[15px] font-semibold text-volt">+ Crear</button>}
                <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={24} /></button>
              </div>
              <label className="mt-2 h-[50px] flex items-center gap-2.5 rounded-2xl bg-ic-surface px-4 text-ic-muted focus-within:outline focus-within:outline-2 focus-within:outline-ic-text">
                <Search size={20} strokeWidth={2.4} aria-hidden="true" className="shrink-0" />
                <input
                  type="text" aria-label="Buscar ejercicio" placeholder="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
                  className="flex-1 min-w-0 h-full bg-transparent text-[17px] text-ic-text placeholder:text-ic-muted outline-none"
                />
              </label>
              {!buscado && (
                <div className="mt-2.5 flex gap-[7px]" role="group" aria-label="Qué ejercicios ver">
                  <button type="button" aria-pressed={activa === 'recientes'} onClick={() => setElegida('recientes')} className={pestana(activa === 'recientes')}>Recientes</button>
                  <button type="button" aria-pressed={activa === 'favoritos'} onClick={() => setElegida('favoritos')} className={pestana(activa === 'favoritos')}>Favoritos</button>
                  <button type="button" aria-pressed={activa === 'grupo'} aria-haspopup="menu" aria-expanded={!!menu && !menu.nombre} onClick={(e) => setMenu({ ancla: e.currentTarget })} className={pestana(activa === 'grupo')}>{nombreGrupo}<ChevronDown size={16} strokeWidth={2.8} aria-hidden="true" className="shrink-0" /></button>
                </div>
              )}
            </div>
            {/* La clave: otra lista empieza desde arriba. */}
            <div key={buscado || `${activa}-${grupo}`} data-testid="lista" className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-[18px]" style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}>
              {grupos ? grupos.map(familia) : lista.map((n) => fila(n))}
              {!lista.length && <p className="pt-10 text-center text-ic-muted">{vacio}</p>}
              {puedeCrear && <button type="button" onClick={() => setFormulario({ initialName: buscado })} className="mt-4 w-full min-h-[56px] rounded-2xl border-[1.5px] border-ic-line px-4 py-2 break-words text-base font-semibold">{`+ Crear «${buscado}»`}</button>}
            </div>
          </div>
          {menu && !menu.nombre && (
            <>
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 bg-black/55" style={{ top: menu.ancla.getBoundingClientRect().bottom - raiz.current.getBoundingClientRect().top + 4 }} />
              <Menu ancla={menu.ancla} raiz={raiz} area={area} label="Grupo muscular" ancho={230} separacion={8} onClose={cerrarMenu}>
                {[TODOS, ...GRUPOS].map((g) => (
                  <button key={g.id} type="button" role="menuitemradio" aria-checked={g.id === grupo} onClick={() => { setGrupo(g.id); setElegida('grupo'); cerrarMenu(); }} className={`w-full h-[54px] flex items-center gap-3.5 px-3.5 text-left text-[16.5px] font-medium ${g.id === grupo ? 'bg-[#3A3F47]' : ''}`}>
                    <span className="w-[38px] shrink-0">{g.id !== TODOS.id && <Musculo grupo={g.id} size={38} />}</span>{g.label}
                  </button>
                ))}
              </Menu>
            </>
          )}
          {menu?.nombre && (
            <Menu ancla={menu.ancla} raiz={raiz} area={area} label={`Opciones de ${menu.nombre}`} ancho={210} onClose={cerrarMenu}>
              <button type="button" role="menuitem" onClick={() => favorito(menu.nombre)} className={opcion}><Heart size={18} aria-hidden="true" fill={isFavorite(menu.nombre) ? 'currentColor' : 'none'} className="shrink-0" />{isFavorite(menu.nombre) ? 'Quitar de favoritos' : 'Favorito'}</button>
              <button type="button" role="menuitem" onClick={() => { setFormulario({ existingName: menu.nombre }); cerrarMenu(); }} className={opcion}>Editar</button>
              {propiosIguales(menu.nombre, customExercises).length > 0 && <button type="button" role="menuitem" onClick={() => eliminar(menu.nombre)} className={`${opcion} text-[#F87171]`}>Eliminar</button>}
            </Menu>
          )}
        </div>
        </div>,
        document.body,
      )}
      {formulario && (
        <CreateExerciseModal
          {...formulario} allExerciseNames={nombres} customExerciseNames={Array.isArray(customExercises) ? customExercises : []}
          onSave={guardar} onClose={() => setFormulario(null)}
        />
      )}
    </>
  );
}
