import { SILHOUETTES } from './silhouettes';

// Silueta del movimiento (peso corporal). Persona en ic-text, equipo en ic-faint, separaciones en ic-surface.
const TONE = ['text-ic-text', 'text-ic-faint', 'text-ic-surface'];

export function Silhouette({ id, size }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" data-testid="load-silhouette" data-silhouette={id}>
      {SILHOUETTES[id].map((e, i) => {
        if (e[0] === 'l') return <polyline key={i} points={e[1]} fill="none" stroke="currentColor" strokeWidth={e[2]} strokeLinecap="round" strokeLinejoin="round" className={TONE[e[3]]} />;
        if (e[0] === 'c') return <circle key={i} cx={e[1]} cy={e[2]} r={e[3]} fill="currentColor" className={TONE[e[4]]} />;
        if (e[0] === 'o') return <circle key={i} cx={e[1]} cy={e[2]} r={e[3]} fill="none" stroke="currentColor" strokeWidth={e[4]} className={TONE[e[5]]} />;
        return <rect key={i} x={e[1]} y={e[2]} width={e[3]} height={e[4]} rx={Number(e[5]) || undefined} fill="currentColor" className={TONE[e[6]]} />;
      })}
    </svg>
  );
}
