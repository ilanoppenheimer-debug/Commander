// Las marcas de migración (y los datos atados a lo que había) que viven fuera de los datos, en UNA lista. PURO.
//
// Se usa al restaurar un respaldo SIN `settings`: las preferencias del teléfono se conservan, pero las marcas de `repetir` se borran
// para que esas tareas vuelvan a correr sobre lo restaurado. tests/restaurarMarcas.test.js falla si aparece una clave o una migración
// que no esté aquí.
export const SETTINGS_MARKS = Object.freeze({
  // Migraciones que corren solas al abrir: se borran para que repasen lo restaurado.
  sanitizedInvalidSets_v1: 'repetir',
  addNotesFieldsMigratedV1: 'repetir',
  muscleGroupsMigratedV1: 'repetir',
  backfillBlock2ABlockIdsV1: 'repetir',
  cleanupResidualBlocksV1: 'repetir',
  // Acciones de «Revisar datos»: su marca guarda cómo deshacer sobre los datos de ANTES. Se borran (se vuelven a ofrecer).
  routinesDedupeV1: 'repetir',
  taxonomyV1: 'repetir',
  reviewUndoV1: 'repetir',
  // NO se repite: esta migración crea bloques a partir de `modes`, que es una preferencia del teléfono y ya está migrada.
  // Volver a correrla duplicaría bloques.
  legacyModesMigratedV2: 'conservar',
  legacyModesUiKilled: 'conservar',
  // Descartes de «Revisar datos»: se invalidan solos cuando el dato cambia.
  reviewDismissedV1: 'conservar',
});

// Marcas en localStorage. Las de `repetir` se borran tras CUALQUIER restauración que termine bien: no viajan en el respaldo, así que
// sin esto lo restaurado de un respaldo antiguo quedaba sin migrar. Las dos solo completan lo que falta.
export const LOCAL_MARKS = Object.freeze({
  MIGRATED_TO_DEXIE_V1: 'conservar',       // importa el almacenamiento antiguo del teléfono: repetirla lo traería encima
  MIGRATED_ROUTINE_IDS_V2: 'repetir',
  ironcmdr_mainlift_tags_v1: 'repetir',
});

const toRepeat = (marks) => Object.freeze(Object.keys(marks).filter((k) => marks[k] === 'repetir'));
export const MARKS_TO_REPEAT = toRepeat(SETTINGS_MARKS);
export const LOCAL_MARKS_TO_REPEAT = toRepeat(LOCAL_MARKS);
