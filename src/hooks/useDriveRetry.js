import { useEffect, useRef, useState } from 'react';
import { createBackup } from '../services/backupService';
import { signInToGoogle, performDriveBackup, preloadGoogleAuth, SIN_DATOS } from '../services/googleDriveService';
import { userMessage } from '../services/driveErrors';

// «Respaldar en Drive» cuando la sesión de Google venció al cerrar la sesión. El estado lo comparten la tarjeta (PostSessionBanner) y la
// hoja «Guardada»: si la hoja se cierra mientras sube, la tarjeta muestra lo mismo. `active`: hay algo que ofrecer.
export function useDriveRetry(active) {
  const [phase, setPhase] = useState('idle'); // idle | saving | done | error
  const [error, setError] = useState(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!active) return;
    preloadGoogleAuth(); // el script de Google ya cargado cuando llegue el toque
    if (!busy.current) { setPhase('idle'); setError(null); } // un ofrecimiento nuevo empieza de cero
  }, [active]);

  const backup = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase('saving');
    try {
      await signInToGoogle(); // primero: el popup necesita el gesto del toque
      if (await performDriveBackup(await createBackup())) setPhase('done');
      else { setError(SIN_DATOS); setPhase('error'); }
    } catch (e) {
      setError(userMessage(e));
      setPhase('error');
    } finally {
      busy.current = false;
    }
  };

  return { phase, error, backup };
}

// Confirmado el respaldo, el aviso se va solo.
export function useDismissWhenDone(phase, onDone) {
  useEffect(() => {
    if (phase !== 'done') return undefined;
    const t = setTimeout(() => onDone?.(), 2500);
    return () => clearTimeout(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
}
