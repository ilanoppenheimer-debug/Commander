// Reglas de escritura del teclado de «Diseño nuevo». Devuelven el texto nuevo del campo, o null si la tecla no hace nada.
// `replace`: el valor que se ve no lo escribió el atleta (sugerido o derivado), así que la tecla parte de cero.
export const MAX = { weight: 999, reps: 99, rpe: 10 };
export const MAX_DECIMALS = { weight: 2, reps: 0, rpe: 1 };

export const typeDigit = (current, digit, field, replace = false) => {
  const next = `${replace ? '' : current ?? ''}${digit}`.replace(/^0+(?=\d)/, ''); // «05» → «5»; «0.5» se queda
  if ((next.split('.')[1]?.length ?? 0) > MAX_DECIMALS[field]) return null; // un valor viejo con más decimales no se recorta: solo no crece
  return parseFloat(next) > MAX[field] ? null : next;
};

export const typeDot = (current, field, replace = false) => {
  const cur = replace ? '' : String(current ?? '');
  return MAX_DECIMALS[field] === 0 || cur.includes('.') ? null : `${cur || '0'}.`;
};
