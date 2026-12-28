// «Hay o no hay» (docs/design/zona10-calculadora/TECLADO.md §1), solo con diseño nuevo: un disco con cantidad mayor que 0 en Equipo está DE SOBRA,
// salvo que tenga un límite de este rato. Solo lee el inventario: nunca lo cambia.
// El límite cuenta discos de un lado (barra: el par son dos) o de un extremo (landmine y lastre: `porDisco` 1, porque platesForLoad ya dobla).
export const discosUsables = (stock, limites, porDisco = 2) => Object.fromEntries(
  Object.entries(stock || {}).filter(([, n]) => Number(n) > 0).map(([p]) => [p, limites?.[p] == null ? Infinity : limites[p] * porDisco]),
);
