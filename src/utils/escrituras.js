// Candado de escrituras de ajustes y de sesión activa. Lo cierra la restauración: desde que empieza hasta que la app se recarga,
// nada de lo que está en memoria (efectos, la escritura diferida de la sesión, `pagehide`) puede caer encima de lo restaurado.
let cerrado = false;
export const bloquearEscrituras = () => { cerrado = true; };
export const desbloquearEscrituras = () => { cerrado = false; };
export const escriturasBloqueadas = () => cerrado;
