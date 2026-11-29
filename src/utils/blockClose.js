// Qué plantillas se archivan cuando se CIERRA un bloque (completeBlock; lo usan el cierre manual y el import con
// `cierra:`). Pura: no lee la base ni escribe. La confirmación (lista de nombres) y el archivado usan esta misma
// función, así lo que ves es lo que se archiva.
//
// Entran, solo entre las plantillas ACTIVAS (no archivadas):
//   1) las que llevan `blockId === block.id`;
//   2) las importadas SIN blockId (anteriores a que las plantillas guardaran su bloque) con
//      importedAt >= block.startedAt — y solo si el bloque que se cierra es el ÚNICO bloque activo, porque con dos
//      activos no hay forma de saber de cuál es cada plantilla.
// `ignoreBlockIds`: bloques que no cuentan como "activos" para esa condición. El import con `cierra:` crea/actualiza
// el bloque nuevo ANTES de cerrar el viejo; sin ignorarlo siempre habría dos activos y la regla 2 nunca valdría.
const ts = (v) => {
  const t = Date.parse(v ?? '');
  return Number.isFinite(t) ? t : null;
};

export const templatesToArchiveOnClose = (block, routines, blocks, { ignoreBlockIds = [] } = {}) => {
  if (!block) return [];
  const rows = (Array.isArray(routines) ? routines : []).filter((r) => r && !r.archived);
  const ignore = new Set(ignoreBlockIds);
  const active = (Array.isArray(blocks) ? blocks : []).filter((b) => b && b.status === 'active' && !ignore.has(b.id));
  const onlyActive = active.length === 1 && active[0].id === block.id;
  const start = ts(block.startedAt);

  return rows.filter((r) => {
    if (r.blockId != null) return r.blockId === block.id;
    if (!onlyActive || start == null || !r.isImported) return false;
    const imported = ts(r.importedAt);
    return imported != null && imported >= start;
  });
};
