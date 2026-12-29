import { fmtShortDay, fmtHora } from '../../utils/dateFormat';

// Días del calendario (no bloques de 24 horas): lo de ayer en la noche es «ayer».
export const diasDeCalendario = (v, ahora = new Date()) => {
  const medianoche = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((medianoche(ahora) - medianoche(new Date(v))) / 86_400_000);
};
export { fmtHora };
export const hace = (v) => { const n = diasDeCalendario(v); return n <= 0 ? 'Hoy' : n === 1 ? 'Ayer' : `Hace ${n} días`; };
export const cuandoEnLista = (v) => { const n = diasDeCalendario(v); return `${n <= 0 ? 'Hoy' : n === 1 ? 'Ayer' : fmtShortDay(v)}, ${fmtHora(v)}`; };
