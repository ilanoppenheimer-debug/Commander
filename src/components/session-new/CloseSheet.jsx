import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, AlertCircle, Check, Pencil, Share } from 'lucide-react';
import { SessionExportModal } from '../history/SessionExportModal';
import { useDismissWhenDone } from '../../hooks/useDriveRetry';
import { getSessionById } from '../../db/repository';
import { bestSet } from '../../utils/bestSet';
import { closeIdsFor, countUnsavedSets, pruneUnperformedExercises } from '../../utils/sessionCompletion';
import { findActiveByName } from '../../utils/routineNaming';
import { originRow } from '../../utils/originRoutine';
import { planRoutineUpdate } from '../../utils/routineUpdate';
import { DURATION_ALARM_THRESHOLD_SEC } from '../../constants/sessionConstants';
import { clock, setLine } from './format';

// Hoja de cierre: «Antes de guardar» y, si el guardado terminó bien, «Guardada» (zona 3; docs/design/zona3-cierre/PLAN.md). Cambia cómo se ve el cierre, no lo que se guarda: llama a
// onSave con los mismos argumentos que el modal del diseño viejo. La monta App, para que no se desmonte con la vista de la sesión: al
// guardar, `session` pasa a null y el resumen sale de la copia tomada antes (`foto`).
// Sin arrastre ni «atrás» de Android: van en un frente aparte para todas las hojas.

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaCorta = (d) => `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// «150 × 5 @8», «12 reps», «PC+10 × 8»; de tiempo, «0:45».
const linea = (set, equipment) => (parseFloat(set.seconds) > 0 && !(parseFloat(set.reps) > 0) ? clock(set.seconds) : setLine(set, equipment));

const Aviso = ({ icon: Icon = AlertTriangle, tono = 'text-int-yellow', children, accion, onAccion, disabled }) => (
  <div className="mt-3 flex items-center gap-2 text-[13.5px] text-ic-muted">
    <Icon size={17} className={`shrink-0 ${tono}`} />
    <span className="flex-1 min-w-0">{children}</span>
    {accion && <button type="button" disabled={disabled} onClick={onAccion} className="min-h-[44px] -my-3 px-1 font-semibold text-ic-text disabled:opacity-40">{accion}</button>}
  </div>
);

const Volt = ({ children, ...props }) => (
  <button type="button" {...props} className="mt-3 h-14 w-full shrink-0 rounded-[28px] bg-volt text-on-volt font-cond font-extrabold text-2xl tracking-[0.08em] disabled:opacity-40">{children}</button>
);
const borde = 'h-[46px] rounded-[23px] border-[1.5px] text-sm font-semibold disabled:opacity-40';

export function CloseSheet({ session, routines = [], onSave, onDiscard, onClose, driveOffer = false, drive, onDriveDone }) {
  const ultima = useRef(session); // al guardar, `session` pasa a null antes de que llegue el resultado: la hoja sigue con la última
  if (session) ultima.current = session;
  const actual = ultima.current;
  const exercises = actual?.exercises ?? [];
  const row = originRow(routines, actual?.routineId);
  const origin = row && !row.archived ? row : null;
  const defaultName = origin ? actual.name : actual?.name || 'Entrenamiento Libre';

  const [name, setName] = useState(defaultName);
  const [draft, setDraft] = useState(null); // nombre en edición (null = no se está editando)
  const [menu, setMenu] = useState(false);
  const [plantilla, setPlantilla] = useState(null); // null | 'origen' | 'nueva' | { fusion: id }
  const [detalle, setDetalle] = useState(false);
  const [duracion, setDuracion] = useState(null); // lo elegido para una duración inusual
  const [panel, setPanel] = useState(null); // null | 'corregir' (desde la línea) | 'guardar' (GUARDAR sin haber elegido)
  const [minutos, setMinutos] = useState('');
  const [confirmar, setConfirmar] = useState(null); // confirmación de descarte: { escrita }
  const [saving, setSaving] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [foto, setFoto] = useState(null); // el resumen tomado justo antes de guardar
  const [guardada, setGuardada] = useState(null); // { sesion, sinTipo } cuando el guardado terminó bien
  const [reporte, setReporte] = useState(false);
  const pregunta = useRef(null);
  useDismissWhenDone(drive?.phase, onDriveDone);
  // Si la sesión desaparece sin haber guardado desde acá (descartada, p. ej.), la hoja no tiene qué mostrar.
  useEffect(() => { if (!session && !foto) onClose(); });
  // La pregunta de GUARDAR se lleva a la vista aunque la lista esté desplazada.
  useEffect(() => { if (panel === 'guardar') pregunta.current?.scrollIntoView?.({ block: 'nearest' }); }, [panel]);
  const busy = useRef(false);
  const ref = useRef(null);

  const kept = pruneUnperformedExercises(exercises);
  const series = kept.reduce((n, e) => n + e.sets.length, 0);
  const vacia = kept.length === 0;
  const sinGuardar = countUnsavedSets(exercises);
  const total = new Map(exercises.filter(Boolean).map((e) => [e.id, Array.isArray(e.sets) ? e.sets.length : 0]));
  const abierta = actual?.startTime ? Math.round((Date.now() - new Date(actual.startTime).getTime()) / 1000) : null;
  const larga = abierta != null && abierta > DURATION_ALARM_THRESHOLD_SEC;
  const minReal = abierta == null ? null : Math.round(abierta / 60);
  const elegida = larga ? duracion : null;
  const minutosDe = (choice) => (choice?.modo === 'corregir' ? choice.minutos : choice?.modo === 'sin' ? null : minReal);
  // Lo que muestran los cuadros y la lista.
  const resumir = (choice) => ({
    nombre: name, min: minutosDe(larga ? choice : null), series, ejercicios: kept.length,
    filas: kept.map((ex, i) => {
      const best = bestSet(ex);
      const hechas = ex.sets.length;
      const habia = total.get(ex.id) ?? hechas;
      return { key: ex.id || i, nombre: ex.name, mejor: best ? linea(best, ex.equipment) : '—', cuenta: hechas < habia ? `${hechas} de ${habia}` : hechas };
    }),
  });
  const vista = foto ?? resumir(elegida);

  const conflicto = !origin && plantilla === 'nueva' ? findActiveByName(name, routines) : null;
  const fusion = plantilla?.fusion ? routines.find((r) => (r.id ?? r.routineId) === plantilla.fusion) : null;
  const destino = plantilla === 'origen' ? origin : fusion;
  const templateChoice = origin
    ? (plantilla === 'origen' ? { updateRoutineId: origin.id ?? origin.routineId } : false)
    : fusion ? { updateRoutineId: fusion.id ?? fusion.routineId } : plantilla === 'nueva';
  const cambios = useMemo(() => (destino ? planRoutineUpdate(destino, { exercises }).changes : []), [destino, exercises]);

  // Escape cierra solo lo de más arriba: mientras guarda, nada (el diálogo de bloques, encima, tiene el suyo).
  const escape = useRef(null);
  escape.current = () => {
    if (saving) return;
    if (reporte) setReporte(false);
    else if (confirmar) setConfirmar(null);
    else if (menu) setMenu(false);
    else if (panel) setPanel(null);
    else if (draft !== null) setDraft(null);
    else onClose();
  };
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') escape.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);

  const confirmName = () => { setName(draft.trim() || defaultName); setDraft(null); };

  const guardar = async (conDuracion = duracion) => {
    if (busy.current || conflicto) return;
    if (larga && !conDuracion) { setPanel('guardar'); return; } // nunca se guarda en silencio una duración sospechosa
    busy.current = true;
    setSaving(true); setFallo(false); setMenu(false); setPanel(null);
    setFoto(resumir(conDuracion));
    const result = await onSave(name, exercises, templateChoice, { duracion: conDuracion });
    busy.current = false;
    setSaving(false);
    if (result?.estado === 'guardada') { setGuardada({ sesion: result.sesion, sinTipo: result.sinTipo || 0 }); return; }
    setFoto(null);
    if (result?.estado === 'fallo') setFallo(true);
    else if (result?.motivo === 'duracion') setPanel('guardar');
  };

  const elegirDuracion = (choice) => {
    const desde = panel;
    setDuracion(choice); setPanel(null); setMinutos('');
    if (desde === 'guardar') guardar(choice);
  };

  // Antes de descartar se mira si la fila ya quedó en el Historial (un guardado que falló a mitad): descartar no la borra.
  // Esa lectura es asíncrona: mientras tanto no se puede guardar (si no, el descarte podría confirmarse con el guardado en curso).
  const descartar = async () => {
    if (busy.current) return;
    busy.current = true;
    const { historyId } = closeIdsFor(actual);
    const escrita = !!(await getSessionById(historyId).catch(() => null));
    busy.current = false;
    if (!escrita && series === 0) { onDiscard(); return; }
    setMenu(false); setPanel(null); setConfirmar({ escrita });
  };

  const textoDuracion = !elegida || elegida.modo === 'dejar' ? `${minReal} min: ¿quedó abierta?`
    : elegida.modo === 'sin' ? 'Se guarda sin duración' : `Se guarda con ${elegida.minutos} min`;
  const parsed = parseInt(minutos, 10);

  if (!session && !foto) return null;

  const cuadros = [[vista.min ?? '—', 'min'], [vista.series, 'series'], [vista.ejercicios, vista.ejercicios === 1 ? 'ejercicio' : 'ejercicios']];
  const tiles = (
    <div className="grid grid-cols-3 gap-2 mt-3 shrink-0">
      {cuadros.map(([n, label]) => (
        <div key={label} className="rounded-xl bg-ic-bg px-3 py-2.5">
          <div className="font-cond font-extrabold text-[32px] leading-none tabular-nums">{n}</div>
          <div className="text-xs text-ic-muted">{label}</div>
        </div>
      ))}
    </div>
  );
  const lista = (
    <ul className="mt-2">
      {vista.filas.map((f) => (
        <li key={f.key} className="flex items-center gap-3 min-h-[42px] border-b border-ic-line last:border-0 font-cond font-extrabold text-lg">
          <span className="flex-1 min-w-0 truncate uppercase">{f.nombre}</span>
          <span className="shrink-0 whitespace-nowrap text-ic-muted tabular-nums">{f.mejor}</span>
          <span className="shrink-0 whitespace-nowrap text-ic-faint tabular-nums">{f.cuenta}</span>
        </li>
      ))}
    </ul>
  );
  const marco = (etiqueta, contenido) => createPortal(
    <div className="fixed inset-0 z-[200] bg-black/70 flex items-end justify-center" onClick={() => { if (!saving) onClose(); }} data-testid="close-sheet-backdrop">
      <div
        ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={etiqueta}
        className="relative w-full max-w-[480px] max-h-[calc(100dvh-2.5rem)] flex flex-col rounded-t-3xl bg-ic-surface text-ic-text px-[18px] pt-3 outline-none"
        style={{ paddingBottom: 'calc(1.125rem + env(safe-area-inset-bottom, 0px))' }}
        onClick={(e) => { e.stopPropagation(); setMenu(false); }}
      >
        <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-ic-line" />
        {contenido}
      </div>
    </div>,
    document.body,
  );

  if (guardada) {
    const { phase, error } = drive ?? {};
    return (
      <>
        {marco('Sesión guardada', (
          <>
            <div className="flex items-center gap-2 shrink-0 min-h-[44px]">
              <h2 className="min-w-0 truncate font-cond font-extrabold text-[32px] leading-none uppercase">{vista.nombre}</h2>
              <span role="status" className="ml-auto shrink-0 flex items-center gap-1.5 text-sm font-semibold text-volt"><Check size={18} strokeWidth={3} />Guardada</span>
            </div>
            {tiles}
            <div className="flex-1 min-h-0 overflow-y-auto">
              {driveOffer && phase === 'done' && <Aviso icon={Check} tono="text-volt">Respaldo subido a Drive</Aviso>}
              {driveOffer && phase !== 'done' && (
                <Aviso accion={phase === 'saving' ? null : phase === 'error' ? 'Reintentar' : 'Respaldar'} onAccion={drive?.backup}>
                  {phase === 'saving' ? 'Respaldando…' : phase === 'error' ? error : 'Falta el respaldo en Drive'}
                </Aviso>
              )}
              {guardada.sinTipo > 0 && <Aviso>{guardada.sinTipo === 1 ? '1 ejercicio sin tipo: no cuenta para el bloque' : `${guardada.sinTipo} ejercicios sin tipo: no cuentan para el bloque`}</Aviso>}
              {lista}
            </div>
            <div className="shrink-0">
              <Volt onClick={() => setReporte(true)}><span className="flex items-center justify-center gap-2"><Share size={19} />ENVIAR AL COACH</span></Volt>
              <button type="button" onClick={onClose} className="mt-1 h-11 w-full text-sm font-semibold text-ic-muted">Listo</button>
            </div>
          </>
        ))}
        {reporte && <SessionExportModal open session={guardada.sesion} onClose={() => setReporte(false)} />}
      </>
    );
  }

  return marco('Antes de guardar', (
    <>

        <div className="flex items-center gap-1 shrink-0 min-h-[44px]">
          {draft !== null ? (
            <input
              autoFocus aria-label="Nombre de la sesión" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={confirmName}
              onKeyDown={(e) => { if (e.key === 'Enter') confirmName(); }}
              className="flex-1 min-w-0 h-11 rounded-xl bg-ic-bg border-[1.5px] border-ic-line px-3 text-lg text-ic-text outline-none"
            />
          ) : (
            <>
              <h2 className="min-w-0 truncate font-cond font-extrabold text-[32px] leading-none uppercase">{name}</h2>
              <button type="button" aria-label="Editar nombre" disabled={saving} onClick={() => setDraft(name)} className="h-11 w-9 shrink-0 flex items-center justify-center text-ic-muted disabled:opacity-40"><Pencil size={16} /></button>
            </>
          )}
          <span className="ml-auto shrink-0 text-[13px] text-ic-muted">{fechaCorta(new Date())}</span>
          {!vacia && (
            <button type="button" aria-label="Plantilla" aria-expanded={menu} disabled={saving} onClick={(e) => { e.stopPropagation(); setMenu((m) => !m); }} className="h-11 w-9 shrink-0 flex items-center justify-center text-ic-muted text-[22px] leading-none disabled:opacity-40">⋯</button>
          )}
        </div>
        {menu && (
          <div role="menu" className="absolute right-[18px] top-[72px] z-10 rounded-xl bg-ic-line shadow-2xl max-w-[280px]">
            <button type="button" role="menuitem" onClick={() => { setPlantilla(origin ? 'origen' : 'nueva'); setDetalle(false); setMenu(false); }} className="min-h-[46px] px-4 text-sm text-left text-ic-text">
              {origin ? `Actualizar plantilla ${origin.name}` : 'Guardar como plantilla'}
            </button>
          </div>
        )}

        {!vacia && tiles}

        <div className="flex-1 min-h-0 overflow-y-auto">
          {vacia && <Aviso>Sin series hechas: no hay nada que guardar</Aviso>}
          {!vacia && sinGuardar > 0 && <Aviso>{sinGuardar === 1 ? '1 serie sin marcar o vacía no se guarda' : `${sinGuardar} series sin marcar o vacías no se guardan`}</Aviso>}
          <div ref={pregunta}>
          {!vacia && larga && (
            <Aviso accion={panel ? null : elegida ? 'Cambiar' : 'Corregir'} disabled={saving} onAccion={() => setPanel('corregir')}>{textoDuracion}</Aviso>
          )}
          {!vacia && larga && panel && (
            <div className="mt-2 rounded-xl bg-ic-bg p-3" role="group" aria-label="Duración">
              {panel === 'guardar' && <p className="mb-2 text-sm text-ic-text">Antes de guardar: ¿qué hago con la duración?</p>}
              <div className="flex gap-2">
                <input type="number" inputMode="numeric" aria-label="Minutos reales" placeholder="Minutos reales" value={minutos} onChange={(e) => setMinutos(e.target.value)} className="flex-1 min-w-0 h-11 rounded-xl bg-ic-surface border-[1.5px] border-ic-line px-3 text-ic-text outline-none" />
                <button type="button" disabled={!(parsed > 0)} onClick={() => elegirDuracion({ modo: 'corregir', minutos: parsed })} className="h-11 px-4 rounded-xl bg-ic-line text-sm font-semibold disabled:opacity-40">Usar</button>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <button type="button" onClick={() => elegirDuracion({ modo: 'sin' })} className="min-h-[44px] rounded-xl bg-ic-line text-sm font-semibold">Guardar sin duración</button>
                <button type="button" onClick={() => elegirDuracion({ modo: 'dejar' })} className="min-h-[44px] rounded-xl bg-ic-line text-sm font-semibold">Dejarla así</button>
              </div>
              <button type="button" onClick={() => setPanel(null)} className="mt-1 w-full min-h-[44px] text-sm font-semibold text-ic-muted">Cerrar</button>
            </div>
          )}
          </div>
          {!vacia && plantilla && !conflicto && (
            <div className="mt-3 flex items-center gap-2 text-[13.5px]">
              <Check size={17} strokeWidth={3} className="shrink-0 text-volt" />
              {destino ? (
                <button type="button" disabled={saving} aria-expanded={detalle} onClick={() => setDetalle((d) => !d)} className="flex-1 min-w-0 min-h-[44px] -my-3 text-left text-ic-text">Se actualiza la plantilla {destino.name}</button>
              ) : (
                <span className="flex-1 min-w-0 text-ic-text">Se guarda como plantilla {name}</span>
              )}
              <button type="button" disabled={saving} onClick={() => setPlantilla(null)} className="min-h-[44px] -my-3 px-1 font-semibold text-ic-text disabled:opacity-40">Quitar</button>
            </div>
          )}
          {!vacia && destino && detalle && (
            <ul className="mt-2 space-y-1 text-xs text-ic-muted" data-testid="update-diff">
              {cambios.length === 0 && <li>Sin cambios para aplicar a la plantilla.</li>}
              {cambios.map((c, i) => (
                <li key={i} className="rounded-lg bg-ic-bg px-2 py-1.5">
                  {c.type === 'add_exercise' && `+ Ejercicio ${c.exercise.name} · ${cuenta(c.sets.length, 'serie', 'series')}`}
                  {c.type === 'replace_exercise' && `${c.from} → ${c.to} (reemplaza) · ${cuenta(c.sets.length, 'serie', 'series')}`}
                  {c.type === 'add_set' && `+ Serie ${c.exerciseName} · ${setLine({ ...c.set, rpe: '' })}`}
                  {c.type === 'update_set' && `${c.exerciseName} · serie ${c.setIndex + 1}: ${setLine({ ...c.before, rpe: '', completed: true })} → ${setLine({ ...c.after, rpe: '', completed: true })}`}
                </li>
              ))}
            </ul>
          )}
          {!vacia && conflicto && (
            <div className="mt-3 rounded-xl bg-ic-bg p-3 text-sm" data-testid="name-conflict">
              <p className="mb-2">Ya existe una plantilla activa llamada <b>{conflicto.name}</b>.</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setPlantilla({ fusion: conflicto.id ?? conflicto.routineId })} className="min-h-[44px] rounded-xl bg-ic-line font-semibold">Actualizar la existente</button>
                <button type="button" onClick={() => setDraft(name)} className="min-h-[44px] rounded-xl bg-ic-line font-semibold">Cambiar nombre</button>
              </div>
              <button type="button" onClick={() => setPlantilla(null)} className="mt-1 w-full min-h-[44px] text-ic-muted font-semibold">Quitar</button>
            </div>
          )}

          {!vacia && lista}
        </div>

        <div className="shrink-0">
          {fallo && !saving && (
            <div role="alert"><Aviso icon={AlertCircle} tono="text-int-red"><span className="text-ic-text">No se pudo guardar. La sesión sigue abierta.</span></Aviso></div>
          )}
          {confirmar ? (
            <div className="mt-3" role="alertdialog" aria-label="Descartar la sesión">
              <p className="text-base text-ic-text">¿Descartar la sesión? {confirmar.escrita ? 'Ya está en el Historial. Descartar no la borra.' : series === 1 ? 'Se pierde 1 serie.' : `Se pierden ${series} series.`}</p>
              <div className="grid grid-cols-2 gap-2 mt-3">
                <button type="button" onClick={() => setConfirmar(null)} className={`${borde} border-ic-line text-ic-text`}>Cancelar</button>
                <button type="button" onClick={onDiscard} className={`${borde} border-int-red bg-int-red text-white`}>Descartar</button>
              </div>
            </div>
          ) : vacia ? (
            <>
              <Volt onClick={onClose}>VOLVER A ENTRENAR</Volt>
              <button type="button" onClick={descartar} className={`${borde} mt-2 w-full border-int-red/40 text-[#F87171]`}>Descartar</button>
            </>
          ) : (
            <>
              <Volt disabled={saving || !!conflicto || panel === 'guardar'} onClick={() => guardar()}>{saving ? 'GUARDANDO…' : 'GUARDAR'}</Volt>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <button type="button" disabled={saving} onClick={onClose} className={`${borde} border-ic-line text-ic-muted`}>Volver a entrenar</button>
                <button type="button" disabled={saving} onClick={descartar} className={`${borde} border-int-red/40 text-[#F87171]`}>Descartar</button>
              </div>
            </>
          )}
        </div>
    </>
  ));
}
