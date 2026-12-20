// Cronómetro de la serie de tiempo (diseño nuevo): cuerpo, corona arriba y botón lateral, dibujo propio en SVG. El interior cambia con el estado:
//   idle → play volt · countdown → el número de la cuenta · running → arco volt que avanza + STOP (detiene sin guardar: queda pendiente) · repeat → Repetir.
// `progress` (0-1) es lo que avanzó el arco. Decorativo salvo por el botón que lo envuelve (TimedCurrentSet).
const R = 29; // radio del anillo interior
const arcPath = (frac) => {
  const f = Math.min(0.9999, Math.max(0.001, frac));
  const a = f * 2 * Math.PI;
  const x = 50 + R * Math.sin(a); const y = 50 - R * Math.cos(a);
  return `M 50 ${50 - R} A ${R} ${R} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
};

export function StopwatchClock({ state, countdown = 0, progress = 0, dimmed = false }) {
  return (
    <svg viewBox="0 0 100 100" className="w-[146px] h-[146px] shrink-0" aria-hidden="true" data-clock={state}>
      <rect x="42" y="2" width="16" height="8" rx="2" className="fill-ic-text" />
      <rect x="47" y="9" width="6" height="7" className="fill-ic-text" />
      <rect x="76" y="16" width="14" height="6" rx="2" transform="rotate(45 83 19)" className="fill-ic-text" />
      <circle cx="50" cy="55" r="41" className="fill-ic-bg stroke-ic-text" strokeWidth="5" transform="translate(0 -5)" />
      <g transform="translate(0 0)">
        <circle cx="50" cy="50" r={R} fill="none" className={dimmed ? 'stroke-ic-faint' : 'stroke-ic-line'} strokeWidth="9" />
        {state === 'running' && (
          <>
            <path d={arcPath(progress)} fill="none" className="stroke-volt" strokeWidth="9" strokeLinecap="round" data-arc />
            <rect x="42" y="42" width="16" height="16" rx="3" className="fill-ic-text" data-stop />
          </>
        )}
        {state === 'idle' && <path d="M 43 36 L 66 50 L 43 64 Z" className="fill-volt" />}
        {state === 'countdown' && (
          <text x="50" y="62" textAnchor="middle" className="fill-ic-text font-cond" style={{ fontSize: 38, fontWeight: 800 }}>{countdown}</text>
        )}
        {state === 'repeat' && (
          <g transform="translate(33 33) scale(1.42)" className="stroke-ic-muted" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </g>
        )}
      </g>
    </svg>
  );
}

export { arcPath };
