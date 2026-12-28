import { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import { activateBlock, pauseBlock, resumeBlock, completeBlock, previewBlockClose, previewBlockDelete, smartDeleteBlock, cloneBlock } from '../../db/blocks';
import { generateBlockReport } from '../../utils/blockReport';
import { conteoLargo, fechasDeBloque, rangosDeBloque } from '../../utils/bloquesVista';
import { plural } from '../../utils/plural';
import { useAtras, atrasManda } from '../../utils/atras';
import { shortBlockName } from '../routines/rutinasText';
import { SheetFrame } from '../session-new/SheetFrame';
import { Hoja, opcion } from '../history/Hoja';
import { ReportSheet } from '../history/ReportSheet';
import { useConfirm } from '../ui/ConfirmDialog';
import { BloqueForm } from './BloqueForm';

// La hoja de un bloque (docs/design/zona11-bloques/PLAN.md §4). Se abre desde la lista y desde «Ahora». Abrirla no escribe
// nada: las acciones llaman a las funciones de db/blocks.js, con las confirmaciones de siempre.
const CONFIRMA = 'z-[220]';

// El texto del reporte: el mismo de BlockReportModal (mismas tablas, misma función). Solo vale para el bloque y el historial
// con los que se generó: mientras no coincidan, no hay texto que copiar.
function useReporte(block, history) {
  const [hecho, setHecho] = useState(null); // { block, history, texto | error }
  useEffect(() => {
    if (!block) return undefined;
    let vigente = true;
    Promise.all([db.history.toArray(), db.blocks.toArray()])
      .then(([sesiones, bloques]) => { if (vigente) setHecho({ block, history, texto: generateBlockReport(block, sesiones, bloques) }); })
      .catch(() => { if (vigente) setHecho({ block, history, error: 'Error al cargar el historial.' }); });
    return () => { vigente = false; };
  }, [block, history]);
  return hecho && hecho.block === block && hecho.history === history ? hecho : null;
}

export function BloqueHoja({ id, history, onClose, onVerSesiones }) {
  // Lectura viva: pausar, editar o completar se ven sin recargar, esté el bloque activo o no.
  const block = useLiveQuery(() => db.blocks.get(id), [id]);
  if (!block || block.id !== id) return null;
  return <Contenido block={block} history={history} onClose={onClose} onVerSesiones={onVerSesiones} />;
}

function Contenido({ block, history, onClose, onVerSesiones }) {
  const confirm = useConfirm();
  const ref = useRef(null);
  const [menu, setMenu] = useState(false);
  const [borrado, setBorrado] = useState(null); // 'archive' | 'trash', de previewBlockDelete
  const [abierto, setAbierto] = useState(null); // { texto, original, falloCopia }
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(null); // 'este' o el borrador recién repetido
  const ocupado = useRef(false);
  const encima = useRef(false);
  encima.current = menu || !!abierto || !!editando;
  const sesiones = history.filter((s) => Array.isArray(s.blockIds) && s.blockIds.includes(block.id)).length;
  const reporte = useReporte(sesiones > 0 ? block : null, history);
  const listo = !!reporte?.texto;

  useAtras(onClose, { capa: 200 });
  useEffect(() => {
    ref.current?.focus();
    // Con «⋯» o el reporte abiertos, Escape es de ellos.
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda() && !encima.current) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    if (!copiado) return undefined;
    const t = setTimeout(() => setCopiado(false), 2000);
    return () => clearTimeout(t);
  }, [copiado]);

  const escribir = async (texto) => {
    try { await navigator.clipboard.writeText(texto); setCopiado(true); return true; } catch { return false; }
  };
  const copiar = async () => {
    if (!listo) return;
    if (!(await escribir(reporte.texto))) setAbierto({ texto: reporte.texto, original: reporte.texto, falloCopia: true });
  };

  const abrirMenu = () => {
    setBorrado(null); setError(''); setMenu(true);
    previewBlockDelete(block.id).then(({ action }) => setBorrado(action)).catch(() => {});
  };

  const hacer = async (accion) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setError('');
    try { await accion(); } catch (e) { setError(e.message || 'No se pudo hacer el cambio.'); } finally { ocupado.current = false; }
  };
  const cambiar = (fn) => { setMenu(false); hacer(() => fn(block.id)); };

  const completar = () => { setMenu(false); hacer(async () => {
    const { templates } = await previewBlockClose(block.id);
    const hay = templates.length > 0;
    const ok = await confirm({
      title: '¿Completar el bloque?',
      message: hay ? `Se archivan ${plural(templates.length, 'plantilla')}. Puedes desarchivarlas.` : '',
      items: hay ? templates.map((t) => t.name) : null,
      confirmLabel: hay ? 'Completar y archivar' : 'Completar',
      capa: CONFIRMA,
    });
    if (ok) await completeBlock(block.id);
  }); };

  const repetir = () => { setMenu(false); hacer(async () => {
    if (!(await confirm({
      title: '¿Crear un bloque nuevo?', message: `«${block.name}»: crea un borrador con los mismos parámetros. El original no cambia.`,
      confirmLabel: 'Crear bloque', capa: CONFIRMA,
    }))) return;
    const copia = await cloneBlock(block.id);
    if (copia) setEditando(copia);
  }); };

  const quitar = () => { setMenu(false); hacer(async () => {
    const { action, routines } = await previewBlockDelete(block.id);
    const archive = action === 'archive';
    const ok = await confirm({
      title: archive ? '¿Archivar el bloque?' : '¿Mover el bloque a la Papelera?',
      message: archive
        ? 'Tiene sesiones registradas: se archiva y no se borra nada.'
        : `Puedes recuperarlo 30 días.${routines.length ? ' Estas plantillas lo usan y quedan sin bloque:' : ''}`,
      items: !archive && routines.length ? routines : null,
      confirmLabel: archive ? 'Archivar' : 'Mover a la Papelera',
      danger: !archive,
      capa: CONFIRMA,
    });
    if (!ok) return;
    await smartDeleteBlock(block.id);
    onClose();
  }); };

  const nombre = shortBlockName(block.name);
  const meta = [conteoLargo(block, sesiones), fechasDeBloque(block)].filter(Boolean).join(' · ');
  const rangos = rangosDeBloque(block);
  const estado = block.status;
  // Un archivado con sesiones ya está archivado: «Archivar» no haría nada.
  const hayQuitar = borrado && !(estado === 'archived' && borrado === 'archive');
  const acciones = [
    sesiones > 0 && ['Ver reporte', () => { setMenu(false); if (listo) setAbierto({ texto: reporte.texto, original: reporte.texto }); }, !listo],
    ['Editar', () => { setMenu(false); setEditando('este'); }],
    estado === 'draft' && ['Activar', () => cambiar(activateBlock)],
    estado === 'active' && ['Pausar', () => cambiar(pauseBlock)],
    estado === 'paused' && ['Reanudar', () => cambiar(resumeBlock)],
    (estado === 'active' || estado === 'paused') && ['Completar', completar],
    ['Repetir bloque', repetir],
    hayQuitar && [borrado === 'archive' ? 'Archivar' : 'Borrar', quitar],
  ].filter(Boolean);

  return (
    <>
      <SheetFrame label={nombre} dialogRef={ref} testid="hoja-bloque" onBackdrop={(e) => { e.stopPropagation(); onClose(); }} onInside={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-start gap-3">
          <span className="mt-2.5 h-3 w-3 shrink-0 rounded-[2px]" style={{ backgroundColor: block.color || '#475569' }} />
          <h2 className="min-w-0 flex-1 font-cond font-extrabold text-[30px] leading-none uppercase break-words pt-1">{nombre}</h2>
          <button type="button" onClick={abrirMenu} aria-label="Opciones del bloque" className="h-11 w-11 shrink-0 flex items-center justify-center text-2xl leading-none text-ic-muted">⋯</button>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="h-11 w-11 -ml-3 -mr-2.5 shrink-0 flex items-center justify-center text-ic-muted"><X size={22} /></button>
        </div>
        <div className="min-h-0 overflow-y-auto">
          <p className="mt-2 text-sm text-ic-muted">{meta}</p>
          {rangos && <p className="mt-1 text-sm text-ic-muted">{rangos}</p>}
          {(error || reporte?.error) && <p role="alert" className="mt-2 text-[13.5px] text-int-yellow">{error || reporte.error}</p>}
          {sesiones > 0 && (
            <>
              <button type="button" onClick={copiar} disabled={!listo} className="mt-4 h-14 w-full flex items-center justify-center gap-2 rounded-[28px] bg-volt text-on-volt font-cond font-extrabold text-2xl tracking-[0.08em] disabled:opacity-40">
                {copiado ? <><Check size={20} strokeWidth={3} />COPIADO</> : 'COPIAR REPORTE'}
              </button>
              <button type="button" onClick={() => onVerSesiones(block.id)} className="mt-2 w-full min-h-[48px] flex items-center text-left text-base font-semibold">
                <span className="flex-1">Ver sus sesiones</span><ChevronRight size={18} className="text-ic-faint" />
              </button>
            </>
          )}
        </div>
      </SheetFrame>
      {menu && (
        <Hoja titulo={nombre} onClose={() => setMenu(false)}>
          {acciones.map(([rotulo, accion, inactiva]) => <button key={rotulo} type="button" onClick={accion} disabled={inactiva} className={`${opcion} disabled:opacity-40`}>{rotulo}</button>)}
        </Hoja>
      )}
      {editando && (
        // De un bloque repetido se vuelve a donde se estaba antes de su hoja: el borrador ya está en la lista.
        <BloqueForm block={editando === 'este' ? block : editando} sesiones={editando === 'este' ? sesiones : 0} onClose={() => { setEditando(null); if (editando !== 'este') onClose(); }} />
      )}
      {abierto && (
        <ReportSheet
          textLabel="Reporte de bloque" text={abierto.texto} onText={(texto) => setAbierto((a) => ({ ...a, texto }))}
          edited={abierto.texto !== abierto.original} loading={false} copied={copiado} copyFailed={abierto.falloCopia}
          onCopy={async () => { const ok = await escribir(abierto.texto); setAbierto((a) => a && { ...a, falloCopia: !ok }); }}
          canShare={false} onClose={() => { setAbierto(null); setCopiado(false); }}
        />
      )}
    </>
  );
}
