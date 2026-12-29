import { fmtShortDay, fmtShortDayTime } from '../../utils/dateFormat';

// La confirmación de restaurar en dos columnas. Los datos y los textos vienen de services/restore.
export function Comparacion({ intro, ahora, respaldo, menos, avisos }) {
  const fila = (nombre, a, b) => (
    <tr><th scope="row" className="py-1 text-left font-normal">{nombre}</th><td className="py-1 pl-3 text-right font-cond font-extrabold text-xl text-ic-text whitespace-nowrap">{a}</td><td className="py-1 pl-3 text-right font-cond font-extrabold text-xl text-ic-text whitespace-nowrap">{b}</td></tr>
  );
  return (
    <div className="flex flex-col gap-3">
      <p>{respaldo.cuando ? `Respaldo del ${fmtShortDayTime(respaldo.cuando)}` : 'Respaldo sin fecha'}</p>
      <table className="w-full">
        <thead><tr className="text-[13px]"><td /><th scope="col" className="pl-3 text-right font-normal">Ahora</th><th scope="col" className="pl-3 text-right font-normal">Respaldo</th></tr></thead>
        <tbody>
          {fila('Sesiones', ahora.sesiones, respaldo.sesiones)}
          {fila('Última sesión', ahora.ultima ? fmtShortDay(ahora.ultima) : '—', respaldo.ultima ? fmtShortDay(respaldo.ultima) : '—')}
        </tbody>
      </table>
      {menos && <p className="font-semibold text-ic-text">{menos}</p>}
      {avisos.map((a) => <p key={a} className="font-semibold text-ic-text">{a}</p>)}
      <p>{intro}</p>
    </div>
  );
}
