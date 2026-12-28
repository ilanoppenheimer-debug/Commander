import { toKg, toLb, formatNum } from '../../utils/weightUtils';

export const BARRAS = { kg: ['20', '15', '10', '0'], lb: ['45', '35', '15', '0'] };
// Equivalencia de gimnasio al cambiar de unidad (DISCOS.md §5); cualquier otro peso se convierte como hoy.
const GIMNASIO = { lb: { 20: 45, 15: 35 }, kg: { 45: 20, 35: 15 } };

// La barra que vale en la calculadora, en `unit`: la escrita aquí o la de Equipo.
export const barraEn = (unit, barra, barWeight, barUnit) => {
  const valor = barra ? parseFloat(barra.valor) || 0 : parseFloat(barWeight) || 0;
  const desde = barra ? barra.unit : barUnit;
  if (desde === unit) return valor;
  return GIMNASIO[unit][valor] ?? formatNum(unit === 'kg' ? toKg(valor, desde) : toLb(valor, desde));
};

// Botones de texto de la fila bajo el número.
export const TEXTO = 'relative h-11 px-3 [@media(max-width:340px)]:px-2 text-[15px] font-semibold text-ic-text whitespace-nowrap';
export const PASTILLA = 'h-11 min-w-11 rounded-full bg-ic-surface text-[15px] font-bold text-ic-text tabular-nums';

// El número, centrado y con margen: crece con el alto de la pantalla y se achica si no cabe en el ancho (`reserva`: CSS con lo que ocupan los lados).
export const tamanoNumero = (texto, reserva) => {
  const ems = [...texto].reduce((n, c) => n + (c === ',' ? 0.22 : 0.5), 0) || 1;
  return { fontSize: `min(clamp(72px, calc(72px + (100dvh - 640px) * 0.17), 96px), calc((min(100vw, 448px) - ${reserva}) / ${ems.toFixed(2)}))` };
};
export const NUMERO = 'font-cond font-extrabold leading-none tracking-tight tabular-nums text-ic-text text-center whitespace-nowrap';
export const BLOQUE_NUMERO = 'shrink-0 flex items-center h-[clamp(80px,calc(80px+(100dvh-640px)*0.25),116px)]';
export const DIBUJO = 'flex-1 min-h-[56px] max-h-[170px]';
