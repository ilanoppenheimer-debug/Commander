// Detectores sobre la tabla `history` (sesiones). Puros y de solo lectura: reciben la foto y devuelven hallazgos.
import { sameExercise } from '../exerciseName';
import { getFamilyEntry } from '../../constants/exerciseFamilies';
import { EQUIPMENT_LABEL_ES } from '../exerciseVariant';
import {
  THRESHOLDS, arr, num, ms, norm, finding, sessionHasData, dataSetCount, isTimeExercise, isBodyweightLike,
  dayOf, whenLabel, sessionLabel, sessionRef, sessionId, minutesText,
} from './shared';

const clock = (iso) => { const t = ms(iso); if (t == null) return '—'; const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const refAt = (s) => ({ ...sessionRef(s), label: `${sessionRef(s).label} · ${clock(s.completedAt)}` });
const sessionWhere = (sessions, label) => ({ kind: 'session', label, refs: sessions.map(refAt) });

// ── 1. Sesiones posiblemente duplicadas ─────────────────────────────────────────────────────────────────
// Misma fecha local y mismo contenido (ejercicio, implemento y cada serie: tipo, peso, reps y segundos; sin ids ni RPE).
// Fuerte ("Revisar"): copias con menos de 30 min entre sí o con el mismo startTime (dobles toques y reintentos al cerrar).
// Débil ("Aviso"): el mismo contenido el mismo día pero en horarios separados.
const signature = (s) => arr(s.exercises).map((ex) => `${norm(ex?.name)}|${ex?.equipment ?? ''}|${arr(ex?.sets).map((st) => `${st?.type || 'normal'}:${num(st?.weight)}x${num(st?.reps)}x${num(st?.seconds)}`).join(',')}`).join(';');

export const duplicateSessions = {
  id: 'duplicate-sessions',
  title: 'Sesiones posiblemente duplicadas',
  hint: 'Mismo día y mismas series. Con minutos de diferencia suele ser un doble toque.',
  run({ history }) {
    const groups = new Map();
    for (const s of arr(history)) {
      const day = dayOf(s);
      if (!s || !day || !sessionHasData(s)) continue;
      const key = `${day}#${signature(s)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(s);
    }
    const out = [];
    for (const [, list] of groups) {
      if (list.length < 2) continue;
      list.sort((a, b) => ms(a.completedAt) - ms(b.completedAt));
      const clusters = [];
      for (const s of list) {
        const cur = clusters[clusters.length - 1];
        const gap = cur ? ms(s.completedAt) - ms(cur[cur.length - 1].completedAt) : Infinity;
        const sameStart = cur && s.startTime && cur.some((o) => o.startTime && o.startTime === s.startTime);
        if (cur && (gap < THRESHOLDS.duplicateGapMs || sameStart)) cur.push(s); else clusters.push([s]);
      }
      const first = list[0];
      for (const c of clusters) {
        if (c.length < 2) continue;
        const spread = ms(c[c.length - 1].completedAt) - ms(c[0].completedAt);
        const gapText = spread < 60000 ? 'con segundos de diferencia' : `con ${minutesText(spread / 1000)} de diferencia`;
        out.push(finding('duplicate-sessions', {
          severity: 'revisar',
          what: `${sessionLabel(first)}: ${c.length} copias idénticas ${gapText}`,
          where: sessionWhere(c, `Historial · ${sessionLabel(first)}`),
          evidence: { copias: c.length, diferenciaSeg: Math.round(spread / 1000) },
        }));
      }
      if (clusters.length >= 2) {
        const reps = clusters.map((c) => c[0]);
        out.push(finding('duplicate-sessions', {
          severity: 'aviso',
          what: `${sessionLabel(first)}: igual en ${clusters.length} horarios distintos`,
          why: 'Mismo contenido el mismo día, con horas de diferencia.',
          where: sessionWhere(reps, `Historial · ${sessionLabel(first)}`),
          evidence: { horarios: clusters.length },
          key: ['debil', ...reps.map(sessionId)],
        }));
      }
    }
    return out;
  },
};

// ── 3. Sesiones vacías ─────────────────────────────────────────────────────────────────────────────────
// Ninguna serie con peso, reps o segundos. (Las series sin marcar con datos de sesiones viejas SÍ cuentan como datos.)
export const emptySessions = {
  id: 'empty-sessions',
  title: 'Sesiones vacías',
  hint: null,
  run({ history }) {
    return arr(history).filter((s) => s && !sessionHasData(s)).map((s) => finding('empty-sessions', {
      what: `${sessionLabel(s)}: ${arr(s.exercises).length === 0 ? 'sin ejercicios' : 'sin series con datos'}`,
      where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [sessionRef(s)] },
    }));
  },
};

// ── 8. Valores fuera de rango ──────────────────────────────────────────────────────────────────────────
// Siempre "Revisar", nunca error. Reps > 50 (no de tiempo), RPE fuera de 0–10, más de 1 h en una serie, y peso 0 o menor en una serie
// hecha, EXCEPTO en ejercicios de tiempo y de peso corporal o banda (ahí el peso 0 es normal: dominadas, planchas).
const MAX_NAMED = 4; // ejercicios nombrados en la línea de un hallazgo
export const implausibleValues = {
  id: 'implausible-values',
  title: 'Valores fuera de rango',
  hint: 'Revisa si son errores de tipeo.',
  run({ history, metadata }) {
    const out = [];
    for (const s of arr(history)) {
      if (!s) continue;
      const issues = [];                 // todas las rarezas, una por serie (va en `evidence`)
      const items = new Map();           // una por (tipo, ejercicio): es lo que se nombra en la línea
      const add = (kind, name, detail) => {
        issues.push(`${detail} en ${name}`);
        const key = `${kind}|${norm(name)}`;
        const e = items.get(key);
        if (e) e.n += 1; else items.set(key, { kind, name, detail, n: 1 });
      };
      for (const ex of arr(s.exercises)) {
        const time = isTimeExercise(ex, metadata);
        const light = isBodyweightLike(ex, metadata);
        for (const st of arr(ex?.sets)) {
          if (!st) continue;
          if (!time && num(st.reps) > THRESHOLDS.maxReps) add('reps', ex.name, `${num(st.reps)} reps`);
          const rpe = parseFloat(st.rpe); // vacío o ausente da NaN: no cuenta
          if (Number.isFinite(rpe) && (rpe > THRESHOLDS.maxRpe || rpe < THRESHOLDS.minRpe)) add('rpe', ex.name, `RPE ${st.rpe}`);
          if (num(st.seconds) > THRESHOLDS.maxSeconds) add('seg', ex.name, `${num(st.seconds)} s`);
          if (!time && !light && st.completed !== false && num(st.reps) > 0 && num(st.weight) <= 0) add('peso', ex.name, `peso ${num(st.weight)}`);
        }
      }
      if (!items.size) continue;
      // Se nombran los ejercicios (hasta 4; si son más, "y N más"). Varias series del mismo tipo y ejercicio se juntan.
      const MANY = { reps: 'reps altas', rpe: 'RPE fuera de rango', seg: 'más de 1 h', peso: 'peso 0 o menor' };
      const lines = [...items.values()].map((e) => (e.n === 1 ? `${e.detail} en ${e.name}` : `${MANY[e.kind]} en ${e.name} (${e.n} series)`));
      const shown = lines.slice(0, MAX_NAMED);
      out.push(finding('implausible-values', {
        what: `${sessionLabel(s)}: ${shown.join('; ')}${lines.length > MAX_NAMED ? ` y ${lines.length - MAX_NAMED} más` : ''}`,
        where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [sessionRef(s)] },
        evidence: { valores: issues, ejercicios: [...new Set([...items.values()].map((e) => e.name))] },
      }));
    }
    return out;
  },
};

// ── 9. Sesiones con id repetido o sin id ───────────────────────────────────────────────────────────────
// `historyId` tiene un índice NO único: dos filas pueden compartirlo, y sin id no hay forma de reemplazar la fila al reintentar.
export const historyIdProblems = {
  id: 'history-id-problems',
  title: 'Sesiones con id repetido o sin id',
  hint: null,
  run({ history }) {
    const rows = arr(history).filter(Boolean);
    const byId = new Map();
    const out = [];
    for (const s of rows) {
      if (!s.historyId) {
        out.push(finding('history-id-problems', {
          what: `${sessionLabel(s)}: sin id de sesión`,
          where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [{ id: `_id:${s._id}`, label: sessionLabel(s) }] },
          evidence: { tipo: 'sin-id' },
          key: ['sin-id', `_id:${s._id}`],
        }));
        continue;
      }
      if (!byId.has(s.historyId)) byId.set(s.historyId, []);
      byId.get(s.historyId).push(s);
    }
    for (const [id, list] of byId) {
      if (list.length < 2) continue;
      out.push(finding('history-id-problems', {
        what: `«${id}» está en ${list.length} sesiones`,
        where: { kind: 'session', label: `Historial · ${sessionLabel(list[0])}`, refs: list.map((s) => ({ id: `_id:${s._id}`, label: sessionLabel(s) })) },
        evidence: { tipo: 'repetido' },
        key: ['repetido', id, ...list.map((s) => `_id:${s._id}`)],
      }));
    }
    return out;
  },
};

// ── 10. Fechas imposibles ──────────────────────────────────────────────────────────────────────────────
export const impossibleDates = {
  id: 'impossible-dates',
  title: 'Fechas imposibles',
  hint: null,
  run({ history, now = Date.now() }) {
    const out = [];
    for (const s of arr(history)) {
      if (!s) continue;
      const t = ms(s.completedAt);
      let problem = null;
      if (t == null) problem = 'sin fecha de cierre válida';
      else if (t > now + THRESHOLDS.futureToleranceMs) problem = `cerrada en el futuro (${whenLabel(s.completedAt)})`;
      else if (new Date(t).getFullYear() < THRESHOLDS.earliestYear) problem = `fecha anterior a ${THRESHOLDS.earliestYear}`;
      else if (ms(s.startTime) != null && ms(s.startTime) > t) problem = 'empezó después de terminar';
      if (!problem) continue;
      out.push(finding('impossible-dates', {
        what: `${s?.name || 'Sin nombre'}: ${problem}`,
        where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [{ id: sessionId(s), label: sessionLabel(s) }] },
      }));
    }
    return out;
  },
};

// ── 11. Duración sospechosa ────────────────────────────────────────────────────────────────────────────
// durationSec = cierre − inicio de la sesión: menos de 5 min con 3 o más series (se inició tarde o se reinició) o más de 4 h.
export const suspiciousDuration = {
  id: 'suspicious-duration',
  title: 'Duración sospechosa',
  hint: 'Sale de la hora de inicio y la de cierre de la sesión.',
  run({ history }) {
    const out = [];
    for (const s of arr(history)) {
      const d = num(s?.durationSec);
      if (!s || d <= 0) continue;
      const sets = dataSetCount(s);
      let what = null;
      if (d < THRESHOLDS.shortSessionSec && sets >= THRESHOLDS.shortSessionMinSets) what = `${minutesText(d)} con ${sets} series`;
      else if (d > THRESHOLDS.longSessionSec) what = minutesText(d);
      if (!what) continue;
      out.push(finding('suspicious-duration', {
        what: `${sessionLabel(s)}: ${what}`,
        where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [sessionRef(s)] },
        evidence: { durationSec: d, series: sets },
      }));
    }
    return out;
  },
};

// ── 16. Ejercicio con el plan de otro ejercicio ─────────────────────────────────────────────────────
// Antes de que "Cambiar ejercicio" descartara el plan del original, un ejercicio reemplazado en la sesión quedaba con el plan del
// Coach del ejercicio anterior. Se detecta comparando con la plantilla de la sesión: el mismo id de ejercicio con otro nombre y series
// con plan. Solo aviso: si la plantilla se editó después, no se ve; los reportes ya enviados no se tocan.
export const planFromOtherExercise = {
  id: 'plan-other-exercise',
  title: 'Plan de otro ejercicio',
  hint: 'Cambiaste un ejercicio y quedó el plan del original.',
  run({ history, routines }) {
    const byRoutine = new Map();
    for (const r of arr(routines)) {
      if (!r) continue;
      const key = r.routineId ?? r.id;
      if (key == null) continue;
      if (!byRoutine.has(key)) byRoutine.set(key, []);
      byRoutine.get(key).push(r);
    }
    const out = [];
    for (const s of arr(history)) {
      if (!s || s.routineId == null) continue;
      const rows = byRoutine.get(s.routineId);
      if (!rows) continue;
      const tplExs = rows.flatMap((r) => arr(r.exercises)).filter((e) => e && e.id != null);
      for (const ex of arr(s.exercises)) {
        if (!ex || ex.id == null || ex.replacedFrom || !(arr(ex.sets).some((st) => st?.planned) || arr(ex.coachPlan).length)) continue;
        const same = tplExs.filter((e) => e.id === ex.id);
        if (!same.length || same.some((e) => sameExercise(e.name, ex.name))) continue;
        out.push(finding('plan-other-exercise', {
          what: `${sessionLabel(s)}: «${ex.name}» trae el plan de «${same[0].name}»`,
          where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [sessionRef(s)] },
          evidence: { ejercicio: ex.name, original: same[0].name },
          key: [sessionId(s), String(ex.id)],
        }));
      }
    }
    return out;
  },
};

// ── 17. Implemento que la variante no ofrece ───────────────────────────────────────────────────────────
// Una variante que ofrece UN solo implemento lo lleva en el nombre (Remo Mancuerna → mancuerna, Sentadilla Hack → máquina): guardada con otro
// (p. ej. Remo Mancuerna como peso corporal tras el cambio de ejercicio de antes del arreglo) queda como otra variante y no se ve en su
// historial. Las variantes con varios implementos no se miran: ahí otro implemento puede ser legítimo. Un hallazgo por sesión.
const eqName = (e) => EQUIPMENT_LABEL_ES[e] || e;
export const implementNotOffered = {
  id: 'implement-not-offered',
  title: 'Implemento que la variante no ofrece',
  hint: 'Se corrige al de la ficha.',
  run({ history }) {
    const out = [];
    for (const s of arr(history)) {
      if (!s) continue;
      const bad = arr(s.exercises).filter((ex) => {
        const offered = ex?.equipment ? getFamilyEntry(ex.name)?.equipment : null;
        return Array.isArray(offered) && offered.length === 1 && offered[0] !== ex.equipment;
      });
      if (!bad.length) continue;
      const lines = bad.map((ex) => `«${ex.name}»: ${eqName(ex.equipment)} → ${eqName(getFamilyEntry(ex.name).equipment[0])}`);
      out.push(finding('implement-not-offered', {
        what: `${sessionLabel(s)}: ${lines.length === 1 ? lines[0] : `${lines.length} ejercicios con otro implemento`}`,
        where: { kind: 'session', label: `Historial · ${sessionLabel(s)}`, refs: [sessionRef(s)] },
        evidence: { ejercicios: bad.map((ex) => ({ nombre: ex.name, guardado: ex.equipment, ficha: getFamilyEntry(ex.name).equipment[0] })) },
        lines: lines.length > 1 ? lines : null,
        key: [sessionId(s), 'implemento'],
      }));
    }
    return out;
  },
};
