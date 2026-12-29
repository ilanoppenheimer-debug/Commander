import { useCallback, useEffect, useRef, useState } from 'react';
import {
  signInToGoogle, signOutFromGoogle, getDriveStatus, preloadGoogleAuth, recoverInterruptedSignIn, performDriveBackup, SIN_DATOS,
} from '../../services/googleDriveService';
import { createBackup } from '../../services/backupService';
import { userMessage } from '../../services/driveErrors';

// Estado y acciones de Drive para Ajustes. Conectar (o reconectar) nunca sube nada: subir es solo `respaldar`.
export function useDrive(showNotify) {
  const [estado, setEstado] = useState(null); // getDriveStatus()
  const [fase, setFase] = useState('quieto'); // quieto | conectando | subiendo | listo
  const ocupado = useRef(false);
  const timer = useRef(null);

  const cargar = useCallback(async () => {
    await recoverInterruptedSignIn().catch(() => {});
    setEstado(await getDriveStatus().catch(() => null));
  }, []);
  useEffect(() => { cargar(); preloadGoogleAuth(); return () => clearTimeout(timer.current); }, [cargar]);

  const correr = async (mientras, accion) => {
    if (ocupado.current) return;
    ocupado.current = true;
    clearTimeout(timer.current);
    setFase(mientras);
    let despues = 'quieto';
    try {
      despues = (await accion()) || 'quieto';
    } catch (e) {
      showNotify?.(userMessage(e), 'error');
    } finally {
      await cargar().catch(() => {});
      ocupado.current = false;
      setFase(despues);
      if (despues === 'listo') timer.current = setTimeout(() => setFase('quieto'), 2500);
    }
  };

  const conectar = () => correr('conectando', async () => {
    await signInToGoogle();
    showNotify?.('Conectado a Google Drive', 'success');
  });
  const respaldar = () => correr('subiendo', async () => {
    // Con la sesión vencida, este toque abre Google y sigue con la subida (el popup necesita el gesto).
    if (estado?.state === 'expired') await signInToGoogle();
    if (await performDriveBackup(await createBackup())) return 'listo';
    showNotify?.(SIN_DATOS, 'info');
    return 'quieto';
  });
  const desconectar = async () => {
    await signOutFromGoogle();
    await cargar();
    showNotify?.('Desconectado de Google Drive', 'info');
  };

  return { estado, fase, conectar, respaldar, desconectar, cargar };
}
