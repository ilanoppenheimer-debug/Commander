// Fila de opciones como botones seleccionables (un toque): título a la izquierda arriba y chips debajo. El elegido lleva borde blanco (como la
// dificultad de la serie de tiempo); `aria-pressed` lo marca para lectores. `onPick(value)` se llama con TODO toque, también sobre el elegido
// (quien la usa decide si repetir es no hacer nada o quitar la elección).
export function ChipRow({ title, options, value, onPick, label }) {
  return (
    <div className="py-3 border-b border-ic-line">
      <div className="text-[17px] mb-2">{title}</div>
      <div role="group" aria-label={label || title} className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value} type="button" aria-pressed={on} onClick={() => onPick(o.value)}
              className={`min-h-[44px] px-4 rounded-2xl border-[1.5px] text-[15px] font-semibold ${on ? 'border-ic-text text-ic-text' : 'border-ic-line text-ic-muted'}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
