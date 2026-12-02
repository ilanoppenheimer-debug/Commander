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
export const fmtNumber = (n) => Number(n).toLocaleString(LOCALE);

// ── Textos exportados (al Coach, reporte de sesión/bloque, compartir) ────────────────────────────────────────────────
// Su formato lo fija el Contrato y NO sigue al de la UI: se mantiene exactamente el de antes (es-ES para el volumen:
// "2412 kg·rep" sin separador de miles hasta 4 cifras; es-CL para la fecha corta de compartir). No cambiarlos con LOCALE.
export const fmtExportNumber = (n) => Number(n).toLocaleString('es-ES');
export const fmtExportDate = (v) => toDate(v).toLocaleDateString('es-CL');
