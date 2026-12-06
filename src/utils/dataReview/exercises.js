// Detectores sobre los NOMBRES de ejercicio (historial y plantillas) y los ejercicios propios. Puros y de solo lectura.
import { arr, norm, finding, similarity, dayOf, whenLabel } from './shared';
import { FAMILY_TABLE, getFamilyEntry } from '../../constants/exerciseFamilies';
import { TAXONOMY_RULES } from '../taxonomyMapping';
import { planTaxonomyMigration } from '../taxonomyMigration';

// Nombres antiguos que la migración de taxonomía (fase 2) va a renombrar: no son "desconocidos", están pendientes.
const LEGACY = new Set(TAXONOMY_RULES.flatMap((r) => r.from.filter((f) => norm(f) !== norm(r.to)).map(norm)));
const SUGGEST_FROM = 0.75;

const collectNames = (history, routines) => {
  const names = new Map(); // nombre normalizado → { spellings, sesiones, plantillas, first, last }
  const touch = (name, kind, day) => {
    const key = norm(name);
    if (!key) return;
    if (!names.has(key)) names.set(key, { spellings: new Set(), sesiones: 0, plantillas: 0, first: null, last: null });
    const e = names.get(key);
    e.spellings.add(String(name).trim());
    e[kind] += 1;
    if (day) { if (!e.first || day < e.first) e.first = day; if (!e.last || day > e.last) e.last = day; }
  };
  for (const s of arr(history)) for (const ex of arr(s?.exercises)) touch(ex?.name, 'sesiones', dayOf(s));
  for (const r of arr(routines)) for (const ex of arr(r?.exercises)) touch(ex?.name, 'plantillas', null);
  return names;
};

// ── 5. Ejercicios con nombre fuera del catálogo ───────────────────────────────────────────────────────
// "Catálogo" = la tabla de familias + tus ejercicios propios (customExercises) + los que tienen ficha propia (metadata). Un nombre
// que no está en ninguno es un ejercicio tuyo sin ficha o un nombre mal escrito. Los que la migración de taxonomía fase 2 ya sabe
// renombrar salen como "Aviso" (pendientes), el resto como "Revisar" con el nombre más parecido si hay uno.
export const unknownExercises = {
  id: 'unknown-exercises',
  title: 'Ejercicios fuera del catálogo',
  hint: 'Puede ser un ejercicio tuyo sin ficha o un nombre mal escrito.',
  run({ history, routines, customNames, metadata }) {
    const own = new Set([...arr(customNames).map(norm), ...Object.keys(metadata && typeof metadata === 'object' ? metadata : {}).map(norm)]);
    const candidates = [...new Set([...FAMILY_TABLE.map((r) => r.name), ...arr(customNames), ...Object.keys(metadata && typeof metadata === 'object' ? metadata : {})])];
    const out = [];
    for (const [key, e] of collectNames(history, routines)) {
      if (getFamilyEntry(key) || own.has(key)) continue;
      const name = [...e.spellings][0];
      const uses = [e.sesiones ? `${e.sesiones} ${e.sesiones === 1 ? 'sesión' : 'sesiones'}` : null, e.plantillas ? `${e.plantillas} ${e.plantillas === 1 ? 'plantilla' : 'plantillas'}` : null].filter(Boolean).join(' y ');
      const pending = LEGACY.has(key);
      let best = null;
      if (!pending) {
        for (const c of candidates) { const sc = similarity(name, c); if (sc >= SUGGEST_FROM && sc < 1 && (!best || sc > best.sc)) best = { c, sc }; }
      }
      out.push(finding('unknown-exercises', {
        severity: pending ? 'aviso' : 'revisar',
        what: `«${name}»: ${uses}${pending ? ', pendiente de la migración de taxonomía' : best ? `. ¿Será «${best.c}»?` : ''}`,
        where: { kind: 'exercise', label: `Historial · ${name}${e.last ? ` · última vez ${whenLabel(e.last)}` : ''}`, refs: [{ id: key, label: name }] },
        evidence: { sesiones: e.sesiones, plantillas: e.plantillas, primera: e.first, ultima: e.last, sugerencia: best?.c ?? null, pendiente: pending },
        key: [key],
      }));
    }
    return out;
  },
};

// ── 14. Ejercicios propios que nadie usa ──────────────────────────────────────────────────────────────
export const unusedCustomExercises = {
  id: 'unused-custom-exercises',
  title: 'Ejercicios propios sin uso',
  hint: null,
  run({ history, routines, customNames }) {
    const used = collectNames(history, routines);
    return arr(customNames).filter((n) => norm(n) && !used.has(norm(n))).map((n) => finding('unused-custom-exercises', {
      severity: 'aviso',
      what: `«${n}» no aparece en tus sesiones ni plantillas`,
      where: { kind: 'exercise', label: `Ejercicios propios · ${n}`, refs: [{ id: norm(n), label: n }] },
      key: [norm(n)],
    }));
  },
};

// ── 15. Limpieza de taxonomía (fase 2) pendiente ─────────────────────────────────────────────────────
// Lo que antes mostraba el panel "Limpieza de taxonomía": nombres por unificar, implementos y sesiones duplicadas verificadas.
// Es la misma función pura de la migración; si no hay nada para hacer, no hay hallazgo.
export const taxonomyPending = {
  id: 'taxonomy-pending',
  title: 'Limpieza de nombres de ejercicios',
  hint: null,
  run({ history, routines, customNames, metadata }) {
    let plan;
    try { plan = planTaxonomyMigration({ history: arr(history).filter(Boolean), routines: arr(routines).filter(Boolean), customExercises: arr(customNames).filter(Boolean), metadata: metadata || {} }); } catch { return []; } // datos que el plan no entiende: nada que ofrecer
    if (plan.noop) return [];
    const renamed = plan.history.changes.filter((c) => c.renamed).length;
    const eq = plan.history.changes.filter((c) => c.eqChanged).length;
    const dup = plan.history.removed.length;
    const parts = [`${renamed} nombres`, `${eq} implementos`, ...(dup ? [`${dup} sesiones duplicadas`] : [])];
    return [finding('taxonomy-pending', {
      what: `Por unificar: ${parts.join(', ')}`,
      where: { kind: 'exercise', label: 'Ejercicios · taxonomía', refs: [{ id: 'taxonomy', label: 'Taxonomía fase 2' }] },
      evidence: { nombres: renamed, implementos: eq, sesionesDuplicadas: dup },
    })];
  },
};
