// El único número que acompaña una serie de tiempo (`companionValue`): qué es lo dice lo guardado, no la configuración de hoy del
// ejercicio. 1, 2 o 3 → dificultad; de 30 a 250 → FC; otro valor → lo que diga la configuración; vacío → nada (null).
export const HR_MIN = 30;
export const HR_MAX = 250;

export const isValidHr = (value) => {
  const n = parseFloat(value);
  return n >= HR_MIN && n <= HR_MAX;
};

export const companionKind = (value, configured) => {
  if (value == null || String(value).trim() === '') return null;
  const n = Number(value);
  if (n === 1 || n === 2 || n === 3) return 'difficulty';
  if (n >= HR_MIN && n <= HR_MAX) return 'hr';
  return configured || null;
};
