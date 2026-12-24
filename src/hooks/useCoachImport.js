import { useRef, useState } from 'react';
import { readRoutine, applyRoutine, defaultSaveMode } from '../utils/routineImport/flow';
import { looksLikeRoutine, namesToAsk } from '../components/coach/coachText';
import { useSessionStore } from '../stores/sessionStore';

const CLOSED = { step: null };

// Estado del flujo «pegar → nombres → revisión → iniciar» (zona 5, F2). Vive en App. Nada de esto se guarda ni se registra: el
// texto pegado solo está en memoria, y lo único que escribe es applyRoutine al tocar INICIAR.
export function useCoachImport({ notify }) {
  const [state, setState] = useState(CLOSED);
  const [reading, setReading] = useState(false);
  const seq = useRef(0); // cerrar el flujo descarta lo que se estaba leyendo
  const busy = useRef(false);
  const patch = (p) => setState((s) => ({ ...s, ...p }));

  const close = () => { seq.current += 1; setState(CLOSED); };
  const openPaste = (extra) => setState((s) => ({ step: 'paste', text: '', notice: null, errors: [], focus: s.focus || 0, ...extra }));

  const process = async (raw, mine, { fromClipboard }) => {
    const r = await readRoutine(raw);
    if (mine !== seq.current || useSessionStore.getState().session) return;
    if (!r.ok) {
      if (fromClipboard && !looksLikeRoutine(raw)) openPaste({ notice: 'not-routine' });
      else openPaste({ text: raw, errors: r.errors });
      return;
    }
    const queue = namesToAsk(r);
    setState({ step: queue.length ? 'names' : 'review', reading: r, queue, index: 0, overrides: {}, measurement: {}, equipment: {}, saveMode: defaultSaveMode(r), applying: false, error: null });
  };

  // `readText` se llama en el mismo toque (antes de cualquier espera). `focusOnFail`: el botón PEGAR de la hoja.
  const paste = async ({ focusOnFail = false } = {}) => {
    if (busy.current) return;
    busy.current = true;
    setReading(true);
    const mine = seq.current;
    try {
      let raw = '';
      try { raw = await navigator.clipboard.readText(); } catch { /* sin permiso o sin API */ }
      if (mine !== seq.current) return;
      if (!raw || !raw.trim()) {
        setState((s) => ({ step: 'paste', text: '', notice: null, errors: [], focus: (s.focus || 0) + (focusOnFail ? 1 : 0) }));
        return;
      }
      await process(raw, mine, { fromClipboard: true });
    } finally {
      busy.current = false;
      setReading(false);
    }
  };

  const review = async () => {
    if (busy.current || !state.text?.trim()) return;
    busy.current = true;
    setReading(true);
    try { await process(state.text, seq.current, { fromClipboard: false }); }
    finally { busy.current = false; setReading(false); }
  };

  // En el paso de nombres, elegir avanza; el último pasa a la revisión.
  const choose = (name) => setState((s) => {
    const overrides = { ...s.overrides, [s.queue[s.index]]: name };
    const last = s.index + 1 >= s.queue.length;
    return { ...s, overrides, index: last ? s.index : s.index + 1, step: last ? 'review' : 'names' };
  });

  // En la revisión: null vuelve a lo que propuso el calce (probable).
  const setOverride = (coachName, name) => setState((s) => {
    const overrides = { ...s.overrides };
    if (name == null) delete overrides[coachName]; else overrides[coachName] = name;
    return { ...s, overrides, error: null };
  });

  const start = async () => {
    if (state.applying) return;
    const mine = seq.current;
    patch({ applying: true, error: null });
    // Un solo aviso con lo del bloque, DESPUÉS de partir: al iniciar sale el aviso de volumen y el toast es uno solo.
    const messages = [];
    let settled = false;
    const flush = () => setTimeout(() => { if (messages.length) notify(messages.splice(0).join(' · '), 'info', 6000); }, 100);
    const onBlockMessage = (m) => { messages.push(m); if (settled) flush(); };
    const { reading: r, saveMode, overrides, measurement, equipment } = state;
    const result = await applyRoutine(r, { saveMode, overrides, measurement, equipment }, { onBlockMessage });
    settled = true;
    flush();
    if (mine !== seq.current) return;
    if (result.ok) { close(); return; }
    if (result.reason === 'busy') { patch({ applying: false }); return; }
    patch({ applying: false, error: result.reason === 'active-session' ? 'Hay una sesión en curso. Termínala antes de iniciar otra.' : `No se pudo iniciar: ${result.message}` });
  };

  return { ...state, loading: reading, paste, review, close, choose, setOverride, patch, start };
}
