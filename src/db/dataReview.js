// Lectura de los datos para "Revisar datos": UNA foto de las tablas, solo lectura. No importa ninguna función de escritura
// (hay un test que lo exige y otro que comprueba que todas las transacciones son 'readonly').
import { db } from './database';
import { loadExerciseMeta } from '../constants/exerciseMetadata';
import { runDetectors } from '../utils/dataReview/registry';

export const loadReviewSnapshot = async () => {
  const [history, routines, blocks, customRows] = await Promise.all([
    db.history.toArray(), db.routines.toArray(), db.blocks.toArray(), db.customExercises.toArray(),
  ]);
  return { history, routines, blocks, customNames: customRows.map((r) => r.name), metadata: loadExerciseMeta(), now: Date.now() };
};

export const reviewData = async (detectors) => runDetectors(await loadReviewSnapshot(), detectors);
