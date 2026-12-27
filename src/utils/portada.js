// Portada «Ahora» (zona 8, A3): lo que no es React. No guarda nada: el resumen vive en memoria mientras no cambie el historial.
import { resumenDeMarcas } from './marcas';
import { calculatePlates } from './plateMath';
import { textoSerie, fechaCorta } from './progresoData';

let ultimo = null; // { history, meta, resumen }
const meta = () => { try { return localStorage.getItem('ironCmdrExMeta'); } catch { return null; } }; // las estrellas de Progreso viven ahí

/** El resumen ya calculado para este historial (y estas estrellas); null si hay que calcularlo. */
export const resumenListo = (history) => (ultimo && ultimo.history === history && ultimo.meta === meta() ? ultimo.resumen : null);
export const calcularResumen = (history) => {
  const listo = resumenListo(history);
  if (listo) return listo;
  ultimo = { history, meta: meta(), resumen: resumenDeMarcas(history) };
  return ultimo.resumen;
};

/**
 * Discos por lado para la barra de la portada, del más pesado al más liviano, con el inventario de Equipo (la misma cuenta
 * que la sesión). Si el peso no se arma exacto, el dibujo se acerca sin pasarse; el número que se muestra siempre es el real.
 */
export const discosHasta = (peso, barra, stock) => {
  if (!(peso > 0) || !(barra >= 0) || !stock) return [];
  const total = calculatePlates(peso, barra, stock);
  return Object.keys(total).map(Number).sort((a, b) => b - a).flatMap((disco) => Array(total[disco] / 2).fill(disco));
};

export const coma = (v) => String(v).replace('.', ',');
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const serie = (peso, reps, equipment) => textoSerie({ weight: peso, reps }, equipment);
export const textoMarca = (m) => (m.tipo === 'tiempo' ? mmss(m.segundos) : serie(m.peso, m.reps, m.equipment));
export const textoAntes = (m) => `antes ${m.tipo === 'tiempo' ? mmss(m.antes.segundos) : serie(m.antes.peso, m.antes.reps, m.equipment)}`;

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const fechaLarga = (t, now = Date.now()) => `${DIAS[new Date(t).getDay()] ?? ''} ${fechaCorta(t, now)}`.trim();
