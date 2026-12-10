// Plurales en español para los textos de la UI: nada de «serie(s)» ni «1 series».
//   pluralWord(1, 'serie') → 'serie' · pluralWord(2, 'serie') → 'series' · pluralWord(2, 'sesión') → 'sesiones'
//   plural(2, 'serie') → '2 series' · plural(1, 'plantilla') → '1 plantilla'
// `many` solo hace falta cuando la regla no alcanza (p. ej. 'vez' → 'veces' sí la cubre; un invariable como 'lunes' lo pasa explícito).
const autoMany = (one) => {
  if (/ón$/i.test(one)) return `${one.slice(0, -2)}ones`;
  if (/z$/i.test(one)) return `${one.slice(0, -1)}ces`;
  if (/[aeiouáéíóú]$/i.test(one)) return `${one}s`;
  return `${one}es`;
};
export const pluralWord = (n, one, many) => (Number(n) === 1 ? one : (many ?? autoMany(one)));
export const plural = (n, one, many) => `${n} ${pluralWord(n, one, many)}`;
