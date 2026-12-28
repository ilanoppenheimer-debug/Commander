import { useState, useEffect } from 'react';
import { formatElapsed } from '../session/SessionTimer';

// Lista con flechas (sin engranaje: ese dibujo es Ajustes).
const OrderIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 4v16M3 7l3-3 3 3M3 17l3 3 3-3M13 6h8M13 12h8M13 18h8" />
  </svg>
);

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
// `block` = nombre del bloque activo principal (o null: sin bloque no se muestra nada); `onOrder` abre la pantalla «Ejercicios». Pegada arriba (sticky): no tapa la primera tarjeta porque ocupa su lugar en el flujo.
export function SessionHeaderNew({ name, startTime, done, total, onFinish, block = null, onOrder }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <header className="sticky top-0 z-30 bg-ic-bg pt-3 pb-2">
      <div className="flex items-center justify-between h-11 gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold tracking-[0.14em] uppercase text-ic-muted">{name || 'Sesión'}</div>
          {block && <div className="truncate text-[11px] text-ic-faint" data-testid="session-block">{block}</div>}
        </div>
        <SessionClock startTime={startTime} />
        {onOrder && (
          <button type="button" onClick={onOrder} aria-label="Ordenar y editar ejercicios" title="Ordenar y editar ejercicios" className="h-11 w-11 shrink-0 flex items-center justify-center rounded-xl bg-ic-surface text-ic-text"><OrderIcon /></button>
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
