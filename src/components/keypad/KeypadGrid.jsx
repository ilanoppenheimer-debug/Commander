import { useState } from 'react';
import { Check, Delete } from 'lucide-react';

// El grid lo comparten los dos teclados de la vista actual (CustomNumPad y SecondsNumPad: tema `classic`) y el de «Diseño nuevo» (tema `ic`). Solo cambian las
// clases y los rótulos; el comportamiento (borrado largo, «,» desactivado en enteros, SIG) es el mismo.
const THEMES = {
  classic: {
    base: 'rounded-xl font-bold transition-colors active:scale-95 select-none',
    tone: {
      orange: 'bg-accent-600 hover:bg-accent-500 active:bg-accent-700 text-black',
      green: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white',
      red: 'bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-red-300 border border-slate-700',
      plain: 'bg-slate-900 hover:bg-slate-800 active:bg-slate-700 text-slate-100 border border-slate-800',
    },
    wrap: 'px-4 pb-4 pt-1', row: 56, key: 'text-2xl h-14', ok: 'text-xl h-14', next: 'row-span-2 h-[calc(112px+0.5rem)] flex-col gap-1',
    backspace: 'h-14 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-red-300 font-bold text-xl active:scale-95 border border-slate-700 select-none',
    backspaceContent: '⌫', backspaceLabel: undefined, okContent: '✓', okLabel: undefined, dot: '.',
    nextSmall: 'text-[9px] uppercase tracking-widest font-black leading-none', nextBig: 'text-2xl font-black leading-none',
  },
  ic: {
    base: 'rounded-[14px] font-cond font-extrabold active:scale-95 select-none',
    tone: { orange: 'bg-ic-line text-ic-text', green: 'bg-volt text-ic-bg', plain: 'bg-ic-bg text-ic-text' },
    wrap: 'pt-2', row: 54, key: 'text-[28px] h-[54px]', ok: 'text-[28px] h-[54px]', next: 'row-span-2 h-full flex-col gap-1',
    backspace: 'h-[54px] flex items-center justify-center rounded-[14px] bg-ic-bg text-ic-muted active:scale-95 select-none',
    backspaceContent: <Delete size={24} aria-hidden="true" />, backspaceLabel: 'Borrar', okContent: <Check size={26} strokeWidth={3} aria-hidden="true" />, okLabel: 'Listo', dot: ',',
    nextSmall: 'text-sm tracking-[0.12em] leading-none', nextBig: 'text-3xl leading-none',
  },
};

const Btn = ({ theme, onClick, children, accent = 'plain', className = '', label }) => (
  <button onClick={onClick} aria-label={label} className={`flex items-center justify-center ${theme.base} ${theme.tone[accent]} ${className}`}>
    {children}
  </button>
);

export const KeypadGrid = ({ activeField, integerOnly = false, theme: themeName = 'classic', onDigit, onDot, onBackspace, onClearField, onNext, onSave }) => {
  const theme = THEMES[themeName];
  const [bsTimer, setBsTimer] = useState(null);

  const handleBsDown = () => {
    const timer = setTimeout(() => {
      setBsTimer('cleared');
      onClearField();
      if (navigator.vibrate) navigator.vibrate([30, 50, 30]);
    }, 600);
    setBsTimer(timer);
  };

  const handleBsUp = () => {
    if (bsTimer === 'cleared') { setBsTimer(null); return; }
    if (bsTimer) { clearTimeout(bsTimer); setBsTimer(null); onBackspace(); }
  };

  const dotDisabled = integerOnly || activeField === 'reps';

  return (
    <div className={theme.wrap}>
      {/* 4-col grid, rows 1-4 */}
      <div className="grid grid-cols-4 gap-2" style={{ gridTemplateRows: `repeat(4, ${theme.row}px)` }}>
        {/* Row 1: 7 8 9 ← */}
        <Btn theme={theme} onClick={() => onDigit('7')} className={theme.key}>7</Btn>
        <Btn theme={theme} onClick={() => onDigit('8')} className={theme.key}>8</Btn>
        <Btn theme={theme} onClick={() => onDigit('9')} className={theme.key}>9</Btn>
        <button
          onPointerDown={handleBsDown}
          onPointerUp={handleBsUp}
          onPointerLeave={handleBsUp}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={theme.backspaceLabel}
          className={theme.backspace}
        >
          {theme.backspaceContent}
        </button>

        {/* Row 2: 4 5 6  NEXT (rowspan 2) */}
        <Btn theme={theme} onClick={() => onDigit('4')} className={theme.key}>4</Btn>
        <Btn theme={theme} onClick={() => onDigit('5')} className={theme.key}>5</Btn>
        <Btn theme={theme} onClick={() => onDigit('6')} className={theme.key}>6</Btn>
        {/* SIGUIENTE spans rows 2+3 — solo tiene sentido cuando hay más de un campo entre
            los que saltar (CustomNumPad). Sin onNext (SecondsNumPad, un solo campo), el
            slot queda como placeholder inerte en vez de un botón sin handler — mismo
            grid, mismo flujo, sin duplicar el layout para un caso de un componente. */}
        {onNext ? (
          <Btn
            theme={theme}
            onClick={onNext}
            accent="orange"
            className={theme.next}
          >
            <span className={theme.nextSmall}>SIG</span>
            <span className={theme.nextBig}>→</span>
          </Btn>
        ) : (
          <div className="row-span-2" aria-hidden="true" />
        )}

        {/* Row 3: 1 2 3 (col 4 occupied by SIGUIENTE) */}
        <Btn theme={theme} onClick={() => onDigit('1')} className={theme.key}>1</Btn>
        <Btn theme={theme} onClick={() => onDigit('2')} className={theme.key}>2</Btn>
        <Btn theme={theme} onClick={() => onDigit('3')} className={theme.key}>3</Btn>

        {/* Row 4: .  0 0  ✓ */}
        <Btn
          theme={theme}
          onClick={dotDisabled ? undefined : onDot}
          className={`${theme.key} ${dotDisabled ? 'opacity-25 pointer-events-none' : ''}`}
        >
          {theme.dot}
        </Btn>
        <Btn theme={theme} onClick={() => onDigit('0')} className={`col-span-2 ${theme.key}`}>0</Btn>
        <Btn theme={theme} onClick={onSave} accent="green" className={theme.ok} label={theme.okLabel}>{theme.okContent}</Btn>
      </div>
    </div>
  );
};
