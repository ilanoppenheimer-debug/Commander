// Unidades de la sesión (solo «Diseño nuevo»): PURO, sin React ni store. Unidad = un ejercicio suelto, o TODOS los miembros de un `supersetId`
// (con 2 o más; un id que quedó solo cuenta como suelto y no se toca). La unidad va en el lugar de su primer miembro, aunque los demás estén lejos.
// Mover solo cambia el orden. Cualquier movimiento deja juntos a los miembros que venían separados.

export const unitsOf = (exercises) => {
  const list = (Array.isArray(exercises) ? exercises : []).filter(Boolean);
  const size = new Map();
  for (const e of list) if (e.supersetId) size.set(e.supersetId, (size.get(e.supersetId) || 0) + 1);
  const seen = new Set();
  const units = [];
  for (const e of list) {
    if (e.supersetId && size.get(e.supersetId) >= 2) {
      if (seen.has(e.supersetId)) continue;
      seen.add(e.supersetId);
      units.push({ key: `g-${e.supersetId}`, supersetId: e.supersetId, members: list.filter((m) => m.supersetId === e.supersetId) });
    } else units.push({ key: `e-${e.id}`, supersetId: null, members: [e] });
  }
  return units;
};

const flatten = (units) => units.flatMap((u) => u.members);
export const unitIndexOf = (units, exId) => units.findIndex((u) => u.members.some((m) => m.id === exId));
export const hasUnitBelow = (exercises, exId) => {
  const units = unitsOf(exercises);
  const i = unitIndexOf(units, exId);
  return i >= 0 && i < units.length - 1;
};

// La unidad de `exId` pasa a la posición `to` (contada en unidades). Sin cambio → la misma lista.
export const moveUnit = (exercises, exId, to) => {
  const units = unitsOf(exercises);
  const from = unitIndexOf(units, exId);
  const target = Math.max(0, Math.min(units.length - 1, to));
  if (from < 0 || target === from) return exercises;
  const [unit] = units.splice(from, 1);
  units.splice(target, 0, unit);
  return flatten(units);
};

// Un miembro sube o baja DENTRO de su grupo.
export const moveInGroup = (exercises, exId, direction) => {
  const units = unitsOf(exercises);
  const unit = units[unitIndexOf(units, exId)];
  if (!unit?.supersetId) return exercises;
  const i = unit.members.findIndex((m) => m.id === exId);
  const j = i + direction;
  if (j < 0 || j >= unit.members.length) return exercises;
  const members = [...unit.members];
  [members[i], members[j]] = [members[j], members[i]];
  return flatten(units.map((u) => (u === unit ? { ...u, members } : u)));
};

// La unidad de `exId` se une entera con la de abajo. Queda el id del grupo de arriba; si el de arriba es suelto, el del de abajo; si no, `newId`.
export const joinBelow = (exercises, exId, newId) => {
  const units = unitsOf(exercises);
  const i = unitIndexOf(units, exId);
  if (i < 0 || i >= units.length - 1) return exercises;
  const [a, b] = [units[i], units[i + 1]];
  const supersetId = a.supersetId || b.supersetId || newId;
  const joined = { supersetId, members: [...a.members, ...b.members].map((m) => (m.supersetId === supersetId ? m : { ...m, supersetId })) };
  units.splice(i, 2, joined);
  return flatten(units);
};

// «Separar»: suelta el grupo entero, que queda donde se veía.
export const splitGroup = (exercises, exId) => {
  const units = unitsOf(exercises);
  const unit = units[unitIndexOf(units, exId)];
  if (!unit?.supersetId) return exercises;
  return flatten(units.map((u) => (u === unit ? { ...u, members: u.members.map((m) => ({ ...m, supersetId: null })) } : u)));
};

// Dónde vuelve un ejercicio borrado (`removed`, que estaba en `index`; `mates` = ids de su grupo en ese momento, en orden; `before` = cuántos iban antes que él).
// Miembro: vuelve con su grupo, aunque el grupo se haya movido o unido a otro; si el atleta lo separó, vuelve suelto. Suelto: nunca cae dentro de un grupo.
export const restoreRemoved = (exercises, removed, { index, mates = [], before = 0 }) => {
  const list = [...exercises];
  const present = mates.map((id) => list.find((e) => e.id === id)).filter(Boolean);
  if (present.length) {
    const supersetId = present.find((e) => e.supersetId)?.supersetId ?? null;
    if (supersetId) {
      // Antes del compañero que iba después de él; si no, detrás del que iba antes; si no, al final del grupo.
      const inGroup = (id) => list.find((e) => e.id === id && e.supersetId === supersetId);
      const next = mates.slice(before).map(inGroup).find(Boolean);
      const prev = mates.slice(0, before).reverse().map(inGroup).find(Boolean);
      const group = list.filter((e) => e.supersetId === supersetId);
      const at = next ? list.indexOf(next) : list.indexOf(prev ?? group[group.length - 1]) + 1;
      list.splice(at, 0, removed.supersetId === supersetId ? removed : { ...removed, supersetId });
      return list;
    }
    removed = removed.supersetId ? { ...removed, supersetId: null } : removed; // sus compañeros ya no forman grupo: los separó el atleta
  }
  let at = Math.min(index, list.length);
  for (const u of unitsOf(list)) {
    if (!u.supersetId) continue;
    const positions = u.members.map((m) => list.indexOf(m));
    if (at > Math.min(...positions) && at <= Math.max(...positions)) at = Math.max(...positions) + 1;
  }
  list.splice(at, 0, removed);
  return list;
};

// Inserta `added` (suelto) justo después de la unidad de `afterId`: debajo de un superset queda después del grupo. Sin `afterId`, al final.
export const insertAfterUnit = (exercises, afterId, added) => {
  const units = unitsOf(exercises);
  const i = afterId == null ? -1 : unitIndexOf(units, afterId);
  if (i < 0) return [...exercises, added];
  units.splice(i + 1, 0, { supersetId: null, members: [added] });
  return flatten(units);
};
