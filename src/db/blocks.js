import { db } from './database';
import { createAutoBackup } from '../services/backupService';
import { BLOCK_TEMPLATES } from '../constants/blockTemplates';
import { templatesToArchiveOnClose } from '../utils/blockClose';
import { routinesReferencingBlock } from '../utils/trash';
import { trashBlock } from './trash';

export const getAllBlocks   = () => db.blocks.toArray();
export const getBlock      = (id) => db.blocks.get(id);
export const upsertBlock   = (block) => db.blocks.put(block);
export const deleteBlock   = (id) => db.blocks.delete(id);
export const getActiveBlocks = () => db.blocks.where('status').equals('active').toArray();
export const getBlocksByStatus = (status) => db.blocks.where('status').equals(status).toArray();

export const findActiveBlockForTag = async (tag) => {
  const active = await getActiveBlocks();
  return active.find(b => Array.isArray(b.appliesTo) && b.appliesTo.includes(tag)) || null;
};

export const activateBlock = async (id) => {
  const block = await getBlock(id);
  if (!block) return null;
  const updated = { ...block, status: 'active', startedAt: block.startedAt || new Date().toISOString() };
  await upsertBlock(updated);
  return updated;
};

export const pauseBlock = async (id) => {
  const block = await getBlock(id);
  if (!block) return null;
  await upsertBlock({ ...block, status: 'paused' });
  return block;
};

export const resumeBlock = async (id) => {
  const block = await getBlock(id);
  if (!block) return null;
  await upsertBlock({ ...block, status: 'active' });
  return block;
};

// Solo lectura: qué plantillas archivaría cerrar este bloque (la lista que se muestra para confirmar).
export const previewBlockClose = async (id, opts = {}) => {
  const block = await getBlock(id);
  if (!block) return { block: null, templates: [] };
  const [routines, blocks] = await Promise.all([db.routines.toArray(), getAllBlocks()]);
  return { block, templates: templatesToArchiveOnClose(block, routines, blocks, opts) };
};

// Igual, pero para el bloque que un import cierra con `cierra:` (se busca por coachId). `ignoreCoachId` es el
// bloque que ese mismo import crea o actualiza: no cuenta como activo.
export const previewBlockCloseByCoachId = async (closesCoachId, ignoreCoachId = null) => {
  const blocks = await getAllBlocks();
  const block = blocks.find((b) => b.coachId === closesCoachId) || null;
  if (!block || block.status === 'completed') return { block, templates: [] };
  const ignoreBlockIds = ignoreCoachId ? blocks.filter((b) => b.coachId === ignoreCoachId).map((b) => b.id) : [];
  const routines = await db.routines.toArray();
  return { block, templates: templatesToArchiveOnClose(block, routines, blocks, { ignoreBlockIds }) };
};

// Cierra el bloque (los dos caminos: cierre manual e import con `cierra:`) y archiva sus plantillas.
//  1. Backup automático 'pre-block-close'; si falla, se aborta y NO se toca nada.
//  2. status → completed.
//  3. Archiva por FILA (_id, no por routineId) las plantillas de templatesToArchiveOnClose, con
//     archivedByBlockId / archivedAt.
// Devuelve el bloque cerrado + `archivedTemplates` ([{ _id, id, name }]). No des-archiva nada al reabrir.
export const completeBlock = async (id, { ignoreBlockIds = [] } = {}) => {
  const block = await getBlock(id);
  if (!block) return null;
  const [routines, blocks] = await Promise.all([db.routines.toArray(), getAllBlocks()]);
  const templates = templatesToArchiveOnClose(block, routines, blocks, { ignoreBlockIds });

  const backup = await createAutoBackup('pre-block-close');
  if (!backup.success) throw new Error(`Respaldo previo al cierre falló: ${backup.error}`);

  const now = new Date().toISOString();
  const updated = { ...block, status: 'completed', completedAt: now };
  await db.transaction('rw', db.blocks, db.routines, async () => {
    await upsertBlock(updated);
    for (const t of templates) {
      await db.routines.put({ ...t, archived: true, archivedByBlockId: block.id, archivedAt: now });
    }
  });
  return { ...updated, archivedTemplates: templates.map((t) => ({ _id: t._id, id: t.id ?? t.routineId, name: t.name })) };
};

export const archiveBlock = async (id) => {
  const block = await getBlock(id);
  if (!block) return null;
  await upsertBlock({ ...block, status: 'archived' });
  return block;
};

// Qué haría "Eliminar" con este bloque (sin escribir): archivarlo (tiene sesiones o está completado) o moverlo a la
// Papelera (borrador/pausado sin sesiones), y qué plantillas lo referencian (nombres) para avisarlo antes.
export const previewBlockDelete = async (id) => {
  const block = await getBlock(id);
  if (!block) return { action: 'not-found', routines: [] };
  const counts = await getSessionCountsByBlock();
  const archive = (counts.get(id) || 0) > 0 || block.status === 'completed';
  const routines = routinesReferencingBlock(await db.routines.toArray(), id).map((r) => r.name || 'Sin nombre');
  return { action: archive ? 'archive' : 'trash', routines };
};

// Con sesiones o completado: se archiva (no se borra nada). Sin sesiones: va a la Papelera (30 días, vuelve como borrador).
export const smartDeleteBlock = async (id) => {
  const { action, routines } = await previewBlockDelete(id);
  if (action === 'not-found') return { action: 'not-found' };
  if (action === 'archive') {
    await archiveBlock(id);
    return { action: 'archived' };
  }
  await trashBlock(id);
  return { action: 'trashed', routines };
};

// Derives per-block session counts from db.history — replaces the old sessionsLogged
// accumulator, which drifted (incremented on save, never decremented on delete).
// Full-table scan: fine at this app's scale (personal log), no index needed on
// history.blockIds. Returns Map<blockId, count>.
//
// IMPORTANT: never attach this onto objects returned by getBlock()/getAllBlocks() —
// several functions below do `{ ...block, field: x }` then upsertBlock(...) as a
// read-modify-write; a derived value merged into that object would get persisted
// back as if it were real stored data, freezing it exactly like the bug this
// replaces. Compute it separately at each display/logic call site instead.
export const getSessionCountsByBlock = async () => {
  const sessions = await db.history.toArray();
  const counts = new Map();
  for (const s of sessions) {
    if (!Array.isArray(s.blockIds)) continue;
    for (const blockId of s.blockIds) {
      counts.set(blockId, (counts.get(blockId) || 0) + 1);
    }
  }
  return counts;
};

// Creates or merges a block from a Coach YAML `bloque:` section.
// Triggers a backup BEFORE any write — aborts if backup fails.
// On update: preserves id, sessionsLogged (legacy, unused for display — see
// getSessionCountsByBlock above), startedAt, createdAt, status, color.
// A matched block that is 'completed' or 'archived' is NOT touched at all: closing it
// was the athlete's decision, and applying YAML fields would silently change the params
// its historical report shows. Returns action 'skipped-closed' with a warning instead —
// no backup, no write, no auto-reopen, and closesCoachId is not processed either.
export const upsertBlockFromCoach = async (blockMeta) => {
  if (!blockMeta?.coachId) throw new Error('blockMeta.coachId es requerido');

  const allBlocks = await getAllBlocks();
  const existing = allBlocks.find(b => b.coachId === blockMeta.coachId) || null;

  if (existing && (existing.status === 'completed' || existing.status === 'archived')) {
    return {
      action: 'skipped-closed',
      block: existing,
      closed: null,
      archived: [],
      warnings: [`El bloque "${existing.name}" está cerrado. Esta rutina no se va a atribuir a ningún bloque.`],
    };
  }

  const backupResult = await createAutoBackup('pre-block-import');
  if (!backupResult.success) throw new Error(`Respaldo previo a la importación falló: ${backupResult.error}`);

  const warnings = [];

  let block;
  let action;

  if (!existing) {
    const defaultColor = BLOCK_TEMPLATES[blockMeta.type]?.defaultColor || '#f59e0b';
    block = {
      id:             `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      coachId:        blockMeta.coachId,
      name:           blockMeta.name || blockMeta.coachId,
      type:           blockMeta.type || 'custom',
      appliesTo:      blockMeta.appliesTo || [],
      color:          defaultColor,
      status:         'active',
      createdAt:      new Date().toISOString(),
      startedAt:      blockMeta.startedAt || new Date().toISOString(),
      completedAt:    null,
      sessionsLogged: 0,
      sessionsTarget: blockMeta.sessionsTarget ?? null,
      params:         blockMeta.params || {},
      fase:           blockMeta.fase,
      currentWeek:    blockMeta.currentWeek,
      // Vestigial: stays zeroed forever, nothing computes or reads it. Evaluating
      // fatigue is the Coach's role (P6), not the app's — left in place rather than
      // migrated out of saved blocks for a field that was already inert.
      fatigueSignals: { rpeOverTargetCount: 0, progressStallSessions: 0, lastChecked: null },
    };
    action = 'created';
  } else {
    // Only update fields the Coach explicitly sent — never touch sessionsLogged,
    // startedAt, createdAt, id, status, color, or fatigueSignals.
    const updates = {};
    if (blockMeta.name           != null) updates.name           = blockMeta.name;
    if (blockMeta.type           != null) updates.type           = blockMeta.type;
    if (blockMeta.fase           != null) updates.fase           = blockMeta.fase;
    if (blockMeta.currentWeek    != null) updates.currentWeek    = blockMeta.currentWeek;
    if (blockMeta.appliesTo      != null) updates.appliesTo      = blockMeta.appliesTo;
    if (blockMeta.sessionsTarget != null) updates.sessionsTarget = blockMeta.sessionsTarget;
    // Merge, don't replace: a YAML whose params carry only some keys (e.g. reps_rango
    // without backoff_pct) must not erase the others already stored on the block.
    if (blockMeta.params         != null) updates.params         = { ...(existing.params || {}), ...blockMeta.params };
    block = { ...existing, ...updates };
    action = 'updated';
  }

  await upsertBlock(block);

  // Close a previous block if Coach requested it
  let closed = null;
  let archived = [];
  if (blockMeta.closesCoachId) {
    const toClose = allBlocks.find(b => b.coachId === blockMeta.closesCoachId);
    if (toClose) {
      if (toClose.status !== 'completed') {
        try {
          // El bloque que este import crea/actualiza no cuenta como "activo" para la regla de plantillas sin blockId.
          closed = await completeBlock(toClose.id, { ignoreBlockIds: [block.id] });
          archived = closed?.archivedTemplates || [];
        } catch (e) {
          warnings.push(`No se cerró el bloque "${toClose.name}": ${e.message}`);
        }
      } else {
        closed = toClose;
        warnings.push(`Bloque "${toClose.name}" ya estaba completado`);
      }
    } else {
      warnings.push(`Bloque "${blockMeta.closesCoachId}" no encontrado — puede haberse creado manualmente sin coachId`);
    }
  }

  return { action, block, closed, archived, warnings };
};

export const cloneBlock = async (sourceId) => {
  const source = await getBlock(sourceId);
  if (!source) return null;

  const baseName = (source.name || 'Bloque').replace(/\s*\(repetido(\s*\d+)?\)\s*$/i, '');
  const allBlocks = await getAllBlocks();
  const esc = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${esc}\\s*\\(repetido(\\s*\\d+)?\\)\\s*$`, 'i');

  let maxNum = 0;
  for (const b of allBlocks) {
    if (b.name === `${baseName} (repetido)`) maxNum = Math.max(maxNum, 1);
    const m = (b.name || '').match(regex);
    if (m && m[1]) {
      const n = parseInt(m[1].trim(), 10);
      if (!isNaN(n)) maxNum = Math.max(maxNum, n);
    }
  }

  const newName = maxNum === 0
    ? `${baseName} (repetido)`
    : `${baseName} (repetido ${maxNum + 1})`;

  const cloned = {
    ...source,
    id:             `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    // A clone is a new block — it must not claim the original's Coach identity, or
    // upsertBlockFromCoach could match it instead of (or alongside) the original. If the
    // Coach later uses it, the YAML assigns the coachId.
    coachId:        null,
    name:           newName,
    status:         'draft',
    createdAt:      new Date().toISOString(),
    startedAt:      null,
    completedAt:    null,
    sessionsLogged: 0,
    fatigueSignals: { rpeOverTargetCount: 0, progressStallSessions: 0, lastChecked: null },
  };

  await upsertBlock(cloned);
  return cloned;
};
