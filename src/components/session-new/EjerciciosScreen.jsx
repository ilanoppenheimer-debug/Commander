import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Equal } from 'lucide-react';
import { Pantalla } from '../history/Pantalla';
import { EjercicioSheet } from './EjercicioSheet';
import { ExerciseSettingsSheet } from './ExerciseSettingsSheet';
import { NoteModal } from '../session/NoteModal';
import { groupName } from './SupersetCardNew';
import { unitsOf } from '../../utils/exerciseUnits';

const EDGE = 64; // px desde el borde de la lista en los que avanza sola

const counts = (ex) => {
  const sets = (Array.isArray(ex.sets) ? ex.sets : []).filter(Boolean);
  return { total: sets.length, made: sets.filter((s) => s.completed).length };
};
function Count({ exercise }) {
  const { total, made } = counts(exercise);
  const word = total === 1 ? 'serie' : 'series';
  if (total > 0 && made === total) return <span className="flex items-center gap-1"><Check size={13} aria-hidden="true" /><span>{total} {word}</span><span className="sr-only">hechas</span></span>;
  return <span>{made} de {total} {word}</span>;
}

const Name = ({ exercise }) => (
  <>
    <span className="block font-cond font-extrabold text-[21px] leading-tight uppercase break-words">{exercise.name || 'Ejercicio'}</span>
    <span className="block text-[13px] text-ic-muted"><Count exercise={exercise} /></span>
  </>
);

// Arrastre desde las rayas, con eventos de puntero. Mientras dura solo se dibuja; el orden se guarda al soltar, una vez. Cancelado, queda como estaba.
function useDrag(units, onDrop) {
  const [drag, setDrag] = useState(null); // { key, from, to, dy, height }
  const ref = useRef(null);
  const nodes = useRef(new Map());
  const frame = useRef(0);
  const unitsRef = useRef(units); unitsRef.current = units;

  const update = () => {
    const d = ref.current;
    if (!d) return;
    const dy = d.y - d.startY + (d.scroller.scrollTop - d.startScroll);
    const center = d.rects[d.from].top + d.rects[d.from].height / 2 + dy;
    let to = d.from;
    d.rects.forEach((r, i) => {
      const mid = r.top + r.height / 2;
      if (i > d.from && center > mid) to = Math.max(to, i);
      if (i < d.from && center < mid) to = Math.min(to, i);
    });
    d.to = to;
    setDrag({ key: d.key, from: d.from, to, dy, height: d.rects[d.from].height });
  };
  const tick = () => {
    const d = ref.current;
    if (!d) return;
    const box = d.scroller.getBoundingClientRect();
    const over = d.y > box.bottom - EDGE ? d.y - (box.bottom - EDGE) : d.y < box.top + EDGE ? d.y - (box.top + EDGE) : 0;
    if (over) {
      const before = d.scroller.scrollTop;
      d.scroller.scrollTop += Math.sign(over) * Math.min(12, Math.ceil(Math.abs(over) / 5));
      if (d.scroller.scrollTop !== before) update();
    }
    frame.current = requestAnimationFrame(tick);
  };
  const end = (drop) => {
    const d = ref.current;
    if (!d) return;
    ref.current = null;
    cancelAnimationFrame(frame.current);
    setDrag(null);
    if (drop && d.to !== d.from) onDrop(d.id, d.to);
  };
  useEffect(() => () => { cancelAnimationFrame(frame.current); ref.current = null; }, []);

  const handle = (unit) => ({
    onPointerDown: (e) => {
      if (ref.current || (e.button != null && e.button > 0)) return;
      e.preventDefault();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura igual llegan los eventos al botón */ }
      const scroller = nodes.current.get(unit.key)?.closest('[data-lista]')?.parentElement;
      if (!scroller) return;
      const list = unitsRef.current;
      const rects = list.map((u) => { const r = nodes.current.get(u.key).getBoundingClientRect(); return { top: r.top, height: r.height }; });
      const from = list.findIndex((u) => u.key === unit.key);
      ref.current = { key: unit.key, id: unit.members[0].id, pointer: e.pointerId, from, to: from, rects, scroller, startY: e.clientY, y: e.clientY, startScroll: scroller.scrollTop };
      setDrag({ key: unit.key, from, to: from, dy: 0, height: rects[from].height });
      frame.current = requestAnimationFrame(tick);
    },
    onPointerMove: (e) => { const d = ref.current; if (d && e.pointerId === d.pointer) { d.y = e.clientY; update(); } },
    onPointerUp: (e) => { if (ref.current?.pointer === e.pointerId) end(true); },
    onPointerCancel: (e) => { if (ref.current?.pointer === e.pointerId) end(false); },
    onLostPointerCapture: (e) => { if (ref.current?.pointer === e.pointerId) end(false); },
  });
  const styleOf = (key, i) => {
    if (!drag) return undefined;
    if (key === drag.key) return { transform: `translateY(${drag.dy}px)`, zIndex: 10, position: 'relative' };
    const shift = i > drag.from && i <= drag.to ? -drag.height : i < drag.from && i >= drag.to ? drag.height : 0;
    return { transform: `translateY(${shift}px)`, transition: 'transform 120ms' };
  };
  const nodeRef = (key) => (el) => { if (el) nodes.current.set(key, el); else nodes.current.delete(key); };
  return { drag, handle, styleOf, nodeRef };
}

// «Ejercicios»: todos juntos, para ordenar y editar. Va en un portal por encima de la barra (z-45) y por debajo de las hojas (z-47+): la sesión
// sigue montada debajo (un reloj corriendo no se toca). `held` = ids con un reloj corriendo: ver ActiveSessionNew.
export function EjerciciosScreen({ exercises, history, actions, held, onClose }) {
  const units = unitsOf(exercises);
  const [sheet, setSheet] = useState(null); // { id, group }
  const [settingsId, setSettingsId] = useState(null);
  const [noteId, setNoteId] = useState(null);
  const { drag, handle, styleOf, nodeRef } = useDrag(units, actions.moveUnit);
  const byId = (id) => exercises.find((e) => e?.id === id);
  const settings = settingsId ? byId(settingsId) : null;
  const note = noteId ? byId(noteId) : null;

  return createPortal(
    <>
      <Pantalla
        label="Ordenar y editar ejercicios" titulo="Ejercicios" capa="z-[45]" testid="ejercicios" onClose={onClose}
        pie={<div className="shrink-0 px-[18px] pt-2 pb-3"><button type="button" onClick={onClose} className="h-14 w-full rounded-[28px] bg-volt text-on-volt font-cond font-extrabold text-2xl tracking-[0.08em]">LISTO</button></div>}
      >
        <ul data-lista className="pt-1 pb-4 select-none">
          {units.map((u, i) => {
            const dragged = drag?.key === u.key;
            const label = u.supersetId ? groupName(u.members.length) : (u.members[0].name || 'Ejercicio');
            return (
              <li key={u.key} ref={nodeRef(u.key)} style={styleOf(u.key, i)} data-testid="unidad" className={`flex items-stretch ${dragged ? '-mx-3 px-3 rounded-2xl bg-ic-surface outline outline-[1.5px] outline-volt shadow-xl' : 'border-b border-ic-line'}`}>
                {u.supersetId ? (
                  <div className="flex-1 min-w-0 my-1 border-l-[3px] border-volt pl-3">
                    <button type="button" onClick={() => setSheet({ id: u.members[0].id, group: true })} className="w-full min-h-[44px] text-left text-xs font-bold tracking-[0.14em] text-ic-muted">{label}</button>
                    {u.members.map((m) => (
                      <button key={m.id} type="button" onClick={() => setSheet({ id: m.id, group: false })} className="block w-full min-h-[48px] py-1 text-left"><Name exercise={m} /></button>
                    ))}
                  </div>
                ) : (
                  <button type="button" onClick={() => setSheet({ id: u.members[0].id, group: false })} className="flex-1 min-w-0 min-h-[60px] py-2 text-left"><Name exercise={u.members[0]} /></button>
                )}
                <button type="button" {...handle(u)} aria-label={`Arrastrar ${label}`} className="w-12 -mr-3 shrink-0 self-stretch min-h-[44px] flex items-center justify-center text-ic-muted touch-none cursor-grab"><Equal size={22} /></button>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => actions.addBelowFromList(null)} className="mb-4 h-12 w-full rounded-[14px] border-[1.5px] border-dashed border-ic-line text-ic-muted text-sm font-semibold">+ Ejercicio</button>
      </Pantalla>
      {sheet && byId(sheet.id) && (
        <EjercicioSheet
          exercises={exercises} exId={sheet.id} group={sheet.group} held={held} actions={actions} onClose={() => setSheet(null)}
          onSettings={() => setSettingsId(sheet.id)} onNote={() => setNoteId(sheet.id)}
        />
      )}
      {settings && <ExerciseSettingsSheet exercise={settings} history={history} actions={actions} onClose={() => setSettingsId(null)} />}
      {note && <NoteModal open onClose={() => setNoteId(null)} initialText={note.exerciseNotes || ''} title={`Nota — ${note.name}`} onSave={(text) => actions.updateExercise(note.id, { exerciseNotes: text })} />}
    </>,
    document.body,
  );
}
