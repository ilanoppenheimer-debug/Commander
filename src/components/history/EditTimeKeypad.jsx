import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X } from 'lucide-react';
import { KeypadGrid } from '../keypad/KeypadGrid';
import { companionKind, isValidHr, HR_MIN, HR_MAX } from '../../utils/companion';
import { useAtras } from '../../utils/atras';
import { MAX_SECONDS } from '../keypad/useSecondsPad';

// Teclado de una serie de tiempo en el editor del historial (zona 6, H4): TIEMPO y, debajo, Dificultad | FC. Solo escribe en esta
// serie: no toca la configuración del ejercicio. La primera tecla de cada campo reemplaza lo que había.
const NIVELES = [['1', 'Baja', 'bg-int-green'], ['2', 'Media', 'bg-int-yellow'], ['3', 'Alta', 'bg-int-red']];
const dos = (n) => String(n).padStart(2, '0');
const mmss = (s) => `${Math.floor(s / 60)}:${dos(s % 60)}`;
const deDigitos = (d) => (parseInt(d.slice(0, -2) || '0', 10) * 60) + parseInt(d.slice(-2), 10);
const aDigitos = (s) => (s > 0 ? `${Math.floor(s / 60) || ''}${Math.floor(s / 60) ? dos(s % 60) : s % 60}` : '');
const signo = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

export function EditTimeKeypad({ set, original = '', configured, encabezado, nombre, onDelete, onSeconds, onCompanion, onClose, onNext }) {
  useAtras(onClose, { capa: 48 });
  const guardado = companionKind(set?.companionValue, configured);
  const [modo, setModo] = useState(guardado || configured || 'difficulty');
  const [campo, setCampo] = useState('seconds'); // 'seconds' | 'bpm'
  const [escrito, setEscrito] = useState({}); // lo tecleado en cada campo, mientras el teclado está abierto
  const secs = parseInt(set?.seconds, 10) || 0;
  const bpmGuardado = guardado === 'hr' ? String(set.companionValue) : '';
  const bpm = escrito.bpm ?? bpmGuardado;
  const tiempo = escrito.seconds !== undefined ? (escrito.seconds === '' ? '' : mmss(deDigitos(escrito.seconds))) : (secs > 0 ? mmss(secs) : '');
  const bpmInvalido = escrito.bpm !== undefined && escrito.bpm !== '' && !isValidHr(escrito.bpm);

  const escribirTiempo = (d) => { setEscrito((e) => ({ ...e, seconds: d })); onSeconds(d === '' ? '' : String(deDigitos(d))); };
  // Fuera de 30–250 no se guarda (un 2 se leería como dificultad): mientras tanto la serie conserva lo que tenía.
  const escribirBpm = (d) => {
    setEscrito((e) => ({ ...e, bpm: d }));
    if (d === '') onCompanion(companionKind(original, configured) === 'hr' ? '' : original); else onCompanion(isValidHr(d) ? d : original);
  };
  const digito = (d) => {
    if (campo === 'seconds') { const sig = `${escrito.seconds ?? ''}${d}`.replace(/^0+/, ''); if (sig.length <= 5 && deDigitos(sig || '0') <= MAX_SECONDS) escribirTiempo(sig || '0'); return; }
    const sig = `${escrito.bpm ?? ''}${d}`.replace(/^0+/, ''); if (sig.length <= 3) escribirBpm(sig);
  };
  // Borrar sobre algo guardado por encima del tope no puede dejar otro valor por encima: sigue quitando cifras.
  const borrarTiempo = () => {
    let d = (escrito.seconds ?? aDigitos(secs)).slice(0, -1);
    while (d && deDigitos(d) > MAX_SECONDS) d = d.slice(0, -1);
    escribirTiempo(d);
  };
  const borrar = () => (campo === 'seconds' ? borrarTiempo() : escribirBpm(bpm.slice(0, -1)));
  const limpiar = () => (campo === 'seconds' ? escribirTiempo('') : escribirBpm(''));
  const sumar = (n) => {
    if (campo === 'seconds') {
      const base = escrito.seconds !== undefined ? (escrito.seconds === '' ? 0 : deDigitos(escrito.seconds)) : secs;
      // Sumar no pasa el tope; si lo guardado ya lo supera, sumar lo deja como está (no lo recorta).
      const v = n > 0 ? Math.max(base, Math.min(MAX_SECONDS, base + n)) : Math.max(0, base + n);
      setEscrito((e) => ({ ...e, seconds: undefined })); onSeconds(v > 0 ? String(v) : ''); return;
    }
    const v = Math.min(HR_MAX, Math.max(HR_MIN, (parseInt(bpm, 10) || HR_MIN) + n));
    setEscrito((e) => ({ ...e, bpm: undefined })); onCompanion(String(v));
  };
  const elegirModo = (m) => { setModo(m); setEscrito((e) => ({ ...e, bpm: undefined })); setCampo(m === 'hr' ? 'bpm' : 'seconds'); };
  const pasos = campo === 'bpm' ? [-5, -1, 1, 5] : [-15, -5, 5, 15];

  const caja = (id, rotulo, texto) => (
    <button type="button" data-field={id} aria-pressed={campo === id} onClick={() => setCampo(id)}
      className={`h-20 min-w-0 rounded-2xl bg-ic-bg flex flex-col items-center justify-center ${campo === id ? 'border-2 border-volt' : 'border-[1.5px] border-ic-line'}`}>
      <span className="text-[11px] font-semibold tracking-[0.12em] text-ic-muted">{rotulo}</span>
      <span data-value className="font-cond font-extrabold text-[42px] leading-none">{texto || '—'}</span>
    </button>
  );

  return createPortal(
    <>
      <div data-testid="keypad-backdrop" className="fixed inset-0 z-[48] bg-black/60" onClick={onClose} />
      <div role="dialog" aria-label="Teclado" onClick={(e) => e.stopPropagation()} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)' }}
        className="fixed bottom-0 left-0 right-0 z-[49] mx-auto max-w-[480px] max-h-[100dvh] overflow-y-auto px-5 pt-3 rounded-t-3xl bg-ic-surface text-ic-text shadow-2xl">
        <div className="w-10 h-1 rounded-full bg-ic-line mx-auto mb-2.5" />
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            {encabezado}
            <div className="mt-1 font-cond font-extrabold text-[26px] leading-none uppercase line-clamp-2">{nombre}</div>
          </div>
          <span className="flex shrink-0 -mr-2.5">
            <button type="button" onClick={onDelete} aria-label="Borrar serie" className="w-11 h-11 flex items-center justify-center text-red-400"><Trash2 size={20} /></button>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="w-11 h-11 flex items-center justify-center text-ic-muted"><X size={20} strokeWidth={2.5} /></button>
          </span>
        </div>

        <div role="group" aria-label="Qué acompaña el tiempo" className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-ic-bg p-1">
          {[['difficulty', 'Dificultad'], ['hr', 'FC']].map(([id, rotulo]) => (
            <button key={id} type="button" aria-pressed={modo === id} onClick={() => elegirModo(id)} className={`h-10 rounded-full text-sm font-bold ${modo === id ? 'bg-ic-text text-ic-bg' : 'text-ic-muted'}`}>{rotulo}</button>
          ))}
        </div>

        <div className={`mt-2 grid gap-2 ${modo === 'hr' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {caja('seconds', 'TIEMPO', tiempo)}
          {modo === 'hr' && caja('bpm', 'BPM', bpm)}
        </div>
        {modo === 'hr' && bpmInvalido && <p role="alert" className="mt-1 text-[13px] text-int-red">La FC va de {HR_MIN} a {HR_MAX}. Así no se guarda.</p>}
        {modo === 'difficulty' && (
          <div role="group" aria-label="Dificultad" className="mt-2 grid grid-cols-3 gap-2">
            {NIVELES.map(([valor, texto, punto]) => {
              const elegido = guardado === 'difficulty' && String(set.companionValue) === valor;
              return (
                <button key={valor} type="button" aria-pressed={elegido} onClick={() => onCompanion(elegido ? '' : valor)}
                  className={`h-12 rounded-2xl flex items-center justify-center gap-2 text-[15px] border-[1.5px] ${elegido ? 'border-ic-text' : 'border-ic-line'}`}>
                  <span className={`w-3 h-3 rounded-full ${punto}`} />{texto}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-2 grid grid-cols-4 gap-2">
          {pasos.map((n) => <button key={n} type="button" onClick={() => sumar(n)} className="h-11 rounded-xl border-[1.5px] border-ic-line text-ic-muted font-cond font-extrabold text-xl active:scale-95">{signo(n)}</button>)}
        </div>
        <KeypadGrid theme="ic" activeField="reps" onDigit={digito} onDot={() => {}} onBackspace={borrar} onClearField={limpiar} onNext={onNext} onSave={onClose} />
      </div>
    </>,
    document.body,
  );
}
