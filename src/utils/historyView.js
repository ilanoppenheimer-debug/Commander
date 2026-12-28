// Pestaña Historial del diseño nuevo (zona 6, H2): filtros, grupos por semana/mes y los ejercicios que se ofrecen. Todo puro.
import { sameExercise, buildDisplayNameIndex, normalizeExerciseName } from './exerciseName';

// `block` es el de «Ver sus sesiones» (zona 11): temporal, no se guarda.
export const SIN_FILTROS = { exercise: '', period: 'all', sort: 'newest', block: '' };
export const PERIODOS = [['all', 'Todo'], ['block', 'Este bloque'], ['3m', '3 meses'], ['year', '1 año']];
export const ORDENES = [['newest', 'Más reciente'], ['oldest', 'Más antigua']];
const DIAS_PERIODO = { '3m': 90, year: 365 };
const DIA = 86400000;

// Sin mayúsculas ni tildes (la ñ se respeta).
export const plano = (texto) => String(texto ?? '').normalize('NFD').replace(/[\u0300-\u0302\u0308]/g, '').normalize('NFC').toLowerCase();
const tiempo = (s) => Date.parse(s?.completedAt) || 0;

export const coincide = (session, busqueda) => {
  const q = plano(busqueda).trim();
  return !q || plano(session.name).includes(q) || (session.exercises || []).some((ex) => plano(ex?.name).includes(q));
};

export const filtrarSesiones = (history, { search = '', exercise = '', period = 'all', sort = 'newest', block = '' } = {}, { activeBlockIds = [], now = Date.now() } = {}) => {
  // «Este bloque» sin bloque activo (se cerró con el filtro puesto) no esconde nada.
  const porBloque = period === 'block' && activeBlockIds.length > 0;
  const dias = DIAS_PERIODO[period];
  return history.filter((s) => coincide(s, search)
    && (!block || (s.blockIds || []).includes(block))
    && (!exercise || (s.exercises || []).some((ex) => sameExercise(ex?.name, exercise)))
    && (!porBloque || (s.blockIds || []).some((id) => activeBlockIds.includes(id)))
    && (!dias || !s.completedAt || now - tiempo(s) <= dias * DIA))
    .sort((a, b) => (sort === 'oldest' ? tiempo(a) - tiempo(b) : tiempo(b) - tiempo(a)));
};

const lunes = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const grupoDe = (s, now) => {
  const t = tiempo(s);
  if (!t) return 'Sin fecha';
  const esta = lunes(now);
  if (t >= esta) return 'Esta semana';
  if (lunes(t) === lunes(esta - DIA)) return 'Semana pasada';
  const d = new Date(t);
  return d.getFullYear() === new Date(now).getFullYear() ? MESES[d.getMonth()] : `${MESES[d.getMonth()]} ${d.getFullYear()}`;
};

// [{ titulo, sesiones }] en el orden en que vienen (con «Más antigua», los mismos grupos al revés).
export const agrupar = (sesiones, now = Date.now()) => {
  const grupos = [];
  for (const s of sesiones) {
    const titulo = grupoDe(s, now);
    if (grupos.at(-1)?.titulo !== titulo) grupos.push({ titulo, sesiones: [] });
    grupos.at(-1).sesiones.push(s);
  }
  return grupos;
};

const CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const fechaFila = (iso) => {
  const d = new Date(iso ?? NaN); // `new Date(null)` sería 1970
  if (Number.isNaN(d.getTime())) return ['—', ''];
  return [CORTOS[d.getDay()], `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3).toLowerCase()}`];
};

export const nombresDeEjercicios = (history) => [...buildDisplayNameIndex(history).values()].sort((a, b) => a.localeCompare(b, 'es'));

// Los ejercicios a mano en «Filtrar»: los marcados en «Mis 1RM». Si nunca se ha marcado nada (ahí se ven todos los de barra,
// mancuerna, etc.), los tres de esos que más se repiten.
export const favoritosDe1RM = (history, { tracked, hasSelection, comparable }) => {
  const nombres = buildDisplayNameIndex(history);
  if (hasSelection) return [...nombres.values()].filter((n) => tracked(n) === true).sort((a, b) => a.localeCompare(b, 'es'));
  const veces = new Map();
  for (const s of history) {
    for (const ex of s.exercises || []) {
      if (!ex?.name || !comparable(ex)) continue;
      const key = normalizeExerciseName(ex.name);
      veces.set(key, (veces.get(key) || 0) + 1);
    }
  }
  return [...veces].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key]) => nombres.get(key));
};
