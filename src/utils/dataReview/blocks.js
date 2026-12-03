// Detectores sobre la tabla `blocks` y la referencia sesión → bloque. Puros y de solo lectura.
import { arr, norm, finding, sessionLabel, sessionRef, sessionId } from './shared';

// Cuántas sesiones apuntan a cada bloque (mismo criterio que db/blocks.js getSessionCountsByBlock: sale del historial, no de un contador).
const countByBlock = (history) => {
  const counts = new Map();
  for (const s of arr(history)) for (const id of arr(s?.blockIds)) counts.set(id, (counts.get(id) || 0) + 1);
  return counts;
};
const COPY_SUFFIX = /\s*\((repetido|copia)(\s*\d+)?\)\s*$/i;

// ── 4. Bloques borrador sin sesiones ──────────────────────────────────────────────────────────────────
// status 'draft' y ninguna sesión con su id. Si el nombre es el de otro bloque ("Bloque 2A (repetido)" y "Bloque 2A"), se dice.
export const unusedDraftBlocks = {
  id: 'unused-draft-blocks',
  title: 'Bloques borrador sin sesiones',
  hint: null,
  run({ blocks, history }) {
    const counts = countByBlock(history);
    const all = arr(blocks).filter(Boolean);
    return all.filter((b) => b.status === 'draft' && !counts.get(b.id)).map((b) => {
      const base = norm(String(b.name ?? '').replace(COPY_SUFFIX, ''));
      const twin = base ? all.find((o) => o.id !== b.id && norm(o.name) === base) : null;
      return finding('unused-draft-blocks', {
        what: `«${b.name || 'Sin nombre'}»: borrador sin sesiones${twin ? `, parece una copia de «${twin.name}»` : ''}`,
        where: { kind: 'block', label: `Bloques · ${b.name || 'Sin nombre'}`, refs: [{ id: String(b.id), label: b.name || 'Sin nombre' }] },
        evidence: { creado: b.createdAt ?? null, copiaDe: twin?.id ?? null },
      });
    });
  },
};

// ── 7. blockIds que apuntan a bloques inexistentes ───────────────────────────────────────────────────
export const orphanBlockIds = {
  id: 'orphan-block-ids',
  title: 'Sesiones con un bloque que no existe',
  hint: null,
  run({ blocks, history }) {
    const ids = new Set(arr(blocks).filter(Boolean).map((b) => b.id));
    const missing = new Map();
    const malformed = [];
    for (const s of arr(history)) {
      if (!s) continue;
      if (s.blockIds != null && !Array.isArray(s.blockIds)) { malformed.push(s); continue; }
      for (const id of arr(s.blockIds)) {
        if (ids.has(id)) continue;
        if (!missing.has(id)) missing.set(id, []);
        if (!missing.get(id).some((o) => sessionId(o) === sessionId(s))) missing.get(id).push(s);
      }
    }
    const out = [];
    for (const [id, list] of missing) {
      out.push(finding('orphan-block-ids', {
        what: `El bloque ${id} ya no existe y figura en ${list.length} ${list.length === 1 ? 'sesión' : 'sesiones'}`,
        where: { kind: 'session', label: `Historial · ${sessionLabel(list[0])}`, refs: list.map(sessionRef) },
        evidence: { bloque: id, sesiones: list.length },
        key: [id, ...list.map(sessionId)],
      }));
    }
    for (const s of malformed) {
      out.push(finding('orphan-block-ids', {
        what: `${sessionLabel(s)}: blockIds mal formado`,
        where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [sessionRef(s)] },
        key: ['mal-formado', sessionId(s)],
      }));
    }
    return out;
  },
};
