// Bloques en el diseño nuevo (docs/design/zona11-bloques/PLAN.md). Todo puro y solo lectura: el conteo de sesiones va
// aparte y nunca se mezcla en el objeto del bloque que después se guarda (ver getSessionCountsByBlock).
import { coma } from './portada';
import { plural } from './plural';

export const sesionesPorBloque = (history) => {
  const cuenta = new Map();
  for (const s of history) {
    if (!Array.isArray(s?.blockIds)) continue;
    for (const id of s.blockIds) cuenta.set(id, (cuenta.get(id) || 0) + 1);
  }
  return cuenta;
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// Una fecha sin hora («2026-10-05») es de ese día aquí, no medianoche UTC.
const aFecha = (v) => {
  if (!v) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00` : v);
  return Number.isNaN(d.getTime()) ? null : d;
};

// «desde el 21 dic» (en curso o pausado), «23 nov – 19 dic», «16 – 22 nov». El año solo si no es el actual. Lo que falta se omite.
export const fechasDeBloque = (block, now = Date.now()) => {
  const ini = aFecha(block?.startedAt);
  const fin = block?.status === 'active' || block?.status === 'paused' ? null : aFecha(block?.completedAt);
  const actual = new Date(now).getFullYear();
  const corta = (d, conAno = d.getFullYear() !== actual) => `${d.getDate()} ${MESES[d.getMonth()]}${conAno ? ` ${d.getFullYear()}` : ''}`;
  if (ini && fin) {
    const otroAno = ini.getFullYear() !== fin.getFullYear();
    if (!otroAno && ini.getMonth() === fin.getMonth()) return ini.getDate() === fin.getDate() ? corta(fin) : `${ini.getDate()} – ${corta(fin)}`;
    return `${corta(ini, otroAno || ini.getFullYear() !== actual)} – ${corta(fin, otroAno || fin.getFullYear() !== actual)}`;
  }
  if (ini) return block.status === 'active' || block.status === 'paused' ? `desde el ${corta(ini)}` : `inicio ${corta(ini)}`;
  if (fin) return `hasta el ${corta(fin)}`;
  return '';
};

// En la fila: «4 sesiones», y con objetivo «4 de 12».
export const conteoCorto = (block, n) => (block.sessionsTarget ? `${n} de ${block.sessionsTarget}` : plural(n, 'sesión'));
export const conteoLargo = (block, n) => (block.sessionsTarget ? `${n} de ${block.sessionsTarget} sesiones` : plural(n, 'sesión'));

const rango = (r) => (Array.isArray(r) && r[0] != null && r[1] != null ? (r[0] === r[1] ? coma(r[0]) : `${coma(r[0])}–${coma(r[1])}`) : null);
export const rangosDeBloque = (block) => {
  const reps = rango(block?.params?.repsRange);
  const rpe = rango(block?.params?.rpeRange);
  return [reps && `${reps} reps`, rpe && `RPE ${rpe}`].filter(Boolean).join(' · ');
};

const cuando = (b) => aFecha(b.completedAt)?.getTime() ?? aFecha(b.startedAt)?.getTime() ?? aFecha(b.createdAt)?.getTime() ?? 0;
const recientesPrimero = (a, b) => cuando(b) - cuando(a);

// Los mismos grupos de la lista de siempre (BlocksTab): un completado sin sesiones va en Archivados.
export const agruparBloques = (blocks, cuenta) => {
  const g = { active: [], paused: [], draft: [], completed: [], archived: [] };
  for (const b of blocks) {
    if (b.status === 'completed' && !cuenta.get(b.id)) g.archived.push(b);
    else if (g[b.status]) g[b.status].push(b);
  }
  Object.values(g).forEach((lista) => lista.sort(recientesPrimero));
  return g;
};
