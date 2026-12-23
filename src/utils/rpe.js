// RPE «sin anotar»: vacío, o 0 (número o texto). Las series se crean con 0 y así quedan si el atleta no lo escribe.
// El único criterio: lo usan el cálculo del 1RM (strengthMath) y todo lo que escribe un RPE.
export const isUnsetRpe = (rpe) => rpe === null || rpe === undefined || rpe === '' || parseFloat(rpe) === 0;
