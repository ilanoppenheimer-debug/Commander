// Escritura en localStorage que se comprueba releyendo, y que se puede devolver. Para cambios que no pueden quedar a medias.
const read = (key) => { try { return localStorage.getItem(key); } catch { return undefined; } };
const put = (key, value) => { try { if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* se comprueba releyendo */ } };

/**
 * Escribe `raw` y lo relee. { ok, revert }: `revert()` deja lo que había y devuelve true solo si de verdad quedó así. Si la
 * escritura no quedó igual, hay que llamar a `revert` (puede haber quedado algo distinto).
 */
export const writeVerified = (key, raw) => {
  const previous = read(key);
  const revert = () => {
    if (previous === undefined) return false;
    if (read(key) !== previous) put(key, previous);
    return read(key) === previous;
  };
  if (previous === undefined) return { ok: false, revert: () => true }; // sin almacenamiento: no se intenta
  put(key, raw);
  return { ok: read(key) === raw, revert };
};
