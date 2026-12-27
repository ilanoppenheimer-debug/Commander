import { coma } from '../../utils/portada';
import { mesDe } from '../../utils/progresoData';

const peldanos = (puntos) => puntos.map(([x, y], i) => (i ? `H${x}V${y}` : `M${x} ${y}`)).join('');

// La de la tarjeta de la última marca: cómo subió ese récord, sin números.
export function EscaleraCorta({ valores, className }) {
  if (valores.length < 2) return null;
  const min = Math.min(...valores);
  const alto = Math.max(...valores) - min || 1;
  const puntos = valores.map((v, i) => [4 + (i * 98) / (valores.length - 1), 56 - ((v - min) / alto) * 44]);
  const [fx, fy] = puntos.at(-1);
  return (
    <svg aria-hidden="true" data-testid="escalera-corta" width="112" height="62" viewBox="0 0 112 62" className={`h-auto w-[112px] max-[359px]:w-[76px] min-w-0 shrink ${className}`}>
      <path d={`${peldanos(puntos)}V62H4Z`} fill="currentColor" opacity="0.1" />
      <path d={peldanos(puntos)} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={fx} cy={fy} r="5" className="fill-ic-surface" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

// La escalera en el tiempo: cada récord desde el primero hasta hoy, con los meses abajo. Solo llevan número el primero y el
// último; el último va en volt si es de la última sesión.
export function EscaleraTiempo({ records, hoy = Date.now() }) {
  const [primero, ultimo] = [records[0], records.at(-1)];
  const solo = records.length === 1;
  const fin = Math.max(hoy, ultimo.t);
  const x = (t) => (solo || fin === primero.t ? 162 : 16 + ((t - primero.t) / (fin - primero.t)) * 292);
  const alto = ultimo.peso - primero.peso || 1;
  const y = (peso) => (solo ? 80 : 140 - ((peso - primero.peso) / alto) * 104);
  const puntos = records.map((r) => [x(r.t), y(r.peso)]);
  const linea = `${peldanos(puntos)}H308`;
  const meses = solo ? [[162, mesDe(primero.t)]] : [0, 1, 2, 3].map((i) => {
    const t = primero.t + ((fin - primero.t) * i) / 3;
    return [30 + i * 88, mesDe(t, fin - primero.t > 330 * 86400000)];
  }).filter(([, m], i, todos) => !i || m !== todos[i - 1][1]);
  const numero = (r, destacado) => (
    <text x={Math.min(304, Math.max(20, x(r.t)))} y={y(r.peso) - 13} textAnchor="middle" className={`font-cond font-extrabold ${destacado ? (r.ultima ? 'fill-volt' : 'fill-ic-text') : 'fill-ic-text'}`} fontSize={destacado ? 22 : 18}>{coma(r.peso)}</text>
  );
  return (
    <svg aria-hidden="true" data-testid="escalera-tiempo" viewBox="0 0 324 176" className="mt-1 block w-full h-[min(170px,26vh)] shrink-0 text-ic-text">
      {!solo && <path d={`${linea}V154H16Z`} fill="currentColor" opacity="0.06" />}
      {!solo && <path d={linea} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />}
      {puntos.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={i === puntos.length - 1 ? 6 : 4.5} className={`fill-ic-surface ${i === puntos.length - 1 && ultimo.ultima ? 'stroke-volt' : 'stroke-ic-text'}`} strokeWidth="2.5" />)}
      {!solo && numero(primero, false)}
      {numero(ultimo, true)}
      {meses.map(([mx, m]) => <text key={mx} x={mx} y="171" textAnchor="middle" fontSize="12" className="fill-ic-muted">{m.toLowerCase()}</text>)}
    </svg>
  );
}
