export const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 7) return `hace ${days}d`;
  if (days < 30) return `hace ${Math.floor(days / 7)}sem`;
  return `hace ${Math.floor(days / 30)}m`;
};

// Formato de fechas y números de toda la app: español de Chile, hora en 24 h.
// es-CL por sí solo muestra 12 h con "a. m./p. m." en Chromium ("27-11-2026, 7:02:48 p. m."), por eso se fuerza h23.
// La zona horaria es la del dispositivo (no se fija).
export const LOCALE = 'es-CL';

const toDate = (v) => (v instanceof Date ? v : new Date(v));

export const fmtDateTime = (v) => toDate(v).toLocaleString(LOCALE, { hourCycle: 'h23' });
export const fmtDate = (v, opts) => toDate(v).toLocaleDateString(LOCALE, opts);
// «20 dic» (con año solo si no es el actual) y «20 dic 18:40», para comparar de un vistazo.
export const fmtShortDay = (v) => {
  const d = toDate(v);
  return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }).replace(/[.-]/g, ' ').replace(/ +/g, ' ').trim();
};
export const fmtHora = (v) => toDate(v).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const fmtShortDayTime = (v) => `${fmtShortDay(v)} ${toDate(v).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`;
export const fmtNumber = (n) => Number(n).toLocaleString(LOCALE);

// ── Textos exportados (al Coach, reporte de sesión/bloque, compartir) ────────────────────────────────────────────────
// Su formato lo fija el Contrato y NO sigue al de la UI: se mantiene exactamente el de antes (es-ES para el volumen:
// "2412 kg·rep" sin separador de miles hasta 4 cifras). No cambiarlo con LOCALE.
export const fmtExportNumber = (n) => Number(n).toLocaleString('es-ES');
