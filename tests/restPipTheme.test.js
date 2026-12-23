// Ventana PiP del descanso: con el «Diseño nuevo» se dibuja en volt y con Barlow Condensed 800 en los números; apagado, el dibujo es EXACTAMENTE el de siempre.
// Solo cambia el dibujo de drawFrame (mismo canvas): cómo se abre / cierra la ventana y el audio no se tocan.
import { describe, it, expect } from 'vitest';
import { drawFrame } from '../src/features/restBackground.js';

// Copia literal de drawFrame ANTES del cambio (referencia del dibujo clásico).
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const reference = (ctx, w, h, { remainingSecs, totalSecs, name }, done) => {
  ctx.fillStyle = done ? '#f59e0b' : '#0f172a';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = done ? '#000' : '#94a3b8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  const label = (name || 'Descanso').length > 26 ? `${(name || '').slice(0, 25)}…` : (name || 'Descanso');
  ctx.fillText(label, w / 2, 34);
  ctx.fillStyle = done ? '#000' : (remainingSecs <= 10 ? '#ef4444' : '#fff');
  ctx.font = `bold ${done ? 40 : 84}px ui-monospace, monospace`;
  ctx.fillText(done ? '¡FIN!' : fmt(remainingSecs), w / 2, done ? h / 2 + 14 : h / 2 + 30);
  if (!done && totalSecs > 0) {
    const p = Math.min(1, Math.max(0, 1 - remainingSecs / totalSecs));
    ctx.fillStyle = '#1e293b'; ctx.fillRect(20, h - 28, w - 40, 8);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(20, h - 28, (w - 40) * p, 8);
  }
};
// Un contexto 2D falso que solo anota lo que se le pide, en orden.
const rec = () => { const log = []; const st = { fillStyle: '', font: '', textAlign: '' };
  return { log, ctx: new Proxy(st, {
    set: (o, k, v) => { o[k] = v; log.push(['set', k, v]); return true; },
    get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a.map((x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : x))]); }),
  }) }; };
const run = (fn, snap, done) => { const r = rec(); fn(r.ctx, 320, 180, snap, done); return r.log; };

const SNAPS = [
  [{ remainingSecs: 102, totalSecs: 120, name: 'Sentadilla' }, false],
  [{ remainingSecs: 8, totalSecs: 120, name: 'Sentadilla' }, false],
  [{ remainingSecs: 0, totalSecs: 120, name: null }, true],
  [{ remainingSecs: 45, totalSecs: 0, name: 'Un nombre de ejercicio muy largo que se corta en veintiséis' }, false],
];

describe('PiP del descanso: tema', () => {
  it.each(SNAPS)('interruptor apagado (sin newDesign o false): idéntico al dibujo de siempre, llamada por llamada (%#)', (snap, done) => {
    const ref = run(reference, snap, done);
    expect(run(drawFrame, snap, done)).toEqual(ref);
    expect(run(drawFrame, { ...snap, newDesign: false }, done)).toEqual(ref);
  });

  it('encendido: fondo ic-bg, tiempo en volt, barra volt y Barlow Condensed 800 en los números', () => {
    const log = run(drawFrame, { remainingSecs: 102, totalSecs: 120, name: 'Sentadilla', newDesign: true }, false);
    const sets = (k) => log.filter((c) => c[0] === 'set' && c[1] === k).map((c) => c[2]);
    expect(sets('fillStyle')).toEqual(['#101215', '#9AA0A8', '#C8F031', '#2C3036', '#C8F031']);
    expect(sets('font')[1]).toMatch(/^800 104px "barlow condensed"/); expect(sets('font')[0]).toBe('bold 20px system-ui, sans-serif'); // el nombre sigue con la de siempre
    expect(log.some((c) => c[0] === 'fillText' && c[1] === '1:42')).toBe(true);
    expect(sets('fillStyle')).not.toContain('#f59e0b'); expect(sets('fillStyle')).not.toContain('#0f172a');
  });

  it.each([[54, 60, 252], [6, 60, 28], [60, 60, 280], [0, 60, 0], [75, 60, 280]])('barra con %i s de %i: encendido mide lo que QUEDA; apagado, lo que pasó', (remainingSecs, totalSecs, left) => {
    const bar = (newDesign) => run(drawFrame, { remainingSecs, totalSecs, name: 'X', newDesign }, false).filter((c) => c[0] === 'fillRect').at(-1);
    expect(bar(true)).toEqual(['fillRect', 20, 152, left, 8]);
    expect(bar(false)).toEqual(['fillRect', 20, 152, 280 - left, 8]);
  });

  it.each([[11, '#C8F031'], [10, '#D7262B'], [1, '#D7262B']])('barra a %i s: volt, y en los últimos 10 roja como la fila', (remainingSecs, color) => {
    const bar = (newDesign) => { const log = run(drawFrame, { remainingSecs, totalSecs: 60, name: 'X', newDesign }, false); return log.slice(0, log.length - 1).filter((c) => c[0] === 'set' && c[1] === 'fillStyle').at(-1)[2]; };
    expect(bar(true)).toBe(color); expect(bar(false)).toBe('#f59e0b');
  });

  it('encendido, últimos 10 s: el tiempo en el rojo de la intensidad (no #ef4444)', () => {
    const log = run(drawFrame, { remainingSecs: 8, totalSecs: 120, name: 'X', newDesign: true }, false);
    expect(log.filter((c) => c[0] === 'set' && c[1] === 'fillStyle').map((c) => c[2])).toContain('#D7262B');
  });

  it('encendido, terminado: fondo volt con tinta oscura y «¡FIN!» en Barlow Condensed', () => {
    const log = run(drawFrame, { remainingSecs: 0, totalSecs: 120, name: 'X', newDesign: true }, true);
    const fills = log.filter((c) => c[0] === 'set' && c[1] === 'fillStyle').map((c) => c[2]);
    expect(fills[0]).toBe('#C8F031'); expect(fills.slice(1)).toEqual(['#101215', '#101215']);
    expect(log.filter((c) => c[0] === 'set' && c[1] === 'font')[1][2]).toMatch(/^800 40px "barlow condensed"/);
    expect(log.some((c) => c[0] === 'fillText' && c[1] === '¡FIN!')).toBe(true);
  });
});
