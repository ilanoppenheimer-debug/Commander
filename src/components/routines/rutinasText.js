import { plural } from '../../utils/plural';

// Textos de la pestaña Rutinas del diseño nuevo (zona 4). PURO.

// «Bloque 3A — Intensificación» → «3A · Intensificación». Cualquier otro nombre, tal cual (el dato no cambia).
export const shortBlockName = (name) => {
  const m = /^Bloque\s+(\S+)\s+—\s+(.+)$/.exec(name ?? '');
  return m ? `${m[1]} · ${m[2]}` : (name ?? '');
};

// Mismos cortes que formatRelativeTime, con las palabras del mockup.
export const hace = (iso, now = Date.now()) => {
  const t = Date.parse(iso ?? '');
  if (!Number.isFinite(t)) return '';
  const days = Math.floor((now - t) / 86400000);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  if (days < 30) return `Hace ${Math.floor(days / 7)} sem.`;
  return `Hace ${plural(Math.floor(days / 30), 'mes', 'meses')}`;
};
