import { useEffect, useRef, useState } from 'react';
import { readRoutine, applyRoutine, defaultSaveMode } from '../utils/routineImport/flow';
import { looksLikeRoutine, namesToAsk } from '../components/coach/coachText';
import { useSessionStore } from '../stores/sessionStore';
import { readReady, writeReady, clearReady, subscribeReady, withReadyLock, shownState, needsReview, validDecisions } from '../utils/routineImport/readyRoutine';

const CLOSED = { step: null };
const ACTIVE = 'Hay una sesión en curso. Termínala antes de iniciar otra.';
const GONE = 'Esta rutina ya no está lista: se inició o se descartó en otra ventana.';
const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const reviewState = (reading, queue, extra = {}) => ({
  step: queue.length ? 'names' : 'review', reading, queue, index: 0, overrides: {}, measurement: {}, equipment: {},
  saveMode: defaultSaveMode(reading), applying: false, error: null, replacing: null, ...extra,
});

// Estado del flujo «pegar → nombres → revisión → iniciar» y de la rutina lista (zona 5). Vive en App. El texto pegado solo está
// en memoria salvo que el atleta la deje lista; en la base solo escribe applyRoutine al iniciar.
export function useCoachImport({ notify, onActive }) {
  const [state, setState] = useState(CLOSED);
  const [reading, setReading] = useState(false);
  const [ready, setReady] = useState(readReady);
  const [readyBusy, setReadyBusy] = useState(false);
  const readyRunning = useRef(false);
  useEffect(() => subscribeReady(() => setReady(readReady())), []);
  const seq = useRef(0); // cerrar el flujo descarta lo que se estaba leyendo
  const busy = useRef(false);
  const patch = (p) => setState((s) => ({ ...s, ...p }));

  const close = () => { seq.current += 1; setState(CLOSED); };
  // Con otra sesión en curso no se inicia nada: se cierra el flujo y se entra a la abierta.
  const enSesionAbierta = () => {
    if (!useSessionStore.getState().session) return false;
    close();
    onActive?.();
    return true;
  };
  const openPaste = (extra) => setState((s) => ({ step: 'paste', text: '', notice: null, errors: [], focus: s.focus || 0, ...extra }));

  const process = async (raw, mine, { fromClipboard }) => {
    const r = await readRoutine(raw);
    if (mine !== seq.current || enSesionAbierta()) return;
    if (!r.ok) {
      if (fromClipboard && !looksLikeRoutine(raw)) openPaste({ notice: 'not-routine' });
      else openPaste({ text: raw, errors: r.errors });
      return;
    }
    setState(reviewState(r, namesToAsk(r), { source: raw, readyId: null }));
  };

  // `readText` se llama en el mismo toque (antes de cualquier espera). `focusOnFail`: el botón PEGAR de la hoja.
  const paste = async ({ focusOnFail = false } = {}) => {
    if (busy.current || enSesionAbierta()) return;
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

  // En la revisión.
  const setOverride = (coachName, name) => setState((s) => ({ ...s, overrides: { ...s.overrides, [coachName]: name }, error: null }));

  // Aplica y parte la sesión. Con `readyId`, primero vuelve a leer lo guardado (otra copia pudo iniciarla) y la borra solo si partió.
  const apply = async (r, decisions, readyId) => {
    // Un solo aviso con lo del bloque, DESPUÉS de partir: al iniciar sale el aviso de volumen y el toast es uno solo.
    const messages = [];
    let settled = false;
    const flush = () => setTimeout(() => { if (messages.length) notify(messages.splice(0).join(' · '), 'info', 6000); }, 100);
    const onBlockMessage = (m) => { messages.push(m); if (settled) flush(); };
    const run = async () => {
      if (readyId && readReady()?.id !== readyId) return { ok: false, reason: 'gone' };
      const result = await applyRoutine(r, decisions, { onBlockMessage });
      if (result.ok && readyId) clearReady(readyId);
      return result;
    };
    const result = await (readyId ? withReadyLock(run) : run());
    settled = true;
    flush();
    return result;
  };
  const failure = (result) => ({ 'active-session': ACTIVE, gone: GONE }[result.reason] || `No se pudo iniciar: ${result.message}`);

  const start = async () => {
    if (state.applying || enSesionAbierta()) return;
    const mine = seq.current;
    patch({ applying: true, error: null, replacing: null });
    const { reading: r, saveMode, overrides, measurement, equipment, readyId } = state;
    const result = await apply(r, { saveMode, overrides, measurement, equipment }, readyId);
    if (mine !== seq.current) return;
    if (result.ok) { close(); return; }
    if (result.reason === 'active-session' && enSesionAbierta()) return;
    if (result.reason === 'busy') { patch({ applying: false }); return; }
    patch({ applying: false, error: failure(result) });
  };

  // «Dejar lista para después»: lo único que escribe es localStorage. Si ya hay otra, primero pregunta.
  const saveForLater = ({ replace = false } = {}) => {
    const { reading: r, source, saveMode, overrides, measurement, equipment, readyId } = state;
    const other = readReady();
    if (other && other.id !== readyId && !replace) { patch({ replacing: other.name }); return; }
    const routineId = r.parsed.id;
    const saved = writeReady({
      id: readyId || unique(), savedAt: new Date().toISOString(), text: source, name: r.parsed.name, count: r.parsed.exercises.length,
      routineId, decisions: { saveMode, overrides, measurement, equipment }, seen: shownState(r, { overrides, routineId }),
    });
    if (saved) close();
    else patch({ replacing: null, error: 'No se pudo guardar la rutina para después' });
  };

  // Tocar la rutina lista: se vuelve a leer contra los datos de ahora. Si algo cambió y toca decidirlo, abre la revisión.
  const startReady = async () => {
    if (readyRunning.current || busy.current || enSesionAbierta()) return;
    const stored = readReady();
    if (!stored || stored.id !== ready?.id) { setReady(stored); notify(GONE, 'error'); return; }
    busy.current = true; // mientras se relee la lista no parte otra lectura (PEGAR OTRA), que se perdería al iniciar
    readyRunning.current = true;
    setReadyBusy(true);
    const mine = seq.current;
    try {
      const r = await readRoutine(stored.text);
      if (mine !== seq.current || enSesionAbierta()) return;
      if (!r.ok) { openPaste({ text: stored.text, errors: r.errors }); return; }
      r.parsed = { ...r.parsed, id: stored.routineId }; // reintentar no crea otra plantilla
      const { decisions, lost } = await validDecisions(r, stored.decisions);
      const queue = namesToAsk(r).filter((n) => !decisions.overrides[n]);
      if (lost || queue.length || needsReview(stored.seen, shownState(r, { overrides: decisions.overrides, routineId: stored.routineId }))) {
        setState(reviewState(r, queue, { ...decisions, source: stored.text, readyId: stored.id }));
        return;
      }
      const result = await apply(r, decisions, stored.id);
      if (result.reason === 'active-session' && enSesionAbierta()) return;
      if (!result.ok && result.reason !== 'busy') notify(failure(result), 'error');
    } catch (e) {
      notify(`No se pudo iniciar: ${e.message}`, 'error');
    } finally {
      readyRunning.current = false;
      busy.current = false;
      setReadyBusy(false);
    }
  };

  const discardReady = (id) => clearReady(id);

  return { ...state, loading: reading, paste, review, close, choose, setOverride, patch, start, saveForLater, ready, readyBusy, startReady, discardReady };
}
