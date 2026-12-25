// jsdom no tiene CloseWatcher. Imita lo que importa (medido en Chromium): «atrás» y Escape llegan como pedido de cierre; si el
// keydown de Escape se cancela, no llega; y varios watchers a la vez se cuentan, porque la app nunca debe tener más de uno.
import { act } from '@testing-library/react';

export function instalarCloseWatcher({ falla = false } = {}) {
  const vivos = [];
  window.CloseWatcher = class {
    constructor() { if (falla) throw new Error('no'); vivos.push(this); }
    destroy() { const i = vivos.indexOf(this); if (i >= 0) vivos.splice(i, 1); }
  };
  // La app crea el watcher en el turno siguiente.
  const asentar = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  const pedirCierre = async () => {
    const w = vivos.pop();
    if (w) await act(async () => { w.onclose?.(); });
    return !!w;
  };
  return {
    vivos,
    asentar,
    atras: async () => { await asentar(); return pedirCierre(); }, // false: la app no tiene nada que cerrar, el sistema sale
    // Escape de verdad: primero el keydown (los `keydown` de la app) y después el pedido de cierre.
    // Como en el navegador, un watcher creado durante el propio keydown sí lo recibe.
    escape: async (en = document.activeElement || document.body) => {
      await asentar();
      const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      act(() => { en.dispatchEvent(e); }); // sin esperas: se toma lo que exista al terminar la pulsación
      if (!e.defaultPrevented) await pedirCierre();
    },
    quitar: () => { vivos.length = 0; delete window.CloseWatcher; },
  };
}
