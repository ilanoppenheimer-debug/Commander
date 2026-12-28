import { coma } from '../../utils/portada';
import { PASTILLA } from './comun';

// «De 25 por lado, hoy»: 0 hasta los puestos, y Todos (elegir los puestos deja el límite para los pesos siguientes). Si son muchos, 0 y los cuatro más altos.
// Con más de tres números, sin el texto. Donde el largo no cabe, «De 25, hoy»: con tres números en un teléfono; con dos, solo en los angostos.
export function FilaLimite({ disco, puestos, limite, onElegir, porLado = true }) {
  const opciones = [...Array(puestos + 1).keys()];
  if (opciones.length > 5) opciones.splice(1, opciones.length - 5);
  const rotulo = `De ${coma(disco)}${porLado ? ' por lado' : ''}, hoy`;
  const tres = opciones.length === 3;
  const elegido = (on) => (on ? '!bg-ic-text !text-ic-bg' : '');
  return (
    <div data-fila-limite role="group" aria-label={rotulo} className="flex items-center justify-center gap-2 [@media(max-width:380px)]:gap-1 [@media(max-width:340px)]:!gap-0.5">
      {opciones.length <= 3 && (
        <span aria-hidden="true" className="min-w-0 mr-1 text-[13px] leading-tight text-ic-muted whitespace-nowrap">
          {porLado ? (
            <>
              <span data-largo className={tres ? 'max-[420px]:hidden' : 'max-[340px]:hidden'}>{rotulo}</span>
              <span data-corto className={tres ? 'hidden max-[420px]:inline' : 'hidden max-[340px]:inline'}>De {coma(disco)}, hoy</span>
            </>
          ) : rotulo}
        </span>
      )}
      {opciones.map((n) => <button key={n} type="button" className={`${PASTILLA} shrink-0 ${elegido(limite === n)}`} onClick={() => onElegir(n)}>{n}</button>)}
      <button type="button" className={`${PASTILLA} shrink-0 px-4 [@media(max-width:340px)]:px-2 ${elegido(limite == null)}`} onClick={() => onElegir(null)}>Todos</button>
    </div>
  );
}
