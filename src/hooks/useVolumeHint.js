import { useEffect } from 'react';
import { useSessionStore } from '../stores/sessionStore';

// Aviso al iniciar cada sesión (no al recargar): la alarma suena por el canal multimedia y la web no puede leer ni cambiar el volumen
// del sistema, así que se muestra siempre. Mismo efecto que tenía AppMain, sin cambios.
export function useVolumeHint(showNotify) {
  const volumeHintNonce = useSessionStore(s => s.volumeHintNonce);
  useEffect(() => {
    if (volumeHintNonce > 0) showNotify('🔊 Subí el volumen multimedia: la alarma usa ese canal', 'info', 5000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volumeHintNonce]);
}
