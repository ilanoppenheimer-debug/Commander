// useRestTimer debe tener UNA sola instancia: dos instancias tendrían dos intervalos, dos alarmas, dos Wake Lock y dos listeners de `start-rest-timer`
// (la alarma sonaría doble). Hoy la llama solo AdvancedTimer (la burbuja); el descanso nuevo (fila, hoja, ícono de la barra) leerá esa MISMA instancia.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(__dirname, '../src');
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    return d.isDirectory() ? walk(full) : /\.(jsx?|tsx?)$/.test(d.name) ? [full] : [];
  });
}

describe('useRestTimer: una sola instancia', () => {
  it('solo el proveedor (RestTimerContext) lo llama, exactamente una vez; la burbuja y el descanso nuevo leen el contexto', () => {
    const callers = walk(SRC).filter((f) => /\buseRestTimer\(/.test(fs.readFileSync(f, 'utf8')) && !f.endsWith(path.join('hooks', 'useRestTimer.js'))).map((f) => path.relative(SRC, f)).sort();
    expect(callers).toEqual([path.join('context', 'RestTimerContext.jsx')]);
    expect(fs.readFileSync(path.join(SRC, 'context', 'RestTimerContext.jsx'), 'utf8').match(/useRestTimer\(/g)).toHaveLength(1);
  });

  it('la app tiene UN proveedor (App) y nada más lo monta salvo el respaldo de AdvancedTimer sin contexto (tests sueltos)', () => {
    const mounts = walk(SRC).filter((f) => /<RestTimerProvider>/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(SRC, f)).sort();
    expect(mounts).toEqual([path.join('App.jsx'), path.join('features', 'AdvancedTimer.jsx')]);
    expect(fs.readFileSync(path.join(SRC, 'App.jsx'), 'utf8').match(/<RestTimerProvider>/g)).toHaveLength(1);
  });

  it('el hook es el único que escucha los eventos del descanso y que toca la clave guardada', () => {
    const owners = (needle) => walk(SRC).filter((f) => fs.readFileSync(f, 'utf8').includes(needle)).map((f) => path.relative(SRC, f)).sort();
    expect(owners("addEventListener('iron-cmdr:start-rest-timer'")).toEqual([path.join('hooks', 'useRestTimer.js')]);
    expect(owners("addEventListener('iron-cmdr:cancel-rest-timer'")).toEqual([path.join('hooks', 'useRestTimer.js')]);
    expect(owners('REST_TIMER_KEY')).toEqual([path.join('hooks', 'useRestTimer.js'), path.join('utils', 'restTimerStorage.js')].sort());
  });
});
