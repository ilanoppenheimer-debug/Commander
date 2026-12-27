import { createContext, useContext, useEffect, useState } from 'react';
import { Settings, ChevronRight, ChevronDown, Copy, Play, Check } from 'lucide-react';
import { getSessionTypeBreakdown } from '../../utils/routineImport/contextGenerator';
import { countSessionSets } from '../../utils/sessionStats';
import { plural } from '../../utils/plural';
import { shortBlockName, hace } from './rutinasText';
import { cycleState, copiadoHace } from './copyCycle';
import { useConfirm } from '../ui/ConfirmDialog';
import { useAtras, atrasManda } from '../../utils/atras';

// Pestaña «Rutinas» del diseño nuevo (zona 4; docs/design/zona4-rutinas/PLAN.md). Como la vieja (RoutinesTab), sin estado propio: el
// acordeón, el menú y la edición de nombre viven en App y las acciones también. Sin «Editar» ni «+ Nueva» (EDITOR.md).

// El ícono del mockup: portapapeles con una flecha que entra.
const Pegar = ({ size, strokeWidth }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 4H6v17h12V4h-3M9 2.5h6v3.5H9zM12 10v7M9 14l3 3 3-3" />
  </svg>
);

// En la hoja INICIAR el fondo ya es ic-surface: ahí las tarjetas y los renglones van en ic-bg, y el círculo del ícono en ic-surface.
const EnHoja = createContext(false);
const usePiel = () => {
  const hoja = useContext(EnHoja);
  return { tarjeta: hoja ? 'bg-ic-bg' : 'bg-ic-surface', circulo: hoja ? 'bg-ic-surface' : 'bg-ic-bg', renglon: hoja ? ' bg-ic-bg' : '', anillo: hoja ? ' bg-ic-surface' : '' };
};

const Triangulo = ({ className = '' }) => (
  <span className={`h-[42px] w-[42px] shrink-0 rounded-full border-[1.5px] border-ic-line flex items-center justify-center${className}`}><Play size={14} fill="currentColor" /></span>
);

const Tarjeta = ({ titulo, detalle, icon: Icon, volt, ...props }) => {
  const piel = usePiel();
  return (
  <button type="button" {...props} className={`w-full h-20 rounded-[20px] flex items-center gap-3 pl-[18px] pr-4 text-left ${volt ? 'bg-volt text-on-volt' : `${piel.tarjeta} text-ic-text`}`}>
    <span className="flex-1 min-w-0">
      <span className="block truncate font-cond font-extrabold text-[30px] leading-none">{titulo}</span>
      <span className="sr-only">{detalle}</span>
    </span>
    <span className={`h-[54px] w-[54px] shrink-0 rounded-full ${volt ? 'bg-ic-bg' : piel.circulo} flex items-center justify-center ${volt ? 'text-volt' : 'text-ic-text'}`}><Icon size={26} strokeWidth={2.4} /></span>
  </button>
  );
};

// El reloj de la pantalla: «Hace 2 min» y las 24 h avanzan solas, también al volver de la app del Coach.
function useReloj() {
  const [, setN] = useState(0);
  useEffect(() => {
    const tick = () => setN((n) => n + 1);
    const id = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return Date.now();
}

// Con una rutina lista (zona 5) las otras acciones pasan a filas con borde: el único volt es la lista.
const Renglon = ({ titulo, icon: Icon, triangulo, ...props }) => {
  const piel = usePiel();
  return (
  <button type="button" {...props} className={`w-full h-[62px] rounded-[18px] border-[1.5px] border-ic-line flex items-center gap-3 pl-[18px] pr-2.5 text-left${piel.renglon}`}>
    <span className="flex-1 min-w-0 truncate font-cond font-extrabold text-[22px]">{titulo}</span>
    {triangulo ? <Triangulo className={piel.anillo} /> : <span className={`h-[42px] w-[42px] shrink-0 rounded-full border-[1.5px] border-ic-line flex items-center justify-center${piel.anillo}`}><Icon size={18} strokeWidth={2.4} /></span>}
  </button>
  );
};

const RenglonCopiado = ({ hace: cuando, onCopy, onVer }) => {
  const piel = usePiel();
  return (
  <div className={`relative w-full h-[62px] rounded-[18px] border-[1.5px] border-ic-line flex items-center gap-3 pl-[18px] pr-2.5${piel.renglon}`} data-testid="copiado">
    <button type="button" aria-label="Copiar de nuevo" onClick={onCopy} className="absolute inset-0 rounded-[18px]" />
    <span className="relative flex-1 min-w-0 pointer-events-none">
      <span className="block truncate font-cond font-extrabold text-[22px] leading-none text-ic-muted">CONTEXTO COPIADO</span>
      <span className="flex items-center gap-1 mt-0.5 text-xs text-ic-muted">
        {cuando} ·
        <button type="button" onClick={onVer} className="pointer-events-auto -my-3 min-h-[44px] min-w-[44px] px-1 underline text-ic-text">Ver</button>
      </span>
    </span>
    <span className={`relative h-[42px] w-[42px] shrink-0 rounded-full border-[1.5px] border-ic-line flex items-center justify-center text-volt pointer-events-none${piel.anillo}`}><Check size={18} strokeWidth={2.4} /></span>
  </div>
  );
};

const Lista = ({ ready, busy, onStart, onDiscard }) => (
  <div>
    <button type="button" onClick={onStart} disabled={busy} aria-busy={busy || undefined} data-testid="lista-para-despues" className="w-full h-20 rounded-[20px] bg-volt text-on-volt flex items-center gap-3 pl-[18px] pr-4 text-left">
      <span className="flex-1 min-w-0">
        <span className="block truncate font-cond font-extrabold text-[30px] leading-none uppercase">{ready.name}</span>
        <span className="block mt-1 text-[13px] font-medium">{busy ? 'INICIANDO…' : `Lista · ${plural(ready.count, 'ejercicio')}`}</span>
      </span>
      <span className="h-[54px] w-[54px] shrink-0 rounded-full bg-ic-bg text-volt flex items-center justify-center"><Play size={22} fill="currentColor" /></span>
    </button>
    <div className="flex justify-end">
      <button type="button" onClick={onDiscard} disabled={busy} className="min-h-[44px] px-1.5 text-sm font-semibold text-ic-muted">Descartar</button>
    </div>
  </div>
);

// Con el contexto copiado: tocar la tarjeta copia de nuevo; «Ver» abre el texto.
const Copiado = ({ hace: cuando, onCopy, onVer }) => {
  const piel = usePiel();
  return (
  <div className={`relative w-full h-20 rounded-[20px] ${piel.tarjeta} flex items-center gap-3 pl-[18px] pr-4`} data-testid="copiado">
    <button type="button" aria-label="Copiar de nuevo" onClick={onCopy} className="absolute inset-0 rounded-[20px]" />
    <span className="relative flex-1 min-w-0 pointer-events-none">
      <span className="block truncate font-cond font-extrabold text-[30px] leading-none text-ic-muted">CONTEXTO COPIADO</span>
      <span className="flex items-center gap-1 mt-[5px] text-[13px] font-medium text-ic-muted">
        {cuando} ·
        <button type="button" onClick={onVer} className="pointer-events-auto -my-3 min-h-[44px] min-w-[44px] px-1 underline text-ic-text">Ver</button>
      </span>
    </span>
    <span className={`relative h-[54px] w-[54px] shrink-0 rounded-full ${piel.circulo} flex items-center justify-center text-volt pointer-events-none`}><Check size={26} strokeWidth={2.4} /></span>
  </div>
  );
};

const item = 'w-full min-h-[44px] px-4 text-left text-sm';

// Dentro del menú INICIAR, lo que se abre se trae a la vista (estable: corre solo al aparecer).
const aLaVista = (el) => { if (el?.closest('[data-desplaza]')) el.scrollIntoView?.({ block: 'nearest' }); };

function Fila({ routine, rowKey, editingTemplateId, setEditingTemplateId, editingTemplateName, setEditingTemplateName, menuUp, setMenuUp,
  onStartRoutine, onStartEditName, onSaveName, onToggleArchive, onRequestDelete, sinInicio = false }) {
  const key = rowKey(routine);
  const menu = editingTemplateId === `menu-${key}`;
  const editing = editingTemplateId === key;
  const nombre = routine.name || 'Plantilla sin nombre';

  useEffect(() => {
    if (!menu && !editing) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda()) setEditingTemplateId(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menu, editing]);

  const confirm = useConfirm();
  // «Atrás»: cierra el menú o deja de renombrar; si el nombre cambió, pregunta.
  useAtras(async () => {
    if (editing && (editingTemplateName || '') !== (routine.name || '') && !(await confirm({ title: '¿Descartar los cambios?', message: 'La plantilla conserva su nombre.', confirmLabel: 'Descartar', danger: true }))) return;
    setEditingTemplateId(null);
  }, { capa: 50, activo: menu || editing });

  if (editing) {
    return (
      <li className="flex items-center gap-2 h-[58px] border-b border-ic-line">
        <input
          autoFocus aria-label="Nombre de la plantilla" value={editingTemplateName} onChange={(e) => setEditingTemplateName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onSaveName(e, routine); }}
          className="flex-1 min-w-0 h-11 rounded-xl bg-ic-surface border-[1.5px] border-ic-line px-3 text-lg text-ic-text outline-none"
        />
        <button type="button" aria-label="Guardar nombre" onClick={(e) => onSaveName(e, routine)} className="h-11 w-11 shrink-0 rounded-full bg-ic-line flex items-center justify-center"><Check size={18} /></button>
      </li>
    );
  }

  return (
    <li className="relative flex items-center gap-2 h-[58px] border-b border-ic-line" data-testid="plantilla">
      <span className="flex-1 min-w-0 truncate font-cond font-extrabold text-2xl uppercase">{nombre}</span>
      <span className="shrink-0 text-[13px] text-ic-muted">{hace(routine.lastPerformed)}</span>
      <button
        type="button" aria-label={`Opciones de ${nombre}`} aria-expanded={menu}
        onClick={(e) => {
          // Lugar libre bajo el botón = hasta la barra de navegación; el menú mide ~140 px.
          // Dentro del menú INICIAR el límite es la tarjeta, que se desplaza: hacia arriba solo si arriba cabe.
          const caja = e.currentTarget.closest('[data-desplaza]')?.getBoundingClientRect();
          const boton = e.currentTarget.getBoundingClientRect();
          const navH = document.querySelector('nav')?.offsetHeight || 56;
          setMenuUp(caja ? caja.bottom - boton.bottom < 150 && boton.top - caja.top >= 150 : window.innerHeight - navH - boton.bottom < 150);
          setEditingTemplateId(menu ? null : `menu-${key}`);
        }}
        className="h-11 w-9 shrink-0 flex items-center justify-center text-xl leading-none text-ic-faint"
      >⋯</button>
      {!sinInicio && <button type="button" aria-label={`Iniciar ${nombre}`} onClick={() => onStartRoutine(routine)} className="shrink-0"><Triangulo /></button>}
      {menu && (
        <>
          <div className="fixed inset-0 z-40" data-testid="menu-fondo" onClick={() => setEditingTemplateId(null)} />
          <div role="menu" ref={aLaVista} className={`absolute right-[46px] ${menuUp ? 'bottom-12' : 'top-12'} z-50 w-[180px] rounded-xl bg-ic-line py-1 shadow-2xl`}>
            <button type="button" role="menuitem" className={item} onClick={(e) => onStartEditName(e, routine)}>Cambiar nombre</button>
            <button type="button" role="menuitem" className={item} onClick={(e) => { onToggleArchive(e, routine); setEditingTemplateId(null); }}>{routine.archived ? 'Desarchivar' : 'Archivar'}</button>
            <button type="button" role="menuitem" className={`${item} text-[#F87171]`} onClick={() => { onRequestDelete(routine._id); setEditingTemplateId(null); }}>Borrar</button>
          </div>
        </>
      )}
    </li>
  );
}

// Las acciones para entrenar y las Plantillas: las usan esta pestaña y la hoja INICIAR (zona 8).
export function Acciones({ history, copiedAt, copying, onCopyContext, onViewContext, pasting, onOpenImport, onStartFreestyle, ready, readyBusy, onStartReady, onDiscardReady, enCurso = null, onVolver, enHoja = false }) {
  const now = useReloj();
  const { copied, volt } = cycleState({ copiedAt, history, now });
  const copiar = (marcado) => copying
    ? <Tarjeta titulo="COPIANDO…" detalle="Un momento" icon={Copy} volt={marcado} disabled aria-busy="true" />
    : copied
      ? <Copiado hace={copiadoHace(copiedAt, now)} onCopy={onCopyContext} onVer={onViewContext} />
      : <Tarjeta titulo="COPIAR CONTEXTO" detalle="Para pedir la próxima rutina" icon={Copy} volt={marcado} onClick={onCopyContext} />;

  // Con una sesión en curso no se puede iniciar otra: en su lugar, volver a ella.
  if (enCurso !== null) {
    return (
      <div className="mt-4 space-y-2.5">
        <button type="button" onClick={onVolver} data-testid="sesion-en-curso" className="w-full min-h-[80px] rounded-[20px] bg-volt text-on-volt flex items-center gap-3 pl-[18px] pr-4 py-3 text-left">
          <span className="flex-1 min-w-0">
            <span className="block text-xs font-semibold tracking-[1.6px]">SESIÓN EN CURSO</span>
            <span className="block truncate font-cond font-extrabold text-[30px] leading-tight uppercase">{enCurso}</span>
            <span className="sr-only">Volver</span>
          </span>
          <span className="h-[54px] w-[54px] shrink-0 rounded-full bg-ic-bg text-volt flex items-center justify-center"><ChevronRight size={28} strokeWidth={2.4} /></span>
        </button>
        {copiar(false)}
      </div>
    );
  }

  return (
    <EnHoja.Provider value={enHoja}>
      {ready ? (
        <div className="mt-4">
          <Lista ready={ready} busy={readyBusy} onStart={onStartReady} onDiscard={onDiscardReady} />
          <div className="space-y-2">
            {copying
              ? <Renglon titulo="COPIANDO…" icon={Copy} disabled aria-busy="true" />
              : copied
                ? <RenglonCopiado hace={copiadoHace(copiedAt, now)} onCopy={onCopyContext} onVer={onViewContext} />
                : <Renglon titulo="COPIAR CONTEXTO" icon={Copy} onClick={onCopyContext} />}
            <Renglon titulo="PEGAR OTRA RUTINA" icon={Pegar} disabled={pasting || readyBusy} aria-busy={pasting || undefined} onClick={onOpenImport} />
            <Renglon titulo="ENTRENAMIENTO LIBRE" triangulo onClick={onStartFreestyle} />
          </div>
        </div>
      ) : (
      <div className="mt-4 space-y-2.5">
        {copiar(volt === 'copiar')}
        <Tarjeta titulo="PEGAR RUTINA" detalle="La que te mandó el Coach" icon={Pegar} volt={volt === 'pegar'} disabled={pasting} aria-busy={pasting || undefined} onClick={onOpenImport} />
        <button type="button" onClick={onStartFreestyle} className="w-full h-[62px] rounded-[18px] border-[1.5px] border-ic-line flex items-center pl-[18px] pr-2.5 text-left">
          <span className="flex-1 font-cond font-extrabold text-[22px]">ENTRENAMIENTO LIBRE</span><Triangulo />
        </button>
      </div>
      )}
    </EnHoja.Provider>
  );
}

export function Plantillas({ activeRoutines, archivedRoutines, templatesExpanded, setTemplatesExpanded, showArchivedTemplates, setShowArchivedTemplates, ...fila }) {
  const sinActivas = activeRoutines.length === 0;
  const filas = (lista) => <ul>{lista.map((r) => <Fila key={fila.rowKey(r)} routine={r} {...fila} />)}</ul>;
  if (sinActivas && archivedRoutines.length === 0) return null;
  return (
        <section className="mt-3.5 pb-4">
          <button type="button" aria-expanded={templatesExpanded} onClick={() => setTemplatesExpanded((v) => !v)} className="w-full h-[52px] flex items-center border-y border-ic-line text-left text-[14.5px] font-semibold text-ic-muted">
            <span className="flex-1">Plantillas ({activeRoutines.length})</span>
            {templatesExpanded ? <ChevronDown size={18} className="text-ic-faint" /> : <ChevronRight size={18} className="text-ic-faint" />}
          </button>
          {templatesExpanded && (sinActivas ? <div className="text-ic-muted">{filas(archivedRoutines)}</div> : (
            <>
              {filas(activeRoutines)}
              {archivedRoutines.length > 0 && (
                <>
                  <div className="flex justify-end">
                    <button type="button" aria-expanded={showArchivedTemplates} onClick={() => setShowArchivedTemplates((v) => !v)} className="min-h-[44px] text-[13px] font-semibold text-ic-faint">Archivadas ({archivedRoutines.length})</button>
                  </div>
                  {showArchivedTemplates && <div className="text-ic-muted">{filas(archivedRoutines)}</div>}
                </>
              )}
            </>
          ))}
        </section>
  );
}

export default function RoutinesNew({
  activeBlocks, history, activeRoutines, archivedRoutines,
  templatesExpanded, setTemplatesExpanded, showArchivedTemplates, setShowArchivedTemplates,
  onOpenSettings, onOpenBlockReport, copiedAt, copying, onCopyContext, onViewContext, pasting, onOpenImport, onStartFreestyle, onOpenSession,
  ready, readyBusy, onStartReady, onDiscardReady, enCurso = null, onVolver,
  ...fila
}) {
  const last = history[0];
  const series = last ? countSessionSets(last) : 0;
  const meta = last ? [hace(last.completedAt), last.durationSec > 0 ? `${Math.round(last.durationSec / 60)} min` : null, series > 0 ? plural(series, 'serie') : null].filter(Boolean).join(' · ') : '';

  return (
    <div className="mx-auto max-w-[480px] px-[18px] pt-3">
      <header className="flex items-center justify-between min-h-[44px]">
        <h1 className="font-cond font-extrabold text-[23px] tracking-[1.5px]">IRON <span className="text-volt">CMDR</span></h1>
        <button type="button" onClick={onOpenSettings} aria-label="Configuración" title="Configuración" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><Settings size={22} /></button>
      </header>

      {activeBlocks.map((block) => {
        const n = history.filter((s) => Array.isArray(s.blockIds) && s.blockIds.includes(block.id)).length;
        const tipos = getSessionTypeBreakdown(block.id, history);
        return (
          <button key={block.id} type="button" onClick={() => onOpenBlockReport(block)} data-testid="bloque" className="mt-3 w-full min-h-[44px] text-left">
            <span className="flex items-center gap-[9px] text-sm">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: block.color || '#475569' }} />
              <span className="flex-1 min-w-0 flex items-baseline gap-1">
                <span className="min-w-0 truncate">{shortBlockName(block.name)}</span>
                <span className="shrink-0 whitespace-nowrap">· {block.sessionsTarget ? `${n}/${block.sessionsTarget}` : `sesión ${n}`}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-ic-faint" />
            </span>
            {tipos.length > 0 && <span className="block mt-1 ml-[19px] text-[13px] text-ic-muted">{tipos.map((t) => `${t.label} ${t.count}`).join(' · ')}</span>}
          </button>
        );
      })}

      <Acciones
        history={history} copiedAt={copiedAt} copying={copying} onCopyContext={onCopyContext} onViewContext={onViewContext}
        pasting={pasting} onOpenImport={onOpenImport} onStartFreestyle={onStartFreestyle}
        ready={ready} readyBusy={readyBusy} onStartReady={onStartReady} onDiscardReady={onDiscardReady}
        enCurso={enCurso} onVolver={onVolver}
      />

      {last && (
        <section className="mt-5">
          <h2 className="text-xs font-semibold tracking-[1.6px] text-ic-muted">ÚLTIMA SESIÓN</h2>
          <button type="button" onClick={() => onOpenSession(last)} data-testid="ultima" className="w-full min-h-[44px] flex items-center gap-2 text-left">
            <span className="flex-1 min-w-0 truncate font-cond font-extrabold text-[21px] uppercase">{last.name || 'Sin nombre'}</span>
            <span className="shrink-0 text-[13px] text-ic-muted">{meta}</span>
            <ChevronRight size={18} className="shrink-0 text-ic-faint" />
          </button>
        </section>
      )}

      <Plantillas
        activeRoutines={activeRoutines} archivedRoutines={archivedRoutines}
        templatesExpanded={templatesExpanded} setTemplatesExpanded={setTemplatesExpanded}
        showArchivedTemplates={showArchivedTemplates} setShowArchivedTemplates={setShowArchivedTemplates}
        {...fila} sinInicio={enCurso !== null}
      />
    </div>
  );
}
