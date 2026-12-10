// Acciones de "Revisar datos": PURO. Dado un hallazgo y la foto de los datos, devuelve QUÉ se haría (o null si ese hallazgo solo
// es un aviso). No escribe ni lee la base: la ejecución, el backup previo y el diario de Deshacer están en db/dataReviewActions.js.
//
// Un plan: { type, label, confirm: { title, message, items?, confirmLabel, danger? }, noUndo?, ops: [op] }
//   op: { op: 'patch', table, key, patch } | { op: 'delete', table, key } | { op: 'trash', table, key, kind }
// `key` es la clave primaria de la fila (_id en history/routines, id en blocks). Las acciones actúan por FILA, nunca por historyId/routineId.
import { arr, ms, sessionId, stableId } from './shared';
import { routineRuntimeFields } from './routines';
import { normalizeRoutineName } from '../routineNaming';
import { stripRuntimeFields } from '../runtimeFields';
import { planRoutineDedupe } from '../routineDedupe';
import { routinesReferencingBlock } from '../trash';
import { getFamilyEntry } from '../../constants/exerciseFamilies';
import { EQUIPMENT_LABEL_ES } from '../exerciseVariant';

// Huella del hallazgo: si cambia lo que muestra (conteos, nombres, fechas), un descarte anterior deja de valer.
export const fingerprint = (f) => stableId('fp', [JSON.stringify([f.what, f.why ?? null, f.evidence ?? null, f.lines ?? null, (f.where?.refs ?? []).map((r) => [r.id, r.label])])]);

const rowKey = (ref) => { const m = /^_id:(\d+)$/.exec(String(ref?.id ?? '')); return m ? Number(m[1]) : null; };
const q = (name) => `«${name || 'Sin nombre'}»`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Las referencias de un hallazgo de sesión se resuelven a UNA fila cada una; si alguna es ambigua (mismo historyId en dos filas) no hay acción.
const resolveSessions = (f, history) => {
  const rows = [];
  for (const ref of arr(f.where?.refs)) {
    const hit = arr(history).filter((s) => s && sessionId(s) === ref.id);
    if (hit.length !== 1) return null;
    rows.push(hit[0]);
  }
  return rows.length ? rows : null;
};
const routineRow = (f, routines) => {
  const key = rowKey(f.where?.refs?.[0]);
  return key == null ? null : arr(routines).find((r) => r && r._id === key) ?? null;
};

const PLANNERS = {
  // Bloque borrador repetido: solo con gemelo (un borrador sin gemelo puede ser el próximo bloque del Coach) y sin plantillas que lo usen.
  'unused-draft-blocks': (f, { blocks, routines, history }) => {
    if (!f.evidence?.copiaDe) return null;
    const id = f.where.refs[0].id;
    const b = arr(blocks).find((x) => x && String(x.id) === id);
    if (!b || b.status !== 'draft') return null;
    if (arr(history).some((s) => arr(s?.blockIds).includes(b.id))) return null;
    if (routinesReferencingBlock(routines, b.id).length) return null;
    return {
      type: 'trash-block', label: 'Borrar',
      confirm: { title: `¿Mover ${q(b.name)} a la Papelera?`, message: 'Puedes recuperarlo 30 días.', confirmLabel: 'Mover a la Papelera', danger: true },
      ops: [{ op: 'trash', table: 'blocks', key: b.id, kind: 'block' }],
    };
  },

  'routine-name-spaces': (f, { routines }) => {
    const r = routineRow(f, routines);
    if (!r || typeof r.name !== 'string') return null;
    const name = r.name.trim();
    if (!name || name === r.name) return null;
    // Si al recortar choca con otra plantilla activa (la regla de nombres únicos), no se toca: queda como aviso.
    if (!r.archived && arr(routines).some((o) => o && o._id !== r._id && !o.archived && o.routineId !== r.routineId && normalizeRoutineName(o.name) === normalizeRoutineName(name))) return null;
    return {
      type: 'trim-name', label: 'Recortar',
      confirm: { title: '¿Recortar el nombre?', message: `${q(r.name)} → ${q(name)}`, confirmLabel: 'Recortar' },
      ops: [{ op: 'patch', table: 'routines', key: r._id, patch: { name } }],
    };
  },

  'routine-runtime-fields': (f, { routines }) => {
    const r = routineRow(f, routines);
    if (!r || r.archived) return null;
    const exercises = stripRuntimeFields(JSON.parse(JSON.stringify(arr(r.exercises))), { keepRpe: !!r.isImported });
    if (routineRuntimeFields.run({ routines: [{ ...r, exercises }] }).length) return null; // no la deja limpia: no se ofrece
    return {
      type: 'strip-runtime', label: 'Limpiar',
      confirm: { title: `¿Limpiar ${q(r.name)}?`, message: 'Se quitan los datos de la sesión. Pesos, reps y notas del Coach quedan.', confirmLabel: 'Limpiar' },
      ops: [{ op: 'patch', table: 'routines', key: r._id, patch: { exercises } }],
    };
  },

  // Filas con el mismo routineId: queda la del import más reciente (pasada 1 del orden de plantillas, solo sobre este grupo).
  'duplicate-routine-rows': (f, { routines }) => {
    const keys = arr(f.where?.refs).map(rowKey);
    if (!keys.length || keys.some((k) => k == null)) return null;
    const rows = keys.map((k) => arr(routines).find((r) => r && r._id === k));
    if (rows.some((r) => !r)) return null;
    const plan = planRoutineDedupe(rows, { blockStart: null });
    if (!plan.pass1.remove.length) return null;
    return {
      type: 'dedupe-rows', label: 'Ordenar',
      confirm: { title: `¿Ordenar ${q(rows[rows.length - 1].name)}?`, message: `Se elimina ${plural(plan.pass1.remove.length, 'fila repetida', 'filas repetidas')} y queda la del import más reciente.`, confirmLabel: 'Ordenar', danger: true },
      ops: [
        ...plan.pass1.inherit.map((i) => ({ op: 'patch', table: 'routines', key: i.row._id, patch: { lastPerformed: i.lastPerformed } })),
        ...plan.pass1.remove.map((r) => ({ op: 'delete', table: 'routines', key: r._id })),
      ],
    };
  },

  // Solo las copias "fuertes" (hallazgo 'revisar'); queda la más antigua. Las débiles (horarios distintos) son aviso.
  'duplicate-sessions': (f, { history }) => {
    if (f.severity !== 'revisar') return null;
    const rows = resolveSessions(f, history);
    if (!rows || rows.length < 2) return null;
    const sorted = [...rows].sort((a, b) => ms(a.completedAt) - ms(b.completedAt) || a._id - b._id);
    const extra = sorted.slice(1);
    return {
      type: 'trash-sessions', label: 'Mover copias a la Papelera',
      confirm: { title: '¿Mover las copias a la Papelera?', message: `Queda la más antigua. Puedes recuperarlas 30 días. Van ${plural(extra.length, 'copia', 'copias')}.`, confirmLabel: 'Mover a la Papelera', danger: true },
      ops: extra.map((s) => ({ op: 'trash', table: 'history', key: s._id, kind: 'session' })),
    };
  },

  'empty-sessions': (f, { history }) => {
    const rows = resolveSessions(f, history);
    if (!rows || rows.length !== 1) return null;
    return {
      type: 'trash-sessions', label: 'Mover a la Papelera',
      confirm: { title: '¿Mover la sesión a la Papelera?', message: `${q(rows[0].name)}. Puedes recuperarla 30 días.`, confirmLabel: 'Mover a la Papelera', danger: true },
      ops: [{ op: 'trash', table: 'history', key: rows[0]._id, kind: 'session' }],
    };
  },

  // Solo "sin historyId". Los repetidos quedan como aviso (cuál conservar es decisión tuya).
  'history-id-problems': (f, { history, now }) => {
    if (f.evidence?.tipo !== 'sin-id') return null;
    const key = rowKey(f.where?.refs?.[0]);
    const s = arr(history).find((x) => x && x._id === key);
    if (!s || s.historyId) return null;
    return {
      type: 'assign-id', label: 'Asignar id',
      confirm: { title: '¿Asignar un id a la sesión?', message: `${q(s.name)}. No cambia nada más.`, confirmLabel: 'Asignar' },
      ops: [{ op: 'patch', table: 'history', key: s._id, patch: { historyId: `hist-${now ?? Date.now()}-${s._id}` } }],
    };
  },

  // Corrige el implemento de las variantes de UN solo implemento al de la ficha (solo ese campo; series y datos intactos).
  'implement-not-offered': (f, { history }) => {
    const rows = resolveSessions(f, history);
    if (!rows || rows.length !== 1) return null;
    const s = rows[0];
    const fixes = [];
    const exercises = arr(s.exercises).map((ex) => {
      const offered = ex?.equipment ? getFamilyEntry(ex.name)?.equipment : null;
      if (!(Array.isArray(offered) && offered.length === 1 && offered[0] !== ex.equipment)) return ex;
      fixes.push(`«${ex.name}»: ${EQUIPMENT_LABEL_ES[ex.equipment] || ex.equipment} → ${EQUIPMENT_LABEL_ES[offered[0]] || offered[0]}`);
      return { ...ex, equipment: offered[0] };
    });
    if (!fixes.length) return null;
    return {
      type: 'fix-implement', label: 'Corregir implemento',
      confirm: { title: '¿Corregir el implemento?', message: 'Solo cambia el implemento; series y pesos quedan igual.', items: fixes, confirmLabel: 'Corregir' },
      ops: [{ op: 'patch', table: 'history', key: s._id, patch: { exercises } }],
    };
  },

  // Sin Deshacer: reescribe nombres en historial y plantillas. Descarga un backup y usa la migración de siempre (con su verificación).
  'taxonomy-pending': (f) => ({
    type: 'taxonomy', label: 'Aplicar', noUndo: true,
    confirm: { title: '¿Aplicar la limpieza de nombres?', message: 'Cambia esto. Pesos y reps no cambian. Descarga un respaldo y no se puede deshacer: ese respaldo es tu copia de seguridad.', items: f.lines?.length ? f.lines : null, confirmLabel: 'Aplicar', danger: true },
    ops: [],
  }),
};

export const planAction = (f, snapshot) => {
  const planner = PLANNERS[f?.detector];
  if (!planner || !f.where) return null;
  try { return planner(f, snapshot) || null; } catch { return null; }
};

// Resumen para la pantalla (sin las operaciones).
export const actionSummary = (plan) => (plan ? { type: plan.type, label: plan.label, confirm: plan.confirm, noUndo: !!plan.noUndo } : null);

// Descartes: quita de un resultado los hallazgos descartados cuya huella sigue igual. Devuelve el resultado filtrado, la lista de
// descartados vigentes y los ids a podar (el dato cambió → la huella ya no coincide, o el hallazgo ya no existe).
export const applyDismissals = (result, dismissed, { detectorsRun } = {}) => {
  const map = dismissed && typeof dismissed === 'object' ? dismissed : {};
  const present = new Map();
  for (const g of result.groups) for (const f of g.findings) present.set(f.id, f);
  const failed = new Set(result.groups.filter((g) => g.error).map((g) => g.id));
  const live = []; const stale = [];
  for (const [id, entry] of Object.entries(map)) {
    const det = id.split(':')[0];
    if (detectorsRun && !detectorsRun.includes(det)) continue;
    if (failed.has(det)) { live.push({ id, ...entry }); continue; }
    const f = present.get(id);
    if (f && f.fingerprint === entry.fingerprint) live.push({ id, ...entry }); else stale.push(id);
  }
  const hidden = new Set(live.map((d) => d.id));
  const groups = result.groups.map((g) => ({ ...g, findings: g.findings.filter((f) => !hidden.has(f.id)) })).filter((g) => g.findings.length || g.error);
  const all = groups.flatMap((g) => g.findings);
  return {
    result: { ...result, groups, total: all.length, revisar: all.filter((f) => f.severity === 'revisar').length, aviso: all.filter((f) => f.severity === 'aviso').length },
    dismissed: live.sort((a, b) => String(b.at).localeCompare(String(a.at))),
    stale,
  };
};
