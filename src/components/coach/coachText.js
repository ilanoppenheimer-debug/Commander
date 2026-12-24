import { shortBlockName } from '../routines/rutinasText';
import { BLOCK_TEMPLATES } from '../../constants/blockTemplates';
import { resolvedName } from '../../utils/routineImport/flow';
import { plural } from '../../utils/plural';

// Lo que muestra el flujo «pegar → nombres → revisión» (zona 5, F2). PURO: no lee ni escribe.

// ¿Parece una rutina aunque el parser la rechace? Entonces el texto se deja en el cuadro para corregirlo; si no, se descarta.
export const looksLikeRoutine = (text) =>
  /^\s*#\s*EJERCICIO\s*:/im.test(text) || (/^\s*---\s*$/m.test(text) && /^\s*nombre\s*:/im.test(text));

// Los nombres que hay que preguntar (parecidos y desconocidos), una vez cada uno, en el orden de la rutina.
export const namesToAsk = (reading) => [...new Set(reading.parsed.exercises.map((e) => e.name))]
  .filter((n) => ['fuzzy', 'none'].includes(reading.mappings[n]?.type));

export const candidatesOf = (m) => (m.family ? m.candidates : (m.candidates || []).slice(0, 4));

const closes = (reading) => !!reading.close?.target && reading.close.target.status !== 'completed' && !reading.blockClosed;

export const blockLine = (reading) => {
  const meta = reading.parsed.blockMeta;
  if (!meta) return null;
  const { block, blockClosed } = reading;
  const right = blockClosed ? [] : [
    block ? (meta.currentWeek != null ? `Semana ${meta.currentWeek}` : null) : 'Nuevo',
    closes(reading) ? `cierra ${meta.closesCoachId}` : null,
  ];
  return {
    name: shortBlockName(meta.name || block?.name || meta.coachId),
    color: block?.color || BLOCK_TEMPLATES[meta.type]?.defaultColor || '#f59e0b',
    right: right.filter(Boolean).join(' · '),
  };
};

// Avisos de una línea, primero los que cambian datos. Con el bloque ya cerrado no se cierra ni archiva nada: solo se dice eso.
export const reviewNotices = (reading, saveMode) => {
  const { parsed, existing, close, blockClosed, duplicate, warnings } = reading;
  const meta = parsed.blockMeta;
  const out = [];
  if (closes(reading)) {
    // La plantilla que se reemplaza vuelve a quedar activa al guardarse: no cuenta.
    const names = close.templates.filter((t) => !(saveMode === 'replace' && existing && t._id === existing._id)).map((t) => t.name);
    if (names.length) out.push({ text: `${names.length === 1 ? 'Se archiva' : 'Se archivan'} ${plural(names.length, 'plantilla')} de ${close.target.coachId}`, names });
  }
  if (blockClosed) out.push({ text: `El bloque ${meta.coachId} está cerrado: la rutina no se atribuye a ningún bloque` });
  else {
    if (duplicate) out.push({ text: `Ya hay una sesión ${parsed.sessionNum} de este bloque` });
    if (close && !close.target) out.push({ text: `No se encontró el bloque ${meta.closesCoachId} para cerrar` });
  }
  return [...out, ...warnings.map((text) => ({ text }))];
};

// Grupos de superserie tal como se van a guardar: la misma letra en ejercicios seguidos (dos o más).
export const supersetOf = (exercises, i) => {
  const g = exercises[i].supersetGroup;
  if (g == null) return null;
  return exercises[i - 1]?.supersetGroup === g || exercises[i + 1]?.supersetGroup === g ? g : null;
};

export const setWeight = (s) => (/^PC/i.test(s.planned?.weight || '') ? s.planned.weight : `${s.weight || s.planned?.weight || '–'} kg`);
export const setReps = (s) => s.reps || s.planned?.reps || s._rawReps || '–';
export const setRpe = (s) => s.rpe || s.planned?.rpeText || '';

export const templateLine = (reading, saveMode) => {
  if (saveMode === 'temporary') return 'Solo iniciar, sin guardar';
  return saveMode === 'replace' ? `Reemplaza la plantilla ${reading.existing.name}` : 'Se guarda como plantilla';
};

export const nameShownFor = (reading, coachName, overrides) => resolvedName(coachName, reading.mappings, overrides);
