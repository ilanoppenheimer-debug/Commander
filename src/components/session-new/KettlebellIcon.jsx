// Pesa rusa rellena: trazos exactos de docs/design/zona1-sesion/dibujos-carga/svg/pesa-rusa.svg, con el color del texto. Un solo dibujo para el botón central de la barra
// («Ir a la serie en curso») y para el dibujo de la carga (LoadDrawing).
export function KettlebellIcon({ size = 44, ...props }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...props}>
      <path d="M7 11.5 L6.3 5.6 Q6 2.6 9 2.6 H15 Q18 2.6 17.7 5.6 L17 11.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="12" cy="15" r="7" />
      <rect x="7.6" y="20.2" width="8.8" height="2.2" rx=".7" />
    </svg>
  );
}
