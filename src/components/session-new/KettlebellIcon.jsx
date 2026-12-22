// Pesa rusa (dibujo propio): manilla ancha arriba, cuerpo redondo y base plana. Trazo, sin relleno, con el color del texto. Un solo dibujo para el botón central de la barra
// («Ir a la serie en curso») y para el dibujo de la carga (LoadDrawing).
export function KettlebellIcon({ size = 44, ...props }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M8.5 12V8.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3V12" />
      <circle cx="16" cy="19" r="8" />
      <path d="M10 27.5h12" />
    </svg>
  );
}
