// Detectores sobre la tabla `routines` (plantillas). Puros y de solo lectura.
import { arr, num, finding } from './shared';
import { normalizeRoutineName } from '../routineNaming';

const rid = (r) => String(r?.routineId ?? r?.id ?? `_id:${r?._id}`);
const rname = (r) => r?.name || 'Sin nombre';
const where = (rows) => ({ kind: 'routine', label: `Rutinas · ${rname(rows[0])}`, refs: rows.map((r) => ({ id: `_id:${r._id}`, label: rname(r) })) });

// ── 2. Plantillas activas con nombre repetido ─────────────────────────────────────────────────────────
// Regla de la app: no hay dos plantillas ACTIVAS con el mismo nombre normalizado (sin mayúsculas ni tildes). Filas con el mismo
// routineId cuentan como una sola (eso es el detector 12).
export const duplicateRoutineNames = {
  id: 'duplicate-routine-names',
  title: 'Plantillas con nombre repetido',
  hint: null,
  run({ routines }) {
    const groups = new Map();
    for (const r of arr(routines)) {
      if (!r || r.archived) continue;
      const key = normalizeRoutineName(r.name);
      if (!key) continue;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    const out = [];
    for (const [, rows] of groups) {
      const distinct = new Set(rows.map(rid));
      if (distinct.size < 2) continue;
      out.push(finding('duplicate-routine-names', {
        what: `«${rname(rows[0])}» está ${distinct.size} veces entre las activas`,
        where: where(rows),
      }));
    }
    return out;
  },
};

// ── 6. Plantillas con campos de runtime ────────────────────────────────────────────────────────────────
// Una plantilla no debe traer lo que solo tiene sentido dentro de la sesión que lo generó (ver utils/runtimeFields.js):
// ejercicio: finishedAt, exerciseNotes · serie: completed en true, seconds, companionValue y el RPE registrado.
// El RPE solo cuenta si la plantilla NO es importada (en las importadas es el del Coach).
// SOLO las plantillas ACTIVAS: en una archivada es ruido, porque al desarchivarla y iniciar una sesión stripRuntimeFields la limpia.
export const routineRuntimeFields = {
  id: 'routine-runtime-fields',
  title: 'Plantillas con datos de sesión',
  hint: 'Quedaron guardados desde una sesión.',
  run({ routines }) {
    const out = [];
    for (const r of arr(routines)) {
      if (!r || r.archived) continue;
      const fields = new Set(); let items = 0;
      for (const ex of arr(r.exercises)) {
        let hit = false;
        if (ex?.finishedAt) { fields.add('finishedAt'); hit = true; }
        if (ex?.exerciseNotes) { fields.add('exerciseNotes'); hit = true; }
        for (const s of arr(ex?.sets)) {
          let sHit = false;
          if (s?.completed === true) { fields.add('completed'); sHit = true; }
          if (num(s?.seconds) > 0) { fields.add('seconds'); sHit = true; }
          if (s?.companionValue != null && s.companionValue !== '') { fields.add('companionValue'); sHit = true; }
          if (!r.isImported && num(s?.rpe) > 0) { fields.add('rpe'); sHit = true; }
          if (sHit) items += 1;
        }
        if (hit) items += 1;
      }
      if (!fields.size) continue;
      out.push(finding('routine-runtime-fields', {
        what: `«${rname(r)}»: trae datos de una sesión (${[...fields].join(', ')})`,
        where: where([r]),
        evidence: { campos: [...fields], cantidad: items },
      }));
    }
    return out;
  },
};

// ── 12. Plantillas con filas repetidas por routineId ──────────────────────────────────────────────────
// `routineId` tiene un índice NO único: varios imports en modo "reemplazar" dejaron varias filas con el mismo id.
export const duplicateRoutineRows = {
  id: 'duplicate-routine-rows',
  title: 'Plantillas con filas repetidas',
  hint: null,
  run({ routines }) {
    const groups = new Map();
    for (const r of arr(routines)) {
      if (!r || r.routineId == null || r.routineId === '') continue;
      if (!groups.has(r.routineId)) groups.set(r.routineId, []);
      groups.get(r.routineId).push(r);
    }
    return [...groups.values()].filter((rows) => rows.length >= 2).map((rows) => finding('duplicate-routine-rows', {
      what: `«${rname(rows[rows.length - 1])}»: ${rows.length} filas con el mismo id`,
      where: where(rows),
    }));
  },
};

// ── 13. Plantillas archivadas por un bloque que ya no existe ─────────────────────────────────────────
export const orphanArchivedByBlock = {
  id: 'orphan-archived-by-block',
  title: 'Plantillas archivadas por un bloque borrado',
  hint: null,
  run({ routines, blocks }) {
    const ids = new Set(arr(blocks).filter(Boolean).map((b) => b.id));
    return arr(routines).filter((r) => r && r.archivedByBlockId && !ids.has(r.archivedByBlockId)).map((r) => finding('orphan-archived-by-block', {
      what: `«${rname(r)}» se archivó por un bloque que ya no existe`,
      where: where([r]),
      evidence: { bloque: r.archivedByBlockId },
    }));
  },
};

// ── 14. Plantillas con espacios al inicio o al final del nombre ("Piernas A ") ─────────────────────────
// Rompe la regla de nombres únicos (el nombre normalizado no los ve, pero se muestran y se ordenan distinto).
export const routineNameSpaces = {
  id: 'routine-name-spaces',
  title: 'Plantillas con espacios en el nombre',
  hint: null,
  run({ routines }) {
    return arr(routines).filter((r) => r && typeof r.name === 'string' && r.name !== r.name.trim()).map((r) => finding('routine-name-spaces', {
      what: `«${r.name}» tiene espacios al inicio o al final`,
      where: where([r]),
      evidence: { nombre: r.name, recortado: r.name.trim() },
    }));
  },
};
