// Identidad de un nombre de plantilla: sin mayúsculas, tildes ni espacios repetidos. ÚNICA fuente para la regla
// "no hay dos plantillas ACTIVAS con el mismo nombre" (crear, renombrar, guardar como plantilla, desarchivar,
// clonar, import) y para la deduplicación (utils/routineDedupe.js). Las archivadas pueden repetir nombre.
export const normalizeRoutineName = (name) =>
  (name || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

// La plantilla ACTIVA que ya usa ese nombre (normalizado), o null. `exclude` es la propia plantilla (para que renombrarla
// a su mismo nombre, o con otras mayúsculas, no choque consigo misma): una FILA (se compara por _id, así una fila gemela
// con el mismo routineId sigue contando como "otra") o un id (string).
export const findActiveByName = (name, routines, exclude = null) => {
  const key = normalizeRoutineName(name);
  if (!key) return null;
  const isSelf = (r) => {
    if (exclude == null) return false;
    if (typeof exclude === 'object') return exclude._id != null && r._id != null ? r._id === exclude._id : (r.id ?? r.routineId) === (exclude.id ?? exclude.routineId);
    return (r.id ?? r.routineId) === exclude;
  };
  return (Array.isArray(routines) ? routines : []).find((r) => r && !r.archived && !isSelf(r) && normalizeRoutineName(r.name) === key) || null;
};

// "Base", y si ya existe: "Base 2", "Base 3"… (para plantillas creadas sin nombre elegido por el usuario).
export const uniqueRoutineName = (base, routines) => {
  let name = base, n = 1;
  while (findActiveByName(name, routines)) name = `${base} ${++n}`;
  return name;
};

// Name for a cloned routine: "X (copia)", then "X (copia 2)", "X (copia 3)"…
// Cloning a copy strips its suffix first, so copies never nest. Compara por nombre normalizado (como la regla de
// nombres únicos): "Café" y "cafe (COPIA)" cuentan como la misma familia.
export const nextCopyName = (routineName, routines) => {
  const baseName = (routineName || 'Rutina').replace(/\s*\(copia(\s*\d+)?\)\s*$/i, '');
  const nBase = normalizeRoutineName(baseName);
  const esc = nBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${esc}\\s*\\(copia(?:\\s*(\\d+))?\\)$`);
  let maxNum = 0;
  for (const r of routines) {
    const m = normalizeRoutineName(r.name).match(regex);
    if (m) maxNum = Math.max(maxNum, m[1] ? parseInt(m[1], 10) : 1);
  }
  return maxNum === 0 ? `${baseName} (copia)` : `${baseName} (copia ${maxNum + 1})`;
};

// Nombre de la plantilla creada con "Guardar como rutina" desde una sesión: "X (Plantilla)", luego "X (Plantilla 2)",
// "X (Plantilla 3)"… Misma regla que nextCopyName (compara por nombre normalizado, no anida el sufijo), con otro sufijo.
export const nextTemplateName = (sessionName, routines) => {
  const baseName = (sessionName || 'Sesión').replace(/\s*\(plantilla(\s*\d+)?\)\s*$/i, '');
  const esc = normalizeRoutineName(baseName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${esc}\\s*\\(plantilla(?:\\s*(\\d+))?\\)$`);
  let maxNum = 0;
  for (const r of Array.isArray(routines) ? routines : []) {
    const m = normalizeRoutineName(r?.name).match(regex);
    if (m) maxNum = Math.max(maxNum, m[1] ? parseInt(m[1], 10) : 1);
  }
  return maxNum === 0 ? `${baseName} (Plantilla)` : `${baseName} (Plantilla ${maxNum + 1})`;
};

// Fila nueva para "Clonar plantilla". Las filas de la lista traen _id (clave de Dexie): si viajara en la copia,
// el guardado sobrescribiría la original en vez de crear otra. Tampoco se heredan routineId / updatedAt ni el rastro de
// archivado por cierre de bloque. El blockId SÍ se hereda: el clon es una variante de la misma plantilla, del mismo bloque.
export const buildRoutineClone = (routine, routines, { id, now }) => {
  // eslint-disable-next-line no-unused-vars
  const { _id, routineId, updatedAt, archivedByBlockId, archivedAt, ...rest } = routine;
  return {
    ...rest,
    id,
    name: nextCopyName(routine.name, routines),
    lastPerformed: null,
    createdAt: now,
  };
};
