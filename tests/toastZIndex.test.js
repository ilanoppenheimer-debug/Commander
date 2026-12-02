// Los avisos (toast) deben verse por encima de cualquier modal: con el mismo z-index que el modal de Ajustes (z-[200]) el modal los
// tapaba y errores como "Cerraste o cancelaste la ventana de Google…" parecían no existir.
import { it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));

it('el Toast tiene el z-index más alto de la app', () => {
  const toast = 'src/components/ui/Toast.jsx';
  const z = (src) => [...src.matchAll(/z-\[(\d+)\]/g)].map((m) => Number(m[1]));
  const toastZ = Math.max(...z(fs.readFileSync(toast, 'utf8')));
  const others = walk('src').filter((f) => f !== toast).flatMap((f) => z(fs.readFileSync(f, 'utf8')).map((n) => [f, n]));
  expect(toastZ).toBeGreaterThan(Math.max(...others.map(([, n]) => n)));
  expect(others.some(([f]) => f.endsWith('ui/Modal.jsx'))).toBe(true); // y el Modal sigue contando
});
