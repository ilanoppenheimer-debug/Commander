// Nombre en español de cada respaldo automático (el `trigger` interno no se muestra tal cual).
const EXACT = {
  'session-completed': 'Al terminar una sesión',
  'pre-restore': 'Antes de restaurar',
  'pre-reset': 'Antes de borrar todo',
  'pre-routine-dedupe': 'Antes de ordenar plantillas',
  'pre-taxonomia-v1': 'Antes de limpiar nombres',
  'pre-trash-purge': 'Antes de vaciar la Papelera',
  'pre-block-close': 'Antes de cerrar un bloque',
  'pre-block-import': 'Antes de importar un bloque',
  'pre-rename-exercise': 'Antes de renombrar un ejercicio',
  'pre-session-edit': 'Antes de editar una sesión',
  'pre-routine-update-from-session': 'Antes de actualizar una plantilla',
  manual: 'Manual',
};
// Acciones de "Revisar datos": pre-review-<tipo>
const REVIEW = {
  'trash-block': 'Antes de borrar un bloque',
  'trim-name': 'Antes de recortar un nombre',
  'strip-runtime': 'Antes de limpiar una plantilla',
  'dedupe-rows': 'Antes de ordenar plantillas',
  'trash-sessions': 'Antes de mover sesiones a la Papelera',
  'assign-id': 'Antes de asignar un id',
  'fix-implement': 'Antes de corregir un implemento',
};
const MIGRATION = new Set(['pre-backfill-block2a', 'pre-blocks-migration-v2', 'pre-data-sprint', 'pre-limpieza-bloques', 'pre-muscle-groups-migration', 'pre-notes-fields-migration']);

export const autoBackupLabel = (trigger) => {
  const t = String(trigger ?? '');
  if (EXACT[t]) return EXACT[t];
  if (t.startsWith('pre-review-')) return REVIEW[t.slice('pre-review-'.length)] || 'Antes de un cambio';
  if (MIGRATION.has(t)) return 'Antes de una migración';
  return t.startsWith('pre-') ? 'Antes de un cambio' : 'Respaldo';
};
