import { useEffect } from 'react';

// Pone el acento elegido en <html data-accent="…"> (lo lee el CSS). Mismo efecto que tenía AppMain, sin cambios.
export function useAccentCssVar(accent) {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.accent = accent;
    }
  }, [accent]);
}
