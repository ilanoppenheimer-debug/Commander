import { useEffect, useRef } from 'react';
import { useDesignStore } from '../stores/designStore';

// El gesto «atrás» de Android (docs/design/gesto-atras/PLAN.md). Solo «Diseño nuevo» y solo donde el navegador tiene
// CloseWatcher. Lo abierto forma una pila por capa (z-index) y hay UN watcher para toda la app: varios a la vez, creados sin
// un toque, el navegador los cierra juntos. «Atrás» llama a la función de la capa de más arriba, la misma de su ✕.
// Toda hoja o modal se registra (lo exige tests/gestoAtrasConectado.test.js); guardando, su función no hace nada.
let capas = []; // { capa, orden, cerrar: ref }
let watcher = null;
let roto = false; // crear el watcher falló: la app sigue como sin CloseWatcher
let orden = 0;

const soportado = () => !roto && typeof window !== 'undefined' && typeof window.CloseWatcher === 'function';
const arriba = () => capas.reduce((a, b) => (!a || b.capa > a.capa || (b.capa === a.capa && b.orden > a.orden) ? b : a), null);

// Soltar es inmediato; crear, en el turno siguiente: un watcher creado dentro de un `keydown` recibe ese mismo Escape
// (medido en Chromium), y cerrar un modal con Escape cerraría además lo de abajo.
const armar = () => {
  if (!arriba()) { watcher?.destroy(); watcher = null; return; }
  setTimeout(crear, 0);
};
const crear = () => {
  if (watcher || !arriba() || !soportado()) return;
  try {
    const nuevo = new window.CloseWatcher();
    nuevo.onclose = () => {
      watcher = null;
      try { arriba()?.cerrar.current(); } finally { armar(); } // si la capa sigue abierta (guardando, preguntando), se rearma
    };
    watcher = nuevo;
  } catch { roto = true; }
};

/** Para el evento «atrás» nativo (APK): cierra la capa de más arriba. false si no había ninguna. */
export const cerrarArriba = () => {
  const a = arriba();
  if (!a) return false;
  a.cerrar.current();
  return true;
};

/** true cuando Escape llega por el watcher: los `keydown` de las capas conectadas se quedan quietos, para no cerrar dos veces. */
export const atrasManda = () => soportado() && useDesignStore.getState().newDesign;

/** Registra algo abierto. `cerrar`: lo mismo que su ✕. `capa`: su z-index. */
export const useAtras = (cerrar, { capa, activo = true }) => {
  const nuevo = useDesignStore((s) => s.newDesign);
  const funcion = useRef(cerrar);
  funcion.current = cerrar;
  useEffect(() => {
    if (!nuevo || !activo) return undefined;
    const entrada = { capa, orden: ++orden, cerrar: funcion };
    capas.push(entrada);
    armar();
    return () => { capas = capas.filter((c) => c !== entrada); armar(); };
  }, [nuevo, activo, capa]);
};
