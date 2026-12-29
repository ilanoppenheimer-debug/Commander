import { useEffect } from 'react';
import { useDesignStore } from '../stores/designStore';

// ¿Está encendido el «Diseño nuevo»? Se puede llamar desde cualquier componente.
export const useNewDesign = () => useDesignStore(s => s.newDesign);

const IC_BG = '#101215';
const FONDO_ANTERIOR = '#020617';

// index.html trae el color del diseño oficial. Con el anterior, fondo y tema vuelven al suyo (useFranjas lo toma como «antes»).
function useFondoAnterior(anterior) {
  useEffect(() => {
    if (!anterior || typeof document === 'undefined') return;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FONDO_ANTERIOR);
    document.body.style.backgroundColor = FONDO_ANTERIOR;
  }, [anterior]);
}

// Franjas del teléfono (zona 8, sección 5): con el diseño nuevo, el color del tema y el fondo de la página pasan a ic-bg; al
// apagarlo vuelven a lo que tenían. El manifest ya es `#101215` para los dos diseños (es uno solo).
function useFranjas(newDesign) {
  useEffect(() => {
    if (!newDesign || typeof document === 'undefined') return undefined;
    const meta = document.querySelector('meta[name="theme-color"]');
    const { documentElement: html, body } = document;
    const antes = { tema: meta?.getAttribute('content'), html: html.style.backgroundColor, body: body.style.backgroundColor };
    meta?.setAttribute('content', IC_BG);
    html.style.backgroundColor = IC_BG; body.style.backgroundColor = IC_BG;
    return () => {
      if (antes.tema != null) meta.setAttribute('content', antes.tema);
      html.style.backgroundColor = antes.html; body.style.backgroundColor = antes.body;
    };
  }, [newDesign]);
}

// Pone data-design="new" en <html> con el interruptor encendido (para CSS de zona) y lo quita al apagar: apagado, <html> queda idéntico a antes.
// `anterior`: ya se sabe que va el diseño anterior (mientras se lee la preferencia, los dos son false).
export function useDesignCssVar(newDesign, anterior = false) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (newDesign) document.documentElement.dataset.design = 'new';
    else delete document.documentElement.dataset.design;
  }, [newDesign]);
  useFondoAnterior(anterior); // antes que useFranjas
  useFranjas(newDesign);
}
