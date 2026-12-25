import { useEffect, useRef, useState } from 'react';
import { X, AlertTriangle, Check, ChevronDown, ChevronUp, Play } from 'lucide-react';
import { SheetFrame } from '../session-new/SheetFrame';
import ExerciseSelectorModal from '../modals/ExerciseSelectorModal';
import { EQUIPMENT_TYPES, SET_TYPES } from '../../constants/gymConstants';
import { measurementNotices } from '../../utils/routineImport/flow';
import { plural } from '../../utils/plural';
import {
  candidatesOf, blockLine, reviewNotices, supersetOf, suggestedEquipmentFor, setWeight, setReps, setRpe, templateLine, nameShownFor,
} from './coachText';
import { useAtras, atrasManda } from '../../utils/atras';
import { useConfirm } from '../ui/ConfirmDialog';

// Las hojas del flujo con el Coach (docs/design/zona5-coach/PLAN.md, secciones 1 a 3). El estado vive en useCoachImport.

const titulo = 'font-cond font-extrabold text-[28px] uppercase leading-none break-words';
const boton = 'w-full h-14 shrink-0 rounded-full bg-volt text-on-volt font-cond font-extrabold text-xl tracking-[2px] flex items-center justify-center gap-2 disabled:opacity-50';
const fila = 'w-full min-h-[44px] shrink-0 rounded-xl bg-ic-bg px-3 py-2 text-left text-sm break-words';
const punteada = 'w-full min-h-[44px] shrink-0 rounded-xl border border-dashed border-ic-line px-3 text-left text-sm text-ic-muted';
const texto = 'w-full min-h-[44px] shrink-0 text-sm font-semibold text-ic-muted';

const Cerrar = ({ onClose, disabled }) => (
  <button type="button" aria-label="Cerrar" onClick={onClose} disabled={disabled} className="-mt-2 -mr-2.5 h-11 w-11 shrink-0 flex items-center justify-center text-ic-muted"><X size={20} /></button>
);

const Aviso = ({ children }) => (
  <p className="flex items-start gap-2 text-[13px] text-ic-muted"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-int-yellow" />{children}</p>
);

function Pegar({ flow }) {
  const area = useRef(null);
  useEffect(() => { if (flow.focus) area.current?.focus(); }, [flow.focus]);
  const hay = !!flow.text.trim();
  return (
    <>
      <div className="flex items-start gap-2 mb-3"><h2 className={`flex-1 ${titulo}`}>PEGAR RUTINA</h2><Cerrar onClose={flow.close} /></div>
      {flow.notice === 'not-routine' && <div role="alert" className="mb-2"><Aviso>Lo que copiaste no es una rutina</Aviso></div>}
      {flow.errors.length > 0 && <div role="alert" className="mb-2 space-y-1">{flow.errors.map((e, i) => <Aviso key={i}>{e}</Aviso>)}</div>}
      <textarea
        ref={area} value={flow.text} onChange={(e) => flow.patch({ text: e.target.value, errors: [], notice: null })}
        aria-label="Rutina" placeholder="Pega aquí la rutina" spellCheck={false}
        className="w-full h-72 min-h-[96px] shrink rounded-2xl bg-ic-bg p-3 font-mono text-xs text-ic-text resize-none outline-none focus:ring-1 focus:ring-ic-line"
      />
      <button type="button" className={`${boton} mt-3`} disabled={flow.loading} onClick={() => (hay ? flow.review() : flow.paste({ focusOnFail: true }))}>
        {hay ? 'REVISAR' : 'PEGAR'}
      </button>
    </>
  );
}

function Nombres({ flow, onBuscar }) {
  const coach = flow.queue[flow.index];
  const m = flow.reading.mappings[coach];
  const fuzzy = m.type === 'fuzzy';
  return (
    <>
      <div className="flex items-start gap-2">
        <h2 className={`flex-1 min-w-0 ${titulo}`}>{coach}</h2>
        {flow.queue.length > 1 && <span className="mt-1 shrink-0 text-xs text-ic-muted">{flow.index + 1} de {flow.queue.length}</span>}
        <Cerrar onClose={flow.close} />
      </div>
      <p className="mt-1 mb-3 text-[13px] text-ic-muted">{fuzzy ? '¿Quisiste decir…?' : 'No está en tus ejercicios'}</p>
      <div key={coach} className="min-h-0 overflow-y-auto flex flex-col gap-1.5">
        {fuzzy && candidatesOf(m).map((c) => <button key={c} type="button" className={fila} onClick={() => flow.choose(c)}>{c}</button>)}
        <button type="button" className={punteada} onClick={onBuscar}>Buscar otro</button>
      </div>
      {fuzzy
        ? <button type="button" className={`${texto} mt-2`} onClick={() => flow.choose(coach)}>Crear «{coach}» como nuevo</button>
        : <button type="button" className={`${boton} mt-4`} onClick={() => flow.choose(coach)}>CREAR</button>}
    </>
  );
}

const equipo = (id) => EQUIPMENT_TYPES.find((e) => e.id === id)?.label || id;
const MEDICION = { reps: 'Reps', time: 'Tiempo' };
const chip = (on) => `min-h-[44px] px-4 rounded-full text-sm font-semibold ${on ? 'bg-ic-text text-ic-bg' : 'bg-ic-bg text-ic-muted'}`;

function Ejercicio({ flow, i, notices, primero, open, onToggle, onBuscar }) {
  const { reading, overrides } = flow;
  const ex = reading.parsed.exercises[i];
  const m = reading.mappings[ex.name] || { type: 'none' };
  const nombre = nameShownFor(reading, ex.name, overrides);
  const sets = Array.isArray(ex.sets) ? ex.sets : [];
  const notice = notices.find((n) => n.exerciseName === nombre);
  const conflicto = notice?.type === 'conflict' ? notice : null;
  const medicion = notice && (flow.measurement[nombre] ?? (conflicto ? conflicto.currentMeasurement : notice.measurementDetected));
  const sugerido = suggestedEquipmentFor(reading, ex, overrides);
  const usado = !!flow.equipment[ex.name];
  const opciones = m.type === 'exact' ? [] : [...new Set([m.exerciseName, ...(m.alternatives || []), ...(m.type === 'fuzzy' ? candidatesOf(m) : [])].filter(Boolean))];
  if (overrides[ex.name] && overrides[ex.name] !== ex.name && m.type !== 'exact' && !opciones.includes(overrides[ex.name])) opciones.push(overrides[ex.name]);
  const notaQuitada = m.strippedNote && overrides[ex.name] !== ex.name ? m.strippedNote : null;

  return (
    <li className={primero ? '' : 'border-t border-ic-line'} data-testid="ejercicio">
      <button type="button" aria-expanded={open} onClick={onToggle} className="w-full min-h-[50px] py-1.5 flex items-center gap-2 text-left">
        <span className="flex-1 min-w-0">
          <span className="block break-words font-cond font-extrabold text-lg uppercase leading-tight" data-testid="nombre">{nombre}</span>
          {m.type === 'probable' && nombre !== ex.name && <span className="block text-xs text-ic-faint">Coach: {ex.name}</span>}
          {conflicto && <span className="block text-xs font-semibold text-int-yellow">La tenías en {MEDICION[conflicto.currentMeasurement].toLowerCase()} · viene en {MEDICION[conflicto.measurementDetected].toLowerCase()}</span>}
          {sugerido && !usado && <span className="block text-xs font-semibold text-int-yellow">Sin equipo · ¿{equipo(sugerido)}?</span>}
        </span>
        <span className="shrink-0 font-cond font-extrabold text-base text-ic-muted">{plural(sets.length, 'serie')}</span>
        {open ? <ChevronUp size={16} className="shrink-0 text-ic-faint" /> : <ChevronDown size={16} className="shrink-0 text-ic-faint" />}
      </button>
      {open && (
        <div className="pb-3 space-y-2.5 text-[13px]">
          <ol className="space-y-0.5 tabular-nums">
            {sets.map((s, n) => (
              <li key={n} className="flex gap-3">
                <span className="w-4 text-ic-faint">{n + 1}</span>
                <span className="w-12 text-ic-muted">{SET_TYPES[String(s.type || 'normal').toUpperCase()]?.label || ''}</span>
                <span>{setWeight(s)} × {setReps(s)}{setRpe(s) ? ` @ ${setRpe(s)}` : ''}</span>
                {s.notes && <span className="flex-1 min-w-0 truncate italic text-ic-muted">{s.notes}</span>}
              </li>
            ))}
          </ol>
          {ex.notes && <p className="whitespace-pre-line text-ic-muted">{ex.notes}</p>}
          {notaQuitada && <p className="text-ic-muted">«{notaQuitada}» va a la nota del ejercicio</p>}
          {ex.backoffPct != null && <p className="text-ic-muted">Back-off: {Math.round(ex.backoffPct * 1000) / 10}% del top</p>}
          {Array.isArray(ex.decisionAdaptativa) && ex.decisionAdaptativa.length > 0 && (
            <ul className="text-ic-muted">{ex.decisionAdaptativa.map((d, n) => <li key={n}>· {d}</li>)}</ul>
          )}
          {/* Con «INICIANDO…» las decisiones ya se tomaron: cambiarlas no contaría. */}
          <fieldset disabled={flow.applying} className="min-w-0 space-y-2.5 disabled:opacity-50">
          {notice && (
            <div role="radiogroup" aria-label={`Medición de ${nombre}`} className="flex gap-2">
              {Object.entries(MEDICION).map(([id, label]) => (
                <button key={id} type="button" role="radio" aria-checked={medicion === id} className={chip(medicion === id)} onClick={() => flow.patch({ measurement: { ...flow.measurement, [nombre]: id } })}>{label}</button>
              ))}
            </div>
          )}
          {sugerido && (
            <button type="button" aria-pressed={usado} className={chip(usado)} onClick={() => {
              const equipment = { ...flow.equipment };
              if (usado) delete equipment[ex.name]; else equipment[ex.name] = sugerido;
              flow.patch({ equipment });
            }}>{usado ? `Equipo: ${equipo(sugerido)}` : `Usar ${equipo(sugerido)}`}</button>
          )}
          {m.type !== 'exact' && (
            <div className="flex flex-col gap-1.5">
              {opciones.map((o) => (
                <button key={o} type="button" aria-pressed={nombre === o} className={`${fila} flex items-center justify-between gap-2`}
                  onClick={() => flow.setOverride(ex.name, o)}>
                  {o}{nombre === o && <Check size={15} className="shrink-0" />}
                </button>
              ))}
              <button type="button" className={punteada} onClick={onBuscar}>Buscar otro</button>
              <button type="button" aria-pressed={nombre === ex.name} className={texto} onClick={() => flow.setOverride(ex.name, ex.name)}>
                Crear «{ex.name}» como nuevo{nombre === ex.name && <Check size={15} className="inline ml-1" />}
              </button>
            </div>
          )}
          </fieldset>
        </div>
      )}
    </li>
  );
}

function Revision({ flow, onBuscar }) {
  const { reading, saveMode } = flow;
  const { parsed, existing } = reading;
  const [abierto, setAbierto] = useState(null);
  const [todos, setTodos] = useState(false);
  const [viendo, setViendo] = useState({}); // cada «Ver» abre solo lo suyo
  const [cambiar, setCambiar] = useState(false);
  const bloque = blockLine(reading);
  const avisos = reviewNotices(reading, saveMode, flow.overrides);
  const notices = measurementNotices(parsed.exercises, reading.mappings, flow.overrides);
  const duracion = parsed.duration ? `${parsed.duration} min` : '';
  // Ejercicios seguidos de la misma superserie van juntos en una caja.
  const grupos = [];
  parsed.exercises.forEach((_, i) => {
    const g = supersetOf(parsed.exercises, i);
    const last = grupos[grupos.length - 1];
    if (g && last?.g === g) last.items.push(i); else grupos.push({ g, items: [i] });
  });
  const ejercicio = (i, primero) => (
    <Ejercicio key={i} flow={flow} i={i} notices={notices} primero={primero} open={abierto === i} onToggle={() => setAbierto(abierto === i ? null : i)} onBuscar={() => onBuscar(parsed.exercises[i].name)} />
  );
  const opciones = [existing ? ['replace', 'Reemplazar'] : null, ['new', 'Nueva'], ['temporary', 'Solo iniciar']].filter(Boolean);
  return (
    <>
      <div className="shrink-0">
        <div className="flex items-start gap-2"><h2 className={`flex-1 min-w-0 ${titulo}`}>{parsed.name}</h2><Cerrar onClose={flow.close} disabled={flow.applying} /></div>
        {(parsed.focus || duracion) && (
          <p className="mt-1 flex text-[13px] text-ic-muted" data-testid="detalle">
            {parsed.focus && <span className="min-w-0 truncate">{parsed.focus}</span>}
            {duracion && <span className="shrink-0 whitespace-pre">{parsed.focus ? ' · ' : ''}{duracion}</span>}
          </p>
        )}
        {bloque && (
          <p className="mt-2.5 flex items-center gap-[9px] text-sm" data-testid="bloque">
            <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: bloque.color }} />
            <span className="flex-1 min-w-0 truncate">{bloque.name}</span>
            {bloque.right && <span className="shrink-0 text-xs text-ic-muted">{bloque.right}</span>}
          </p>
        )}
      </div>

      <div className="mt-3 min-h-0 overflow-y-auto" data-testid="lista">
        {avisos.length > 0 && (
          <ul className="border-t border-ic-line pt-2 pb-2 space-y-2" data-testid="avisos">
            {(todos ? avisos : avisos.slice(0, 3)).map((a, i) => (
              <li key={`${i}-${a.text}`}>
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0"><Aviso>{a.text}</Aviso></div>
                  {a.names && <button type="button" aria-expanded={!!viendo[a.text]} onClick={() => setViendo((v) => ({ ...v, [a.text]: !v[a.text] }))} className="-my-3 min-h-[44px] min-w-[44px] text-[13px] font-semibold">Ver</button>}
                </div>
                {a.names && viendo[a.text] && <ul className="ml-[23px] mt-1 text-[13px] text-ic-muted">{a.names.map((n, i) => <li key={i}>{n}</li>)}</ul>}
              </li>
            ))}
            {avisos.length > 3 && (
              <li><button type="button" aria-expanded={todos} onClick={() => setTodos((v) => !v)} className="min-h-[32px] text-[13px] font-semibold text-ic-muted">{todos ? 'Ver menos' : `+${avisos.length - 3} más`}</button></li>
            )}
          </ul>
        )}
        <ul>
          {grupos.map(({ g, items }) => (g ? (
            <li key={items[0]} data-testid="superserie" className="my-2 rounded-[14px] bg-white/[0.04] px-3 py-2">
              <p className="text-[11px] font-semibold tracking-[1.5px] text-ic-muted">SUPERSERIE</p>
              <ul>{items.map((i, n) => ejercicio(i, n === 0))}</ul>
            </li>
          ) : ejercicio(items[0])))}
        </ul>
      </div>

      <div className="shrink-0 border-t border-ic-line pt-1">
        <div className="flex items-center gap-2">
          <p className="flex-1 min-w-0 truncate text-[13px] text-ic-muted" data-testid="plantilla">{templateLine(reading, saveMode)}</p>
          <button type="button" aria-expanded={cambiar} onClick={() => setCambiar((v) => !v)} disabled={flow.applying} className="min-h-[44px] text-[13px] font-bold">Cambiar</button>
        </div>
        {cambiar && (
          <div role="radiogroup" aria-label="Plantilla" className="flex gap-2 pb-2">
            {opciones.map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={saveMode === id} disabled={flow.applying} className={`${chip(saveMode === id)} flex-1`} onClick={() => { flow.patch({ saveMode: id }); setCambiar(false); }}>{label}</button>
            ))}
          </div>
        )}
        {flow.error && <div role="alert" className="pb-2"><Aviso>{flow.error}</Aviso></div>}
        <button type="button" className={boton} onClick={flow.start} disabled={flow.applying} aria-busy={flow.applying || undefined}>
          {flow.applying ? 'INICIANDO…' : <><Play size={16} fill="currentColor" /> INICIAR</>}
        </button>
        {flow.replacing != null ? (
          <div role="group" aria-label={`${flow.replacing} ya está lista`} className="flex items-center gap-2">
            <p className="flex-1 min-w-0 flex text-[13px]">
              <span className="min-w-0 truncate">{flow.replacing}</span><span className="shrink-0 whitespace-pre"> ya está lista</span>
            </p>
            <button type="button" onClick={() => flow.patch({ replacing: null })} className="min-h-[44px] px-2 text-[13px] font-semibold text-ic-muted">Cancelar</button>
            <button type="button" onClick={() => flow.saveForLater({ replace: true })} className="min-h-[44px] px-2 text-[13px] font-bold">Reemplazar</button>
          </div>
        ) : (
          <button type="button" className={`${texto} disabled:opacity-50`} onClick={() => flow.saveForLater()} disabled={flow.applying}>Dejar lista para después</button>
        )}
      </div>
    </>
  );
}

// Una rutina lista sin cambios se puede volver a abrir: cerrarla no pierde nada.
const sePierde = (flow) => {
  if (flow.step === 'paste') return !!flow.text.trim();
  const tocado = [flow.overrides, flow.measurement, flow.equipment].some((o) => Object.keys(o).length > 0);
  return !flow.readyId || tocado;
};

export default function CoachImport({ flow, history, customExercises }) {
  const [buscando, setBuscando] = useState(null); // null | { coach: nombre del Coach, enRevision }
  const open = !!flow.step;
  const close = useRef(flow.close);
  close.current = flow.applying ? () => {} : flow.close;
  useEffect(() => { if (!open) setBuscando(null); }, [open]);
  // «Atrás»: como la ✕, pero pregunta si se perdería lo escrito o lo ya decidido. Iniciando, nada.
  const confirm = useConfirm();
  useAtras(async () => {
    if (flow.applying) return;
    if (sePierde(flow) && !(await confirm({ title: '¿Descartar la rutina pegada?', message: 'No se guarda nada de ella.', confirmLabel: 'Descartar', danger: true }))) return;
    close.current();
  }, { capa: 200, activo: open });
  // Escape cierra todo el flujo; con el selector abierto, el Escape es del selector.
  useEffect(() => {
    if (!open || buscando) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda()) { e.stopPropagation(); close.current(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, !!buscando]);

  if (!open) return null;
  const nombre = { paste: 'Pegar rutina', names: 'Nombre del ejercicio', review: 'Revisar rutina' }[flow.step];
  return (
    <>
      <SheetFrame
        label={nombre} testid="coach-import"
        alto={flow.step === 'review' ? 'max-h-[calc(100dvh-1.5rem)]' : undefined}
        // Tocar fuera solo cierra cuando no se pierde nada (cuadro vacío).
        onBackdrop={() => { if (flow.step === 'paste' && !flow.text) flow.close(); }}
        onInside={(e) => e.stopPropagation()}
      >
        {flow.step === 'paste' && <Pegar flow={flow} />}
        {flow.step === 'names' && <Nombres flow={flow} onBuscar={() => setBuscando({ coach: flow.queue[flow.index], enRevision: false })} />}
        {flow.step === 'review' && <Revision flow={flow} onBuscar={(coach) => setBuscando({ coach, enRevision: true })} />}
      </SheetFrame>
      {buscando && (
        <ExerciseSelectorModal
          pickOnly history={history} customExercises={customExercises}
          onClose={() => setBuscando(null)}
          onSelect={(name) => { if (buscando.enRevision) flow.setOverride(buscando.coach, name); else flow.choose(name); setBuscando(null); }}
        />
      )}
    </>
  );
}
