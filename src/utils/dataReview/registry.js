// Registro de detectores de "Revisar datos" y su ejecución. PURO y de SOLO LECTURA: recibe una foto de los datos
// ({ history, routines, blocks, customNames, metadata, now }) y devuelve los hallazgos agrupados por detector.
// Cero escrituras: nada de aquí llama a Dexie ni a localStorage (la lectura de la base está en db/dataReview.js).
//
// Un detector: { id, title, hint (una línea o null), run(foto) → hallazgos }.
// Un hallazgo: { id estable, detector, severity: 'revisar' | 'aviso', what (una línea), why (solo si no es obvio) | null,
//                where: { kind: 'session' | 'routine' | 'block' | 'exercise' | 'taxonomy', label, refs: [{ id, label }] }, evidence }.
import { duplicateSessions, emptySessions, implausibleValues, historyIdProblems, impossibleDates, suspiciousDuration, planFromOtherExercise, implementNotOffered } from './sessions';
import { duplicateRoutineNames, routineRuntimeFields, duplicateRoutineRows, orphanArchivedByBlock, routineNameSpaces } from './routines';
import { unusedDraftBlocks, orphanBlockIds } from './blocks';
import { unknownExercises, unusedCustomExercises, taxonomyPending } from './exercises';

export const DETECTORS = Object.freeze([
  duplicateSessions, duplicateRoutineNames, emptySessions, unusedDraftBlocks, unknownExercises, routineRuntimeFields,
  orphanBlockIds, implausibleValues, historyIdProblems, impossibleDates, suspiciousDuration, duplicateRoutineRows,
  orphanArchivedByBlock, unusedCustomExercises, routineNameSpaces, taxonomyPending, planFromOtherExercise, implementNotOffered,
]);

const rank = (g) => (g.findings.some((f) => f.severity === 'revisar') ? 0 : 1);

// Corre todos los detectores. Uno que falla no tumba a los demás: su grupo trae `error` y sin hallazgos.
export const runDetectors = (snapshot, detectors = DETECTORS) => {
  const groups = detectors.map((d) => {
    try {
      const findings = d.run(snapshot) || [];
      return { id: d.id, title: d.title, hint: d.hint ?? null, findings, error: null };
    } catch (e) {
      return { id: d.id, title: d.title, hint: d.hint ?? null, findings: [], error: String(e?.message || e) };
    }
  });
  const withFindings = groups.filter((g) => g.findings.length || g.error);
  withFindings.sort((a, b) => (a.error ? 2 : rank(a)) - (b.error ? 2 : rank(b)) || b.findings.length - a.findings.length);
  const all = groups.flatMap((g) => g.findings);
  return {
    groups: withFindings,
    total: all.length,
    revisar: all.filter((f) => f.severity === 'revisar').length,
    aviso: all.filter((f) => f.severity === 'aviso').length,
    errores: groups.filter((g) => g.error).length,
  };
};

// Texto para copiar (y pegar al Coach o a quien ayude a calibrar): una línea por hallazgo.
export const buildReviewReport = (result, { when = '' } = {}) => {
  const lines = [`=== REVISAR DATOS${when ? ` · ${when}` : ''} ===`];
  if (!result.groups.length) lines.push('No encontré nada que revisar.');
  for (const g of result.groups) {
    lines.push('', `## ${g.title} (${g.findings.length})`);
    if (g.error) lines.push(`- No pude revisar este grupo: ${g.error}`);
    for (const f of g.findings) {
      lines.push(`- [${f.severity === 'revisar' ? 'Revisar' : 'Aviso'}] ${f.what}${f.why ? ` (${f.why})` : ''} → ${f.where.label}`);
      for (const l of f.lines || []) lines.push(`    · ${l}`);
    }
  }
  return lines.join('\n');
};
