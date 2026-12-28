import { coma } from '../../utils/portada';

const BORDE = { red: 'border-int-red', blue: 'border-int-blue', yellow: 'border-int-yellow', green: 'border-int-green', white: 'border-ic-text', grey: 'border-ic-faint' };
const GRANDES = { kg: 10, lb: 10 }; // desde este peso el anillo es grande (kg: 25·20·15·10; lb: 45·35·25·10)
const GRANDE = 'w-[76px] h-[76px] border-[8px] text-2xl [@media(max-height:700px)]:w-[66px] [@media(max-height:700px)]:h-[66px] [@media(max-height:700px)]:border-[7px]';
const CHICO = 'w-[54px] h-[54px] border-[3px] text-base [@media(max-height:700px)]:w-12 [@media(max-height:700px)]:h-12';

// Discos como anillos: grandes arriba y chicos aparte. `botones(p)` da las props de cada uno.
export function Anillos({ discos, unit, color, botones }) {
  const orden = [...discos].sort((a, b) => b - a);
  const filas = [orden.filter((p) => p >= GRANDES[unit]), orden.filter((p) => p < GRANDES[unit])];
  return (
    <div className="flex flex-col gap-4 [@media(max-height:700px)]:gap-2">
      {filas.map((fila, i) => fila.length > 0 && (
        <div key={i} className="grid grid-cols-4 gap-y-3 [@media(max-height:700px)]:gap-y-1.5 justify-items-center items-center">
          {fila.map((p) => {
            const { apagado, extra, ...props } = botones(p);
            return (
              <button
                key={p} type="button" {...props}
                className={`${i === 0 ? GRANDE : CHICO} flex flex-col items-center justify-center rounded-full font-cond font-extrabold leading-none active:scale-95 ${apagado ? '!border-2 border-dashed border-ic-line text-ic-faint' : `${BORDE[color(p)]} text-ic-text`}`}
              >
                <span className={apagado ? 'line-through' : ''}>{coma(p)}</span>
                {extra && <span className="text-[11px] font-bold text-volt">{extra}</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
