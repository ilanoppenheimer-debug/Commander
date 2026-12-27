// Zona 5, F1: el import de una rutina fuera del componente, en dos pasos. `readRoutine` solo LEE (texto, ejercicios, plantillas,
// bloques); `applyRoutine` es lo único que escribe. El asistente viejo no usa esto: queda como está y es la referencia de paridad.
import { parseRoutineMarkdown } from './parser';
import { cleanRoutineText } from './cleanText';
import { matchRoutineExercises, literalNames } from './exerciseMatching';
import { convertImportedToRoutine, findExistingTemplate, createExerciseFromImport, syncExerciseMetadataFromImport, detectMeasurementSignals } from './converter';
import { setMeasurement } from '../../constants/exerciseMetadata';
import { getAllBlocks, getSessionCountsByBlock, upsertBlockFromCoach, previewBlockCloseByCoachId } from '../../db/blocks';
import { db } from '../../db/database';
import { useSessionStore } from '../../stores/sessionStore';
import { plural } from '../plural';

// El nombre con el que se guarda (misma precedencia que convertImportedToRoutine).
export const resolvedName = (name, mappings, overrides = {}) => overrides[name] || mappings[name]?.exerciseName || name;

// Se guarda como ejercicio NUEVO con el nombre del Coach: sin calce, parecido sin elegir o «Crear como nuevo».
export const isNewExercise = (name, mappings, overrides = {}) => {
  const chosen = overrides[name];
  if (chosen) return chosen === name;
  const m = mappings[name];
  return !m || m.type === 'none' || m.type === 'fuzzy';
};

// Avisos de medición, evaluados con el nombre RESUELTO (el asistente viejo usa el del Coach). Uno por nombre.
export const measurementNotices = (exercises, mappings, overrides) => {
  const seen = new Set();
  return detectMeasurementSignals((exercises || []).map((e) => ({ ...e, name: resolvedName(e.name, mappings, overrides) })))
    .filter((n) => !seen.has(n.exerciseName) && seen.add(n.exerciseName));
};

const CLOSED = ['completed', 'archived'];

export const readRoutine = async (text) => {
  try {
    const result = parseRoutineMarkdown(cleanRoutineText(text), { literalNames: await literalNames() });
    if (!result.success) return { ok: false, errors: result.errors, warnings: result.warnings || [] };
    const parsed = result.routine;
    const { mappings } = await matchRoutineExercises(parsed);
    const existing = await findExistingTemplate(parsed);

    const meta = parsed.blockMeta;
    const block = meta?.coachId ? (await getAllBlocks()).find((b) => b.coachId === meta.coachId) || null : null;
    const blockClosed = !!block && CLOSED.includes(block.status);
    // `cierra:` — `target` es el bloque que se cerraría (null = no se encuentra) y `templates` lo que se archivaría con él.
    const close = meta?.closesCoachId ? await previewBlockCloseByCoachId(meta.closesCoachId, meta.coachId) : null;

    let sessionCount = 0;
    let duplicate = null;
    if (block) {
      sessionCount = (await getSessionCountsByBlock()).get(block.id) || 0;
      if (parsed.sessionNum != null) {
        duplicate = (await db.history.toArray()).find((s) =>
          Array.isArray(s.blockIds) && s.blockIds.includes(block.id) && s.sessionNum === parsed.sessionNum) || null;
      }
    }

    return {
      ok: true, parsed, warnings: [...(result.warnings || [])], mappings, existing,
      block, blockClosed, close: close && { target: close.block, templates: close.templates }, sessionCount, duplicate,
    };
  } catch (e) {
    return { ok: false, errors: [`Error inesperado: ${e.message}`], warnings: [] };
  }
};

export const defaultSaveMode = (reading) => (reading.existing ? 'replace' : 'new');

const archivedMessage = (archived) => `${plural(archived.length, 'plantilla archivada', 'plantillas archivadas')}: ${archived.map((t) => t.name).join(', ')}`;

// Lo que el atleta tiene que saber del bloque (incluido «está cerrado»). Vacío si no pasó nada que avisar.
const blockMessages = (result) => [...(result.archived?.length ? [archivedMessage(result.archived)] : []), ...(result.warnings || [])];

const hasActiveSession = () => useSessionStore.getState().session != null;

let running = false;
// El guardado del bloque que «Solo iniciar» deja corriendo: la sesión no lo espera, pero otro intento no escribe hasta que termine
// (bien o mal). Sin esto, un reintento podía no ver el bloque todavía y crearlo dos veces.
let pendingBlock = Promise.resolve();

// Aplica las decisiones y parte la sesión. Mismo orden que el asistente viejo: ejercicios nuevos → metadatos → medición →
// bloque (con su respaldo) → plantilla con blockId → sesión. Con «Solo iniciar» no se espera al bloque: la sesión manda.
//   decisions: { saveMode: 'replace'|'new'|'temporary', overrides: {nombreCoach: nombre}, measurement: {nombreResuelto: 'reps'|'time'},
//                equipment: {nombreCoach: id} }
// Devuelve { ok: true, routine } o { ok: false, reason: 'busy'|'active-session'|'error', message? }. Reintentar no duplica nada:
// los ejercicios son únicos por nombre, el bloque por coachId y la plantilla por el id de esta lectura.
export const applyRoutine = async (reading, decisions = {}, { start, onBlockMessage = () => {} } = {}) => {
  if (running) return { ok: false, reason: 'busy' };
  if (hasActiveSession()) return { ok: false, reason: 'active-session' };
  running = true;
  try {
    await pendingBlock;
    if (hasActiveSession()) return { ok: false, reason: 'active-session' };
    const { mappings, existing } = reading;
    const { overrides = {}, measurement = {}, equipment = {}, saveMode = defaultSaveMode(reading) } = decisions;
    const parsed = {
      ...reading.parsed,
      exercises: reading.parsed.exercises.map((e) => (equipment[e.name] && !e.equipment ? { ...e, equipment: equipment[e.name] } : e)),
    };
    const notices = measurementNotices(parsed.exercises, mappings, overrides); // antes de escribir nada

    for (const ex of parsed.exercises.filter((e) => isNewExercise(e.name, mappings, overrides))) await createExerciseFromImport(ex);
    for (const ex of parsed.exercises) syncExerciseMetadataFromImport(ex, resolvedName(ex.name, mappings, overrides));
    for (const n of notices) {
      if (measurement[n.exerciseName]) setMeasurement(n.exerciseName, measurement[n.exerciseName]);
      else if (n.type === 'auto') setMeasurement(n.exerciseName, n.measurementDetected); // un conflicto sin elegir no se toca
    }

    const temporary = saveMode === 'temporary';
    let blockId = null;
    if (parsed.blockMeta) {
      const upsert = upsertBlockFromCoach(parsed.blockMeta).then(
        (result) => { blockMessages(result).forEach((m) => onBlockMessage(m)); return result; },
        (e) => { onBlockMessage(`Bloque no procesado: ${e.message}`); return null; },
      );
      if (temporary) pendingBlock = upsert; // nunca rechaza
      else {
        const result = await upsert;
        if (result && result.action !== 'skipped-closed') blockId = result.block?.id ?? null;
      }
    }

    const toSave = saveMode === 'replace' && existing ? { ...parsed, _replaceTargetId: existing.id } : parsed;
    const routine = await convertImportedToRoutine(toSave, mappings, overrides, saveMode, temporary ? {} : { blockId });

    if (hasActiveSession()) return { ok: false, reason: 'active-session' };
    (start ?? useSessionStore.getState().startSession)(routine);
    return { ok: true, routine };
  } catch (e) {
    return { ok: false, reason: 'error', message: e.message };
  } finally {
    running = false;
  }
};
