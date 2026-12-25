import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from '../ui/Modal';

// Pieza sin estado de App: se movió tal cual desde App.jsx (E2 del refactor). Solo tiene su estado local
// (modo "corregir" y los minutos tipeados); el resto llega por props.
export const DurationAlarmModal = ({ durationSec, onKeepAsIs, onDiscardDuration, onCorrect, onCancel }) => {
  const [correcting, setCorrecting] = useState(false);
  const [minutes, setMinutes] = useState('');
  const [busy, setBusy] = useState(false); // los botones quedan deshabilitados mientras se guarda
  const run = (fn) => async (...args) => { setBusy(true); try { await fn(...args); } finally { setBusy(false); } };

  const hours = Math.floor(durationSec / 3600);
  const mins = Math.floor((durationSec % 3600) / 60);
  const label = hours > 0 ? `${hours}h ${mins}min` : `${mins}min`;
  const parsedMinutes = parseInt(minutes, 10);

  return (
    <Modal isOpen atras={onCancel} onClose={onCancel} size="sm">
      <div className="bg-slate-900 w-full rounded-xl border border-amber-500/50 shadow-2xl p-6">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="p-3 bg-amber-900/20 rounded-full text-amber-500"><AlertTriangle size={32} /></div>
          <h3 className="text-lg font-bold text-white">Duración inusual</h3>
          <p className="text-sm text-slate-400">
            Esta sesión estuvo activa {label}. ¿La duración es correcta?
          </p>

          {!correcting ? (
            <div className="flex flex-col gap-2 w-full mt-2">
              <button onClick={run(onKeepAsIs)} disabled={busy} className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-black font-bold text-sm transition">
                Sí, guardar así
              </button>
              <button onClick={run(onDiscardDuration)} disabled={busy} className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition">
                No registrar duración
              </button>
              <button onClick={() => setCorrecting(true)} className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition">
                Corregir
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 w-full mt-2">
              <input
                autoFocus
                type="number"
                inputMode="numeric"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="Minutos reales"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm text-center focus:outline-none focus:border-amber-500"
              />
              <button
                onClick={() => { if (parsedMinutes > 0) run(onCorrect)(parsedMinutes); }}
                disabled={!(parsedMinutes > 0) || busy}
                className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-black font-bold text-sm transition"
              >
                Guardar con esta duración
              </button>
              <button onClick={() => setCorrecting(false)} className="w-full py-2 text-slate-500 text-xs font-bold">
                Volver
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default DurationAlarmModal;
