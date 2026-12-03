import React, { useEffect, useRef, useState } from 'react';
import { X, Cloud, Loader2, Check } from 'lucide-react';
import { createBackup } from '../services/backupService';
import { signInToGoogle, performDriveBackup, preloadGoogleAuth } from '../services/googleDriveService';
import { userMessage } from '../services/driveErrors';

// Banner tras guardar una sesión: "¿Enviar el reporte al Coach?" (abre el modal "Compartir con coach" de la sesión recién guardada) y, si la
// sesión de Drive venció, "Respaldar en Drive". Cuándo se muestran lo decide App.
// driveOffer: la sesión de Drive venció (≈1 h; en web no se renueva en silencio), así que el respaldo automático no pudo subirse.
// "Respaldar en Drive" es un toque del usuario (gesto): permite abrir el popup de Google, reconecta y sube el respaldo.
// Sin driveOffer el HTML es el de siempre.
function DriveOffer({ onClose }) {
  const [phase, setPhase] = useState('idle'); // idle | saving | done | error
  const [error, setError] = useState(null);
  const busy = useRef(false);

  useEffect(() => { preloadGoogleAuth(); }, []); // el script de Google ya cargado cuando llegue el toque
  useEffect(() => {
    if (phase !== 'done') return undefined;
    const t = setTimeout(() => onClose?.(), 2500); // confirmado el respaldo, la tarjeta se va sola
    return () => clearTimeout(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const backup = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase('saving');
    try {
      await signInToGoogle();
      await performDriveBackup(await createBackup());
      setPhase('done');
    } catch (e) {
      setError(userMessage(e));
      setPhase('error');
    } finally {
      busy.current = false;
    }
  };

  return (
    <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-3 shadow-2xl max-w-sm w-full flex items-center gap-3 pointer-events-auto animate-fade-in">
      <div className="flex-1 min-w-0">
        {phase === 'done' ? (
          <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5"><Check size={14} /> Respaldo subido a Drive</p>
        ) : (
          <>
            <p className="text-xs font-bold text-white">Tu sesión de Drive venció</p>
            <p className={`text-[10px] ${phase === 'error' ? 'text-red-400' : 'text-slate-400'}`}>
              {phase === 'error' ? error : 'Este respaldo no se subió. Toca para reconectar y subirlo.'}
            </p>
          </>
        )}
      </div>
      {phase !== 'done' && (
        <button
          onClick={backup}
          disabled={phase === 'saving'}
          className="shrink-0 px-3 py-1.5 bg-amber-600 text-black text-xs font-bold rounded-lg hover:bg-amber-500 disabled:opacity-50 transition flex items-center gap-1.5"
        >
          {phase === 'saving' ? <Loader2 size={12} className="animate-spin" /> : <Cloud size={12} />}
          {phase === 'saving' ? 'Respaldando…' : phase === 'error' ? 'Reintentar' : 'Respaldar en Drive'}
        </button>
      )}
      <button onClick={onClose} aria-label="Cerrar" className="shrink-0 p-1 text-slate-500 hover:text-white transition">
        <X size={14} />
      </button>
    </div>
  );
}

// Orden (sin encimarse, en una sola columna que crece con el contenido): arriba "Respaldar en Drive" (solo si la sesión de Drive venció),
// abajo "¿Enviar el reporte al Coach?", pegado a la barra de navegación y al pulgar. Cada tarjeta se cierra por separado.
export default function PostSessionBanner({ showReport = true, onSend, onClose, driveOffer = false, onCloseDrive }) {
  return (
    <div className="fixed bottom-20 left-0 right-0 z-40 flex flex-col items-center gap-2 px-4 pointer-events-none">
      {driveOffer && <DriveOffer onClose={onCloseDrive} />}
      {showReport && (
        <div className="bg-slate-900 border border-accent-500/40 rounded-2xl p-3 shadow-2xl max-w-sm w-full flex items-center gap-3 pointer-events-auto animate-fade-in">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white">¿Enviar el reporte al Coach?</p>
            <p className="text-[10px] text-slate-400">Es el reporte de la sesión que acabas de guardar.</p>
          </div>
          <button
            onClick={onSend}
            className="shrink-0 px-3 py-1.5 bg-accent-600 text-black text-xs font-bold rounded-lg hover:bg-accent-500 transition"
          >
            Enviar
          </button>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="shrink-0 p-1 text-slate-500 hover:text-white transition"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
