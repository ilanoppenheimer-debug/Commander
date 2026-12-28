import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calculator, Trash2, X } from 'lucide-react';
import { KeypadGrid } from '../keypad/KeypadGrid';
import { applyDelta, getIncrementsFor } from '../keypad/keypadConfig';
import { useLongPress } from '../../hooks/useLongPress';
import { fmtEs, typeBadge } from './format';
import { isUnsetRpe } from '../../utils/rpe';
import { typeDigit, typeDot } from './keypadRules';
import { useCalculatorStore } from '../../stores/calculatorStore';
import { DiscPanel, DISC_EQUIPMENT } from './DiscPanel';
import { ForcePanel } from './ForcePanel';
import { useAtras, atrasManda } from '../../utils/atras';

const FIELDS = [['weight', 'KG'], ['reps', 'REPS'], ['rpe', 'RPE']];
const signed = (sign, v) => `${sign}${String(v).replace('.', ',')}`;
const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };

// Teclado de «Diseño nuevo» (zona 2). Habla el mismo API del hook que CustomNumPad, con dos cosas más: `replaceOnType` (la primera tecla reemplaza lo que
// puso la app) y la papelera de la serie. El de la vista actual no cambia.
export function CustomNumPadNew({ open, set, exerciseName, equipment, globalOverrides, activeField, setIndex, prevSet, replaceOnType = [], onChange, onSave, onClose, onNext, onSwitchField, onDelete, onSaveIncrement, barUnit = 'kg', inventory, barWeight, oneRM = null, encabezado = null, sinCalculadora = false }) {
  const [shouldRender, setShouldRender] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);
  const [selector, setSelector] = useState(null); // 'small' | 'large' | null
  const [panel, setPanel] = useState(false); // calculadora del campo activo: cerrada por defecto

  // «Atrás»: primero el selector de incrementos, después el teclado. Sin preguntar.
  useAtras(() => (selector ? setSelector(null) : onClose()), { capa: 48, activo: !!open });
  useEffect(() => {
    let timer;
    if (open) { setShouldRender(true); timer = setTimeout(() => setAnimateIn(true), 10); }
    else { setAnimateIn(false); timer = setTimeout(() => setShouldRender(false), 220); }
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!shouldRender) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [shouldRender]);

  useEffect(() => { setSelector(null); }, [activeField, setIndex]);
  // Las 6 horas de los límites de discos se revisan al abrir el teclado (sin contar como uso).
  useEffect(() => { if (open && !sinCalculadora) useCalculatorStore.getState().revisar(false); }, [open, sinCalculadora]);

  const current = String(set?.[activeField] ?? '');
  const replace = replaceOnType.includes(activeField);
  const write = (value, ms = 12) => { if (value === null) return; onChange(activeField, value); buzz(ms); };
  const digit = (d) => write(typeDigit(current, d, activeField, replace));
  const dot = () => write(typeDot(current, activeField, replace));
  const backspace = () => write(current.slice(0, -1));
  const clear = () => onChange(activeField, '');

  // Teclado físico. Con el selector de incrementos abierto no escribe, y Escape cierra solo el selector.
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === 'Escape' && atrasManda()) return; // llega como «atrás»; cancelarlo lo bloquearía
      if (selector) {
        if (e.key === 'Escape') { setSelector(null); e.preventDefault(); }
        return;
      }
      if (e.key >= '0' && e.key <= '9') digit(e.key);
      else if (e.key === '.' || e.key === ',') dot();
      else if (e.key === 'Backspace') backspace();
      else if (e.key === 'Tab' || e.key === 'Enter') onNext();
      else if (e.key === 'Escape') onClose();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const increments = getIncrementsFor(activeField, equipment, null, globalOverrides);
  // El peso se guarda por implemento: sin implemento no hay dónde, así que ahí no se abre el selector.
  const canChoose = activeField !== 'weight' || !!equipment;
  const longSmall = useLongPress(() => { if (canChoose) setSelector('small'); }, 500);
  const longLarge = useLongPress(() => { if (canChoose) setSelector('large'); }, 500);

  if (!shouldRender) return null;

  const badge = typeBadge(set?.type);
  // KG → discos; REPS y RPE → fuerza (solo con 1RM de referencia).
  // `encabezado` y `sinCalculadora` son del editor del historial (zona 6): sin ellos el teclado es el de la sesión.
  const calculator = sinCalculadora ? null : activeField === 'weight' ? (DISC_EQUIPMENT.includes(equipment) ? 'discs' : null) : (oneRM > 0 ? 'force' : null);
  const chip = (sign, size, press) => {
    const { wasTriggered, ...handlers } = press;
    return (
      <button type="button" {...handlers} onClick={() => { if (!wasTriggered()) write(String(applyDelta(set?.[activeField], sign === '+' ? increments[size] : -increments[size], activeField)), 18); }}
        className="h-11 rounded-xl border-[1.5px] border-ic-line text-ic-muted font-cond font-extrabold text-xl select-none active:scale-95">
        {signed(sign === '+' ? '+' : '−', increments[size])}
      </button>
    );
  };

  return createPortal(
    <>
      <div data-testid="keypad-backdrop" className="fixed inset-0 z-[48] bg-black/60 transition-opacity duration-200" style={{ opacity: animateIn ? 1 : 0, pointerEvents: animateIn ? 'auto' : 'none' }} onClick={onClose} />
      <div role="dialog" aria-label="Teclado" onClick={(e) => e.stopPropagation()} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)' }}
        className={`fixed bottom-0 left-0 right-0 z-[49] mx-auto max-w-[480px] px-5 pt-3 rounded-t-3xl bg-ic-surface text-ic-text shadow-2xl transition-transform duration-200 ${animateIn ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="w-10 h-1 rounded-full bg-ic-line mx-auto mb-2.5" />
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            {encabezado ?? <div className="flex items-center gap-2">
              {badge && <span className={`w-[22px] h-[22px] shrink-0 rounded-[5px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${badge.cls}`}>{badge.label}</span>}
              <span className="text-xs font-bold tracking-[0.14em] text-ic-muted whitespace-nowrap">SERIE {setIndex}</span>
              <span className="text-[13px] text-ic-muted truncate">· {prevSet ? `Anterior ${fmtEs(prevSet.weight) || '—'} × ${prevSet.reps || '?'}` : 'Primera serie'}</span>
            </div>}
            <div className={`mt-1 font-cond font-extrabold text-[26px] leading-none uppercase ${encabezado ? 'line-clamp-2' : 'truncate'}`}>{exerciseName}</div>
          </div>
          <span className="flex shrink-0 -mr-2.5">
            <button type="button" onClick={onDelete} aria-label="Borrar serie" className="w-11 h-11 flex items-center justify-center text-red-400"><Trash2 size={20} /></button>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="w-11 h-11 flex items-center justify-center text-ic-muted"><X size={20} strokeWidth={2.5} /></button>
          </span>
        </div>

        {panel && calculator === 'discs' && <DiscPanel equipment={equipment} weight={set?.weight} unit={barUnit} inventory={inventory} barWeight={barWeight} capa={48} activo={!selector} onPick={(w) => { onChange('weight', w); buzz(12); }} />}
        {panel && calculator === 'force' && <ForcePanel oneRM={oneRM} reps={set?.reps} rpe={set?.rpe} equipment={equipment} onPick={(w) => { onChange('weight', w); onSwitchField('weight'); }} />}

        <div className={`grid grid-cols-3 gap-2 ${panel && calculator ? 'mt-2' : 'mt-3'}`}>
          {FIELDS.map(([field, label]) => {
            const active = field === activeField;
            const raw = String(set?.[field] ?? '');
            // Un RPE sin anotar (las series nacen con 0) se ve «—». Solo lo que se ve: el valor y lo que escriben las teclas no cambian.
            const text = field === 'rpe' && isUnsetRpe(raw) ? '' : active ? raw.replace('.', ',') : fmtEs(raw);
            return (
              <div key={field} className="relative min-w-0">
              <button type="button" onClick={() => onSwitchField(field)} aria-pressed={active} data-field={field}
                className={`w-full h-20 min-w-0 rounded-2xl bg-ic-bg flex flex-col items-center justify-center ${active ? 'border-2 border-volt' : 'border-[1.5px] border-ic-line'}`}>
                <span className="text-[11px] font-semibold tracking-[0.12em] text-ic-muted">{label}</span>
                <span className={`font-cond font-extrabold leading-none whitespace-nowrap ${text.length > 6 ? 'text-[28px]' : 'text-[42px]'}`}>
                  <span data-value>{text || '—'}</span>{active && <span aria-hidden="true" className="inline-block w-0.5 h-8 bg-volt ml-1 -mb-1 animate-pulse" />}
                </span>
              </button>
              {active && calculator && (
                // Zona de toque de 44 px en la esquina; el círculo (28 px) queda a la derecha de la etiqueta. Es hermano del campo: no lo cambia.
                <button type="button" onClick={() => setPanel((v) => !v)} aria-label="Calculadora" aria-expanded={panel} className="absolute top-0 right-0 w-11 h-11 flex items-start justify-end p-1">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center ${panel ? 'bg-volt text-ic-bg' : 'bg-ic-surface text-ic-text'}`}><Calculator size={15} aria-hidden="true" /></span>
                </button>
              )}
              </div>
            );
          })}
        </div>

        <div className="mt-2 grid grid-cols-4 gap-2">
          {chip('-', 'large', longLarge)}{chip('-', 'small', longSmall)}{chip('+', 'small', longSmall)}{chip('+', 'large', longLarge)}
        </div>

        {selector && (
          <>
            <div className="fixed inset-0 z-[60] bg-black/50" onClick={() => setSelector(null)} />
            <div role="dialog" aria-label={`Incremento ${selector === 'small' ? 'chico' : 'grande'}`} className="fixed bottom-28 left-4 right-4 z-[61] max-w-sm mx-auto rounded-2xl border border-ic-line bg-ic-surface p-3">
              <div className="text-xs font-bold tracking-[0.14em] text-ic-muted mb-2">INCREMENTO {selector === 'small' ? 'CHICO' : 'GRANDE'}</div>
              <div className="grid grid-cols-3 gap-2">
                {increments.options.map((opt) => (
                  <button key={opt} type="button" aria-pressed={opt === increments[selector]} onClick={() => { onSaveIncrement(activeField, selector, opt); setSelector(null); }}
                    className={`h-12 rounded-xl border-2 bg-ic-bg text-ic-text font-cond font-extrabold text-xl ${opt === increments[selector] ? 'border-white' : 'border-transparent'}`}>±{String(opt).replace('.', ',')}</button>
                ))}
              </div>
            </div>
          </>
        )}

        <KeypadGrid theme="ic" activeField={activeField} onDigit={digit} onDot={dot} onBackspace={backspace} onClearField={clear} onNext={onNext} onSave={onSave} />
      </div>
    </>,
    document.body
  );
}
