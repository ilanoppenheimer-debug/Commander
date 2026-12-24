import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, TrendingUp, FileText, X } from 'lucide-react';
import { useSessionActions } from '../../hooks/useSessionActions';
import { SheetFrame } from '../session-new/SheetFrame';
import { typeBadge } from '../session-new/format';
import { SessionExportModal } from './SessionExportModal';
import { UpdateRoutineModal } from '../routineUpdate/UpdateRoutineModal';
import { useConfirm } from '../ui/ConfirmDialog';
import { shortBlockName } from '../routines/rutinasText';
import { cuando, lineaDeSerie, agruparSuperseries } from '../../utils/sessionView';
import { getMeasurement, getCompanion } from '../../constants/exerciseMetadata';
import { EQUIPMENT_LABEL_ES } from '../../utils/exerciseVariant';

// Detalle de una sesión, diseño nuevo (zona 6, H3): pantalla completa sobre la lista (que conserva su posición). Los modales que
// abre (reporte, progreso, plantillas) van encima; `covered` avisa que hay uno abierto desde fuera, para que Escape no cierre los dos.
const PUNTO = { 1: 'bg-int-green', 2: 'bg-int-yellow', 3: 'bg-int-red' };

function Nota({ texto }) {
  const [abierta, setAbierta] = useState(false);
  const Flecha = abierta ? ChevronDown : ChevronRight;
  return (
    <div>
      <button type="button" aria-expanded={abierta} onClick={() => setAbierta((v) => !v)} className="min-h-[40px] flex items-center gap-1 text-[13px] text-ic-muted">Nota <Flecha size={14} aria-hidden="true" /></button>
      {abierta && <p className="pb-1 text-[13px] whitespace-pre-wrap break-words">{texto}</p>}
    </div>
  );
}

function Serie({ set, opciones }) {
  const [abierta, setAbierta] = useState(false);
  const linea = lineaDeSerie(set, opciones);
  const insignia = typeBadge(set?.type);
  const nota = set?.notes?.trim();
  const tono = linea.hecha ? '' : 'text-ic-faint';
  const Fila = nota ? 'button' : 'div';
  return (
    <li className="border-t border-ic-line first:border-t-0" data-testid="serie">
      <Fila {...(nota ? { type: 'button', 'aria-expanded': abierta, onClick: () => setAbierta((v) => !v) } : {})} className={`w-full min-h-[44px] flex items-center gap-3 text-left ${tono}`}>
        <span className="w-6 shrink-0 flex justify-center">
          {insignia && <span data-testid="tipo" className={`w-6 h-6 rounded-[6px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${insignia.cls} ${linea.hecha ? '' : 'opacity-40'}`}>{insignia.label}</span>}
        </span>
        <span className="flex-1 min-w-0 truncate font-cond font-extrabold text-[21px]">{linea.texto}</span>
        {nota && <FileText size={17} className="shrink-0" role="img" aria-label="Con nota" />}
        {linea.dificultad && (
          <span className="shrink-0 flex items-center gap-2 font-cond font-extrabold text-[17px] text-ic-muted">
            <span className={`w-2.5 h-2.5 rounded-full ${PUNTO[linea.dificultad.nivel]}`} />{linea.dificultad.texto}
          </span>
        )}
        {(linea.bpm || linea.rpe) && <span className="shrink-0 font-cond font-extrabold text-[17px] text-ic-muted">{linea.bpm || linea.rpe}</span>}
      </Fila>
      {abierta && nota && <p className="pl-9 pb-2 text-[13px] text-ic-muted whitespace-pre-wrap break-words">{nota}</p>}
    </li>
  );
}

function Ejercicio({ ex, onOpenTrend }) {
  const opciones = { equipment: ex?.equipment ?? null, measurement: getMeasurement(ex?.name), companion: getCompanion(ex?.name) };
  const implemento = ex?.equipment && ex.equipment !== 'bodyweight' ? (EQUIPMENT_LABEL_ES[ex.equipment] || ex.equipment) : null;
  const nombre = ex?.name || 'Ejercicio';
  return (
    <div>
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 font-cond font-extrabold text-[20px] leading-tight uppercase break-words">{nombre}</h3>
        {implemento && <span className="shrink-0 text-[13px] text-ic-muted first-letter:uppercase inline-block">{implemento}</span>}
        <button type="button" onClick={() => onOpenTrend(ex.name, ex.equipment || null)} aria-label={`Progreso de ${nombre}`} className="ml-auto h-11 w-11 -mr-3 shrink-0 flex items-center justify-center text-ic-muted"><TrendingUp size={18} /></button>
      </div>
      {ex?.exerciseNotes?.trim() && <Nota texto={ex.exerciseNotes.trim()} />}
      <ul>{(Array.isArray(ex?.sets) ? ex.sets : []).map((s, i) => <Serie key={s?.id ?? i} set={s} opciones={opciones} />)}</ul>
    </div>
  );
}

function Hoja({ titulo, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <SheetFrame label={titulo} dialogRef={ref} onBackdrop={onClose} onInside={(e) => e.stopPropagation()}>
      <div className="flex shrink-0 items-center gap-3 pb-2 border-b border-ic-line">
        <h2 className="flex-1 min-w-0 truncate font-cond font-extrabold text-[30px] leading-tight uppercase">{titulo}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <div className="min-h-0 overflow-y-auto">{children}</div>
    </SheetFrame>
  );
}
const opcion = 'w-full min-h-[54px] text-left text-base font-semibold border-b border-ic-line last:border-0';

export default function SessionDetailNew({ session, blocksById, barUnit = 'kg', covered = false, onClose, onEdit, onDeleted, onOpenTrend, onGoToRoutines, onError }) {
  const [hoja, setHoja] = useState(null); // 'menu' | 'plantillas'
  const [reporte, setReporte] = useState(false);
  const [actualizar, setActualizar] = useState(false);
  const confirm = useConfirm();
  const raiz = useRef(null);
  const { originRoutine, setOriginRoutine, allRoutines, savingTemplate, deleting, remove, saveAsTemplate } = useSessionActions(session, { onClose, onDeleted, onGoToRoutines, onError });
  const nombre = session.name || 'Entrenamiento Libre';
  const bloque = session.blockIds?.length === 1 ? blocksById?.get(session.blockIds[0]) : null;
  const tapado = covered || !!hoja || actualizar; // el reporte se queda él con el Escape

  useEffect(() => { raiz.current?.focus(); }, []);
  useEffect(() => {
    if (tapado) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('[data-testid="confirm-dialog"]')) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [tapado, onClose]);

  const borrar = async () => {
    setHoja(null);
    if (await confirm({ title: '¿Borrar esta sesión?', message: 'Va a la Papelera 30 días.', confirmLabel: 'Borrar', danger: true })) remove();
  };

  return (
    <div ref={raiz} tabIndex={-1} role="dialog" aria-label={nombre} data-testid="detalle" className="fixed inset-0 z-[80] flex flex-col bg-ic-bg text-ic-text outline-none">
      <div className="mx-auto w-full max-w-[480px] flex-1 min-h-0 flex flex-col px-[18px]" style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
        <div className="flex shrink-0 items-center justify-between pt-1">
          <button type="button" onClick={onClose} aria-label="Volver" className="h-11 w-11 -ml-3 flex items-center justify-center"><ChevronLeft size={26} /></button>
          <button type="button" onClick={() => setHoja('menu')} aria-label="Opciones de la sesión" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-2xl leading-none text-ic-muted">⋯</button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto -mx-[18px] px-[18px] pb-3">
          <h2 className="font-cond font-extrabold text-[32px] leading-none uppercase break-words">{nombre}</h2>
          {bloque && (
            <p className="mt-2 flex items-center gap-2 text-sm text-ic-muted">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: bloque.color || '#475569' }} />{shortBlockName(bloque.name)}
            </p>
          )}
          <p className="mt-1 text-sm text-ic-muted">{cuando(session)}</p>
          {session.workoutNotes?.trim() && <Nota texto={session.workoutNotes.trim()} />}
          {agruparSuperseries(session.exercises).map((g, i) => (
            <section key={i} data-testid="tarjeta" className="mt-3 rounded-2xl bg-ic-surface px-[14px] py-2">
              {g.superserie && <p className="pt-1 text-[11px] font-semibold tracking-[0.12em] text-ic-muted">SUPERSERIE</p>}
              <div className={g.superserie ? 'space-y-3' : undefined}>
                {g.ejercicios.map((ex, j) => <Ejercicio key={ex?.id ?? j} ex={ex} onOpenTrend={onOpenTrend} />)}
              </div>
            </section>
          ))}
        </div>
        <div className="flex shrink-0 gap-2.5 pt-3">
          <button type="button" onClick={() => onEdit(session)} className="h-14 px-7 rounded-full border-[1.5px] border-ic-line text-base font-semibold">Editar</button>
          <button type="button" onClick={() => setReporte(true)} className="h-14 flex-1 min-w-0 rounded-full bg-volt text-on-volt font-cond font-extrabold text-[20px] tracking-[0.08em]">ENVIAR AL COACH</button>
        </div>
      </div>

      {hoja === 'menu' && (
        <Hoja titulo={nombre} onClose={() => setHoja(null)}>
          <button type="button" disabled={savingTemplate} onClick={saveAsTemplate} className={`${opcion} disabled:opacity-50`}>Guardar como plantilla</button>
          {(originRoutine || allRoutines.length > 0) && (
            <button type="button" onClick={() => { if (originRoutine) { setHoja(null); setActualizar(true); } else setHoja('plantillas'); }} className={opcion}>Actualizar plantilla</button>
          )}
          <button type="button" disabled={deleting} onClick={borrar} className={`${opcion} text-[#F87171] disabled:opacity-50`}>Borrar sesión</button>
        </Hoja>
      )}
      {hoja === 'plantillas' && (
        <Hoja titulo="Elegir plantilla" onClose={() => setHoja(null)}>
          {allRoutines.map((r) => (
            <button key={r._id ?? r.id} type="button" onClick={() => { setOriginRoutine(r); setHoja(null); setActualizar(true); }} className={opcion}>{r.name}</button>
          ))}
        </Hoja>
      )}
      {reporte && <SessionExportModal open onClose={() => setReporte(false)} session={session} />}
      {actualizar && originRoutine && (
        <UpdateRoutineModal open onClose={() => setActualizar(false)} routine={originRoutine} session={session} onUpdated={() => setActualizar(false)} barUnit={barUnit} />
      )}
    </div>
  );
}
