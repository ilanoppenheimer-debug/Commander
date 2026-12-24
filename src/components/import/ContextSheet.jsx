import { useEffect, useRef, useState } from 'react';
import { ReportSheet } from '../history/ReportSheet';
import { generateCoachContext } from '../../utils/routineImport/contextGenerator';
import { generateExerciseTimeReport } from '../../utils/exerciseTimeReport';
import { db } from '../../db/database';
import { copyText } from '../routines/copyCycle';

// «Ver» del contexto, diseño nuevo (zona 5, F4): la hoja de ReportSheet con dos pestañas. Los textos son los de siempre.
// `initialText` es el que se copió (no se vuelve a generar), `copyFailed` avisa que no se pudo copiar solo y `onCopied` marca el
// paso del ciclo (solo al copiar «Contexto»).
const VISTAS = [['context', 'Contexto'], ['times', 'Tiempos']];
const generar = { context: () => generateCoachContext(), times: async () => generateExerciseTimeReport(await db.history.toArray()) };

export default function ContextSheet({ initialText = null, copyFailed = false, onCopied, onClose }) {
  const [view, setView] = useState('context');
  // Cada pestaña conserva su texto: lo editado no se pierde al cambiar.
  const [docs, setDocs] = useState(() => (initialText == null ? {} : { context: { original: initialText, text: initialText } }));
  const [failed, setFailed] = useState(copyFailed);
  const [copied, setCopied] = useState(false);
  const asked = useRef(new Set(initialText == null ? [] : ['context']));
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (asked.current.has(view)) return;
    asked.current.add(view);
    generar[view]().then(
      (text) => setDocs((d) => ({ ...d, [view]: { original: text, text } })),
      (e) => { asked.current.delete(view); setDocs((d) => ({ ...d, [view]: { error: e?.message || 'Error generando contexto' } })); },
    );
  }, [view]);

  const doc = docs[view];
  const switchView = (next) => {
    if (next === view) return;
    if (docs[next]?.error) setDocs(({ [next]: _, ...rest }) => rest); // reintentar
    clearTimeout(timer.current);
    setCopied(false); setFailed(false); setView(next);
  };

  const copy = async () => {
    const text = doc.text;
    const ok = await copyText(text);
    setFailed(!ok); setCopied(ok);
    if (!ok) return;
    if (view === 'context') onCopied?.(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ReportSheet
      title="Contexto" textLabel={view === 'context' ? 'Contexto' : 'Tiempos por ejercicio'}
      tabs={(
        <div role="tablist" className="mt-2 flex shrink-0 gap-1 rounded-xl bg-ic-bg p-1">
          {VISTAS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => switchView(id)} className={`flex-1 min-h-[40px] rounded-lg text-sm font-semibold ${view === id ? 'bg-ic-text text-ic-bg' : 'text-ic-muted'}`}>{label}</button>
          ))}
        </div>
      )}
      text={doc?.text ?? ''} onText={(text) => setDocs((d) => ({ ...d, [view]: { ...d[view], text } }))}
      edited={Object.values(docs).some((d) => d.text !== d.original)} loading={!doc} error={doc?.error}
      copied={copied} copyFailed={failed} onCopy={copy} canShare={false} onClose={onClose}
    />
  );
}
