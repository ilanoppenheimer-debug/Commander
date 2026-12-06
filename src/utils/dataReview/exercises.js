// Detectores sobre los NOMBRES de ejercicio (historial y plantillas) y los ejercicios propios. Puros y de solo lectura.
import { arr, norm, finding, similarity, dayOf, whenLabel } from './shared';
import { FAMILY_TABLE, getFamilyEntry } from '../../constants/exerciseFamilies';
import { TAXONOMY_RULES } from '../taxonomyMapping';
import { planTaxonomyMigration } from '../taxonomyMigration';
import { EQUIPMENT_LABEL_ES } from '../exerciseVariant';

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
// Es la misma función pura de la migración; si no hay nada para hacer, no hay hallazgo. Como "Aplicar" no se puede deshacer,
// el hallazgo lista CADA cambio («actual» → «nuevo», cuántas veces y la última fecha); hasta 5 y "y N más".
const MAX_LINES = 5;
const dmy = (d) => String(d || '').split('-').reverse().join('-'); // 'YYYY-MM-DD' → 'DD-MM-YYYY' (sin pasar por Date: no se corre por zona horaria)
const times = (n) => `${n} ${n === 1 ? 'aparición' : 'apariciones'}`;
const eqName = (e) => (e ? (EQUIPMENT_LABEL_ES[e] || e) : 'sin definir');

export const taxonomyPending = {
  id: 'taxonomy-pending',
  title: 'Limpieza de nombres de ejercicios',
  hint: null,
  run({ history, routines, customNames, metadata, taxonomyAppliedAt }) {
    let plan;
    try { plan = planTaxonomyMigration({ history: arr(history).filter(Boolean), routines: arr(routines).filter(Boolean), customExercises: arr(customNames).filter(Boolean), metadata: metadata || {} }); } catch { return []; } // datos que el plan no entiende: nada que ofrecer
    if (plan.noop) return [];

    // Cada cambio en sesiones, agrupado por (nombre actual → nuevo) o (nombre, implemento): cuántas veces y la última fecha.
    const groups = new Map();
    for (const c of plan.history.changes) {
      const key = c.renamed ? `n|${c.from}|${c.to}${c.eqChanged ? `|${c.eqFrom}>${c.eqTo}` : ''}` : `e|${c.from}|${c.eqFrom}|${c.eqTo}`;
      const g = groups.get(key) || { renamed: c.renamed, from: c.from, to: c.to, eqFrom: c.eqFrom, eqTo: c.eqTo, eqChanged: c.eqChanged, n: 0, last: c.date };
      g.n += 1; if (c.date > g.last) g.last = c.date;
      groups.set(key, g);
    }
    const items = [...groups.values()].sort((a, b) => Number(b.renamed) - Number(a.renamed) || b.last.localeCompare(a.last)).map((g) => (g.renamed
      ? `«${g.from}» → «${g.to}»${g.eqChanged ? ` · implemento ${eqName(g.eqFrom)} → ${eqName(g.eqTo)}` : ''} (${times(g.n)}, última ${dmy(g.last)})`
      : `«${g.from}»: implemento ${eqName(g.eqFrom)} → ${eqName(g.eqTo)} (${times(g.n)}, última ${dmy(g.last)})`));
    // Plantillas: mismos renombres, por nombre.
    const rr = new Map();
    arr(routines).forEach((r, i) => arr(r?.exercises).forEach((e, j) => {
      const to = plan.routines.next[i]?.exercises?.[j]?.name;
      if (e && to && to !== e.name) { const k = `${e.name}→${to}`; rr.set(k, { from: e.name, to, n: (rr.get(k)?.n || 0) + 1 }); }
    }));
    for (const r of rr.values()) items.push(`«${r.from}» → «${r.to}» en plantillas (${r.n} ${r.n === 1 ? 'vez' : 'veces'})`);
    for (const s of plan.history.removed) items.push(`Se elimina la copia de «${s.name || 'Sin nombre'}» del ${dmy(String(s.completedAt || '').slice(0, 10))}`);
    const extra = plan.customExercises.add.length + plan.customExercises.remove.length + plan.metadata.moves.length + plan.metadata.junk.length;
    if (extra) items.push(`${extra} ${extra === 1 ? 'ajuste' : 'ajustes'} en ejercicios propios y fichas`);

    const renames = new Set([...groups.values()].filter((g) => g.renamed).map((g) => `${g.from}→${g.to}`).concat([...rr.keys()])).size;
    const eqs = new Set([...groups.values()].filter((g) => g.eqChanged).map((g) => `${g.from}|${g.eqFrom}>${g.eqTo}`)).size;
    const dup = plan.history.removed.length;
    const parts = [
      ...(renames ? [`${renames} ${renames === 1 ? 'nombre' : 'nombres'}`] : []),
      ...(eqs ? [`${eqs} ${eqs === 1 ? 'implemento' : 'implementos'}`] : []),
      ...(dup ? [`${dup} ${dup === 1 ? 'sesión duplicada' : 'sesiones duplicadas'}`] : []),
    ];
    const lines = items.length > MAX_LINES ? [...items.slice(0, MAX_LINES), `y ${items.length - MAX_LINES} más`] : items;

    // ¿Por qué aparece si la limpieza ya se aplicó? Si hay algo usado DESPUÉS de esa fecha, es un nombre nuevo; si no, los datos son anteriores.
    let why = null;
    if (taxonomyAppliedAt) {
      const applied = String(taxonomyAppliedAt).slice(0, 10);
      const last = [...groups.values()].reduce((m, g) => (g.last > m ? g.last : m), '');
      why = last && last > applied ? `Hay nombres usados después de la limpieza del ${dmy(applied)}.` : `La limpieza ya se aplicó el ${dmy(applied)}; estos datos parecen anteriores.`;
    }
    return [finding('taxonomy-pending', {
      what: parts.length ? `Por unificar: ${parts.join(', ')}` : 'Hay ajustes por hacer en ejercicios propios y fichas',
      why,
      where: { kind: 'taxonomy', label: 'Ejercicios · nombres', refs: [{ id: 'taxonomy', label: 'Nombres de ejercicios' }] },
      evidence: { nombres: renames, implementos: eqs, sesionesDuplicadas: dup, cambios: items.length, aplicadaEl: taxonomyAppliedAt ? String(taxonomyAppliedAt).slice(0, 10) : null },
      lines,
    })];
  },
};
