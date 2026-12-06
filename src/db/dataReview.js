// Lectura de los datos para "Revisar datos": UNA foto de las tablas, solo lectura. No importa ninguna función de escritura
// (hay un test que lo exige y otro que comprueba que todas las transacciones son 'readonly').
import { db } from './database';
import { loadExerciseMeta } from '../constants/exerciseMetadata';
import { runDetectors } from '../utils/dataReview/registry';
import { TAXONOMY_FLAG } from '../utils/taxonomyMapping';

export const loadReviewSnapshot = async () => {
  const [history, routines, blocks, customRows, settings] = await Promise.all([
    db.history.toArray(), db.routines.toArray(), db.blocks.toArray(), db.customExercises.toArray(), db.settings.toArray(),
  ]);
  // Cuándo se aplicó la limpieza de taxonomía (solo la fecha del flag; el resto de los ajustes no sale de aquí).
  const taxonomyAppliedAt = settings.find((r) => r.key === TAXONOMY_FLAG)?.value?.appliedAt ?? null;
  return { history, routines, blocks, customNames: customRows.map((r) => r.name), metadata: loadExerciseMeta(), taxonomyAppliedAt, now: Date.now() };
};

export const reviewData = async (detectors) => runDetectors(await loadReviewSnapshot(), detectors);
