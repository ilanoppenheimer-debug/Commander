import { toKg, toLb, formatNum } from '../../utils/weightUtils';

export const BARRAS = { kg: ['20', '15', '10', '0'], lb: ['45', '35', '15', '0'] };

// La barra que vale en la calculadora, en `unit`: la escrita aquí o la de Equipo, convertida como hoy.
export const barraEn = (unit, barra, barWeight, barUnit) => {
  const valor = barra ? parseFloat(barra.valor) || 0 : parseFloat(barWeight) || 0;
  const desde = barra ? barra.unit : barUnit;
  return desde === unit ? valor : formatNum(unit === 'kg' ? toKg(valor, desde) : toLb(valor, desde));
};

export const CHICO = 'h-11 px-3.5 rounded-[14px] bg-ic-surface text-sm font-semibold text-ic-text whitespace-nowrap [@media(max-height:700px)]:px-2 [@media(max-height:700px)]:text-[13px]';
export const SALTO = 'h-11 rounded-[14px] border border-ic-line font-cond font-extrabold text-lg text-ic-muted tabular-nums';
// El número se achica para no chocar con los botones: en pantallas bajas van en la misma fila.
export const numero = (texto, holgura) => `font-cond font-extrabold leading-none tabular-nums text-ic-text whitespace-nowrap ${texto.length > 5 ? 'text-[60px]' : 'text-[76px]'} ${texto.length > holgura ? '[@media(max-height:700px)]:text-[36px]' : '[@media(max-height:700px)]:text-[52px]'}`;
export const CABECERA = 'flex items-center justify-between gap-2 min-h-[92px] [@media(max-height:700px)]:min-h-[56px]';
export const BOTONES = 'shrink-0 flex flex-col items-end gap-1 [@media(max-height:700px)]:flex-row [@media(max-height:700px)]:items-center';
