import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import { formatElapsed } from '../session/SessionTimer';

// Reloj de la sesión: solo pantalla (como SessionTimer), con las cifras en font-cond.
function SessionClock({ startTime }) {
  const [sec, setSec] = useState(() => (startTime ? Math.floor((Date.now() - new Date(startTime).getTime()) / 1000) : 0));
  useEffect(() => {
    if (!startTime) return undefined;
    const id = setInterval(() => setSec(Math.floor((Date.now() - new Date(startTime).getTime()) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startTime]);
  if (!startTime) return null;
  return <span className="font-cond font-extrabold text-[26px] leading-none tabular-nums" data-testid="session-clock">{formatElapsed(sec)}</span>;
}

// Cabecera: nombre · reloj · Finalizar, y debajo la barra de avance (series hechas / totales) en volt.
// `block` = { name, count, target, extra } del bloque activo principal (o null); `onOpenSettings` abre Ajustes (la cabecera vieja de la app se esconde en la sesión).
export function SessionHeaderNew({ name, startTime, done, total, onFinish, block = null, onOpenSettings }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <header>
      <div className="flex items-center justify-between h-11 gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold tracking-[0.14em] uppercase text-ic-muted">{name || 'Sesión'}</div>
          {block && <div className="truncate text-[11px] text-ic-faint" data-testid="session-block">{block.name} · {block.count}/{block.target ?? '∞'}{block.extra > 0 ? ` +${block.extra}` : ''}</div>}
        </div>
        <SessionClock startTime={startTime} />
        {onOpenSettings && (
          <button type="button" onClick={onOpenSettings} aria-label="Configuración" className="h-11 w-11 shrink-0 flex items-center justify-center text-ic-muted"><Settings size={20} /></button>
        )}
        <button type="button" onClick={onFinish} className="h-11 px-4 shrink-0 rounded-full border-[1.5px] border-ic-line text-ic-text text-sm font-semibold">Finalizar</button>
      </div>
      <div
        role="progressbar" aria-label="Avance de la sesión" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}
        className="mt-2.5 h-1 rounded-sm bg-ic-line"
      >
        <div className="h-1 rounded-sm bg-volt" style={{ width: `${pct}%` }} />
      </div>
    </header>
  );
}
