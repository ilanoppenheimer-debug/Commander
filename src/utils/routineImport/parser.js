/**
 * Parser de rutinas en formato Iron Commander v4.
 * Sin IA, regex/heurística pura.
 *
 * Formato esperado:
 *   ---
 *   nombre: TORSO A
 *   fecha: 2026-05-10
 *   foco: Single de aproximación en banca
 *   duracion_min: 60
 *   mesociclo: Peaking
 *   sesion_num: 4
 *   sesion_total: 12
 *   contexto: |
 *     S4. Última: 112×2@RPE10.
 *   ---
 *
 *   # CALENTAMIENTO
 *   - Rotación de hombro × 15
 *
 *   # EJERCICIO: Banca Plana
 *   - equipo: barbell
 *   - familia: Sentadilla        (opcional; solo para ejercicios nuevos fuera de la tabla de familias)
 *   - tag: main_lift
 *   - descanso: 180s
 *   - nota_ejercicio: Foco en velocidad.
 *
 *   | Set | Tipo | Peso | Reps | RPE | Descanso |
 *   |-----|------|------|------|-----|----------|
 *   | 1 | warmup | 60 | 5 | - | 90s |
 *   | 6 | top | 110-113 | 1 | 8.5 | - |
 *
 *   ## Decisión adaptativa
 *   - Si 108 sale limpio: subir a 113
 *
 *   # NOTAS DE CIERRE
 *   Volumen reducido a propósito.
 */

import { splitImplementSuffix, implementText } from '../coachImplement';
import { TAG_OPTIONS } from '../../constants/blockTemplates';
import { getMeasurement, getExerciseMeta, matchFamily } from '../../constants/exerciseMetadata';
import { getFamilyEntry } from '../../constants/exerciseFamilies';
import { normalizeExerciseName } from '../exerciseName';
import { plural } from '../plural';
import { isMaxPlan, isMaxTimePlan } from '../timedPlan';

const VALID_EQUIPMENT = ['barbell', 'smith', 'dumbbell', 'cable', 'machine', 'kettlebell', 'bodyweight', 'landmine', 'band', 'other'];
const VALID_SET_TYPES = ['warmup', 'top', 'back', 'backoff', 'normal', 'drop', 'amrap', 'myo'];

// Session name convention: only the rotation day (PIERNA A, TORSO B, ...) — block,
// phase, tramo and numbering already travel in bloque.id/bloque.fase/sesion_num.
// A separator or one of these words in the name means it's carrying that info a
// second time, which fragments "Sesiones por tipo" grouping in the block report
// (same problem the Catálogo documents for exercise names, applied to session names).
const SESSION_NAME_SEPARATOR_PATTERN = /[—·/.]/;
const SESSION_NAME_RED_FLAG_WORDS = ['bloque', 'fase', 'tramo', 'semana', 'calibracion', 'calibración'];

// Narrow shape guard for the "reps no parseable" branch below — deliberately stricter
// than parseRestSeconds' bare-number fallback (which would wrongly accept a plain
// number here). Only a value with an explicit s/seg/sec/min unit counts as duration-shaped.
// "PC" / "PC+10" / "PC + 10": bodyweight, with optional added load (kg).
const BODYWEIGHT_LOAD_PATTERN = /^PC(?:\s*\+\s*(\d+(?:\.\d+)?))?$/i;

const TIME_SHAPE_PATTERN = /^\d+(?:\s*[-–—]\s*\d+)?\s*(s|seg|sec|min)\b/i;

// ── Block YAML helpers ────────────────────────────────────────────────────────

const parseInlineArray = (str) => {
  const s = str.trim();
  if (!s.startsWith('[') || !s.endsWith(']')) return null;
  const inner = s.slice(1, -1).trim();
  if (!inner) return [];
  return inner.split(',').map(item => {
    const t = item.trim();
    const n = Number(t);
    return isNaN(n) ? t : n;
  });
};

// Joins the lines following a `key: |` YAML block-scalar indicator into one string —
// shared by parseYamlMetadata (frontmatter, e.g. `contexto: |`) and parseExerciseBlock
// (per-exercise `- campo: |` bullets, e.g. `nota_ejercicio: |`), which both let the
// Coach write a field as a multiline block instead of a single-line value. `lines` is
// the full line array, `startIndex` points at the first line after the `key: |` line,
// and `isBlockEnd(line)` decides where the block stops — the two callers have
// different surrounding grammars (YAML `key:` lines vs. markdown bullets/headings/
// tables), so the stop condition is the only thing that varies between them; the
// accumulation/indent-stripping/join/trim logic itself is written once, here.
const parseYamlBlockScalar = (lines, startIndex, isBlockEnd) => {
  const collected = [];
  let i = startIndex;
  while (i < lines.length && !isBlockEnd(lines[i])) {
    collected.push(lines[i].replace(/^  /, ''));
    i++;
  }
  return { value: collected.join('\n').trim(), nextIndex: i };
};

// Parses 2-space-indented subkeys of the `bloque:` block (including the
// 4-space-indented `params:` sub-object). No defaults — absent keys are absent.
const parseBlockYaml = (lines) => {
  const raw = {};
  let i = 0;
  while (i < lines.length) {
    const m = lines[i].match(/^  ([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*(.*)$/);
    if (!m) { i++; continue; }
    const key = m[1];
    const val = m[2].trim();

    if (val === '') {
      // sub-object (e.g. params:) — collect 4-space-indented lines
      const subLines = [];
      i++;
      while (i < lines.length && lines[i].startsWith('    ')) {
        subLines.push(lines[i]);
        i++;
      }
      const sub = {};
      for (const sl of subLines) {
        const sm = sl.match(/^    ([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*(.*)$/);
        if (!sm) continue;
        const arr = parseInlineArray(sm[2].trim());
        if (arr !== null) { sub[sm[1]] = arr; continue; }
        const n = Number(sm[2].trim());
        sub[sm[1]] = isNaN(n) ? sm[2].trim() : n;
      }
      raw[key] = sub;
    } else {
      const arr = parseInlineArray(val);
      if (arr !== null) { raw[key] = arr; i++; continue; }
      const n = Number(val);
      raw[key] = isNaN(n) ? val : n;
      i++;
    }
  }
  return raw;
};

// backoff_pct is a fraction of the top set's weight, valid in (0.5, 1.0] — the same range
// calculateBackoffSuggestion has always enforced (silently falling back to 0.90). Accepts a
// comma decimal. Returns { status: 'absent' | 'ok' | 'bad', value, hint }.
const parseBackoffPct = (raw) => {
  if (raw === undefined || raw === null || String(raw).trim() === '') return { status: 'absent' };
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim().replace(',', '.'));
  if (isFinite(n) && n > 0.5 && n <= 1.0) return { status: 'ok', value: n };
  const hint = isFinite(n) && n > 50 && n <= 100 ? ` (¿querías ${n / 100}?)` : '';
  return { status: 'bad', hint };
};

// Maps raw YAML field names → app block field names.
// Only sets fields that are present in raw — never invents defaults.
const buildBlockMeta = (raw, warnings = []) => {
  if (!raw || raw.id == null) return null;
  const meta = { coachId: String(raw.id) };
  if (raw.nombre    !== undefined) meta.name           = raw.nombre;
  if (raw.cierra    !== undefined) meta.closesCoachId  = String(raw.cierra);
  if (raw.tipo      !== undefined) meta.type           = raw.tipo;
  if (raw.inicio    !== undefined) meta.startedAt      = raw.inicio;
  if (raw.sesiones_objetivo !== undefined) meta.sessionsTarget = raw.sesiones_objetivo;
  if (Array.isArray(raw.aplica_a))  meta.appliesTo    = raw.aplica_a;
  if (raw.fase      !== undefined) meta.fase           = raw.fase;
  if (raw.semana    !== undefined) meta.currentWeek    = raw.semana;

  if (raw.params && typeof raw.params === 'object') {
    const p = {};
    if (Array.isArray(raw.params.reps_rango))       p.repsRange       = raw.params.reps_rango;
    if (Array.isArray(raw.params.rpe_rango))        p.rpeRange        = raw.params.rpe_rango;
    if (raw.params.backoff_pct !== undefined) {
      const bp = parseBackoffPct(raw.params.backoff_pct);
      if (bp.status === 'ok') p.backoffPctOfTop = bp.value;
      else if (bp.status === 'bad') warnings.push(`Bloque: backoff_pct "${raw.params.backoff_pct}" fuera de rango (0.5–1.0)${bp.hint} — se ignora; el bloque conserva su valor guardado o usa 0.90`);
    }
    if (Object.keys(p).length > 0) meta.params = p;
  }

  return meta;
};

// `literalNames`: nombres (normalizados) que el atleta ya tiene; uno de esos no se parte aunque termine en un implemento.
export const parseRoutineMarkdown = (markdown, { literalNames = new Set() } = {}) => {
  const result = { success: false, routine: null, warnings: [], errors: [] };

  if (!markdown || typeof markdown !== 'string') {
    result.errors.push('Input vacío o inválido');
    return result;
  }

  try {
    const yamlMatch = markdown.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
    if (!yamlMatch) {
      result.errors.push('Falta bloque YAML inicial entre --- separadores');
      return result;
    }

    const metadata = parseYamlMetadata(yamlMatch[1], result.warnings);
    if (!metadata.nombre) {
      result.errors.push('Falta campo "nombre" en YAML');
      return result;
    }
    checkSessionNameHygiene(metadata.nombre, result.warnings);

    const body = markdown.slice(yamlMatch[0].length);

    const calentamiento = extractCalentamiento(body);
    const exercises = extractExercises(body, result.warnings, literalNames);
    const notasCierre = extractNotasCierre(body);

    if (exercises.length === 0) {
      result.errors.push('No se encontraron ejercicios');
      return result;
    }

    checkNonConsecutiveSupersets(exercises, result.warnings);

    result.routine = {
      id: `imported-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: metadata.nombre,
      sourceDate: metadata.fecha || null,
      focus: metadata.foco || '',
      duration: metadata.duracion_min || null,
      contextNotes: metadata.contexto || '',
      mesociclo: metadata.mesociclo || null,
      sessionNum: metadata.sesion_num || null,
      sessionTotal: metadata.sesion_total || null,
      blockMeta: buildBlockMeta(metadata._bloque, result.warnings),
      warmup: calentamiento,
      exercises,
      closingNotes: notasCierre,
      importedAt: new Date().toISOString(),
    };

    result.success = true;
  } catch (e) {
    result.errors.push(`Error parseando: ${e.message}`);
  }

  return result;
};

const parseYamlMetadata = (yamlText, warnings) => {
  const metadata = {};
  const lines = yamlText.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) { i++; continue; }

    const match = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*(.*)$/);
    if (!match) { warnings.push(`Línea YAML no reconocida: "${line}"`); i++; continue; }

    const key = match[1];
    let value = match[2].trim();

    if (key === 'bloque' && value === '') {
      const subLines = [];
      i++;
      while (i < lines.length && lines[i].startsWith('  ')) {
        subLines.push(lines[i]);
        i++;
      }
      metadata._bloque = parseBlockYaml(subLines);
      continue;
    }

    if (value === '|') {
      const isYamlBlockEnd = (l) => /^[a-zA-Z_][a-zA-Z0-9_]*\s*:/.test(l) && !l.startsWith(' ');
      const { value: blockValue, nextIndex } = parseYamlBlockScalar(lines, i + 1, isYamlBlockEnd);
      value = blockValue;
      i = nextIndex;
    } else {
      i++;
    }

    if (key === 'duracion_min' || key === 'sesion_num' || key === 'sesion_total') {
      const num = parseInt(value, 10);
      metadata[key] = isNaN(num) ? null : num;
    } else {
      metadata[key] = value;
    }
  }

  return metadata;
};

const extractCalentamiento = (body) => {
  const match = body.match(/^# CALENTAMIENTO\s*\n([\s\S]*?)(?=\n# )/m);
  if (!match) return [];
  return match[1]
    .split('\n')
    .map(l => l.replace(/^-\s*/, '').trim())
    .filter(l => l.length > 0);
};

// The app's superset model (sessionStore.toggleSuperset) only ever links ADJACENT
// exercises. If the Coach's same superset letter appears again after being closed by
// a different exercise, auto-grouping can't express that — declare it instead of
// silently grouping wrong (same principle as classifySessionType's "Sin clasificar").
// Warns (never blocks — the import still works) when the session name looks like it's
// carrying block/phase/tramo info that already has its own field. Only a warning: some
// Coaches may have a legitimate reason to name a session that way, and blocking would
// stop an otherwise-valid import over a naming convention.
const checkSessionNameHygiene = (name, warnings) => {
  if (typeof name !== 'string' || !name) return;
  const lower = name.toLowerCase();
  const hasSeparator = SESSION_NAME_SEPARATOR_PATTERN.test(name);
  const flaggedWord = SESSION_NAME_RED_FLAG_WORDS.find(w => lower.includes(w));
  if (hasSeparator || flaggedWord) {
    const reason = flaggedWord ? `contiene "${flaggedWord}"` : 'tiene separadores (—, ·, /, .)';
    warnings.push(
      `Nombre de sesión "${name}" ${reason} — debería llevar solo el día de rotación (ej. "PIERNA A"); bloque/fase/tramo ya viajan en bloque.id/bloque.fase/sesion_num`
    );
  }
};

const checkNonConsecutiveSupersets = (exercises, warnings) => {
  const closed = new Set();
  const warned = new Set();
  let prevGroup = null;
  for (const ex of exercises) {
    const g = ex.supersetGroup;
    if (g == null) {
      if (prevGroup != null) closed.add(prevGroup);
      prevGroup = null;
      continue;
    }
    if (g !== prevGroup) {
      if (closed.has(g) && !warned.has(g)) {
        warnings.push(`Superset "${g}" no es consecutivo, no se agrupó`);
        warned.add(g);
      }
      if (prevGroup != null) closed.add(prevGroup);
    }
    prevGroup = g;
  }
};

const extractExercises = (body, warnings, literalNames) => {
  const blocks = [];
  // Split on exercise headers; keep content between consecutive # EJERCICIO headers
  const parts = body.split(/^# EJERCICIO:\s*/m);

  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    const nameEnd = part.indexOf('\n');
    if (nameEnd === -1) continue;
    const name = part.slice(0, nameEnd).trim();
    // Stop content at next top-level # heading (except ## which belongs to this exercise)
    const content = part.slice(nameEnd + 1);
    blocks.push({ name, content });
  }

  return blocks
    .map((block, idx) => parseExerciseBlock(block, idx, warnings, literalNames))
    .filter(Boolean);
};

// Any `- campo: |` bullet (nota_ejercicio today, potentially others later — this isn't
// special-cased per field) can carry a YAML block scalar instead of a single-line
// value. A block ends at the next non-blank, unindented line: another `- campo:`
// bullet, the sets table (`| Set | ...`), a `## ` heading, or the next `# EJERCICIO:`
// — all of which start at column 0. Blank lines are swallowed as part of the block
// (trimmed off by parseYamlBlockScalar), matching parseYamlMetadata's frontmatter
// behavior above.
const isExerciseBlockEnd = (line) => line.trim() !== '' && !line.startsWith(' ');

const parseExerciseBlock = ({ name: written, content }, idx, warnings, literalNames) => {
  // «Nombre · implemento» o «Nombre [implemento]» (Contrato §3): se lee como nombre + equipo.
  const suffix = literalNames.has(normalizeExerciseName(written)) ? null : splitImplementSuffix(written);
  const name = suffix ? suffix.name : written;
  const metadata = {};
  const lines = content.split('\n');
  let li = 0;
  while (li < lines.length) {
    const m = lines[li].match(/^- ([a-zA-Z_]+):\s*(.+)$/);
    if (!m) { li++; continue; }
    const key = m[1];
    const val = m[2].trim();
    if (val === '|') {
      const { value, nextIndex } = parseYamlBlockScalar(lines, li + 1, isExerciseBlockEnd);
      metadata[key] = value;
      li = nextIndex;
    } else {
      metadata[key] = val;
      li++;
    }
  }

  // Table of sets — look for | Set | header
  const tableMatch = content.match(/\| Set \|[\s\S]*?\n\|[-|\s]+\n([\s\S]*?)(?=\n## |\n# |$)/);
  if (!tableMatch) {
    warnings.push(`Ejercicio "${name}" sin tabla de series, se omite`);
    return null;
  }

  const sets = parseSetsTable(tableMatch[1], idx, warnings);

  // "máx" in the Reps column. In a TIMED exercise (a sibling set is duration-shaped, or the
  // exercise is already stored as time) it stays as the plan text: no target, the hold opens
  // as a stopwatch. Anywhere else it means "as many reps as possible", which the app already
  // models as the AMRAP set type — so it is imported as AMRAP (the plan text "máx" is kept).
  // Known blind spot: an all-"máx" exercise that is new and time-measured has no signal in
  // the file; the warning tells the athlete what happened so they can fix it.
  const maxSets = sets.filter(s => s._rawMax);
  if (maxSets.length > 0) {
    const isTimed = sets.some(s => s._rawReps) || getMeasurement(name) === 'time';
    if (!isTimed) {
      let converted = 0;
      let other = 0; // sets of another type (warmup, top, back, drop...) that cannot be AMRAP
      for (const s of maxSets) {
        if (s.type === 'normal') { s.type = 'amrap'; converted++; }
        else if (s.type !== 'amrap') other++; // an AMRAP set with "máx" is exactly the expected case: no warning
      }
      if (converted > 0) {
        warnings.push(`"máx" en "${name}" se importó como AMRAP (${plural(converted, 'serie')}). Si es un ejercicio de tiempo, marca su medición como "Tiempo" y vuelve a importar`);
      }
      if (other > 0) {
        warnings.push(`Reps no parseables: "máx" en "${name}" (serie que no es normal) — queda sin reps`);
      }
    }
  }

  // Adaptive decision
  const decisionMatch = content.match(/^##\s*Decisi[oó]n adaptativa\s*\n([\s\S]*?)(?=\n## |\n# |$)/m);
  let decisionAdaptativa = null;
  if (decisionMatch) {
    decisionAdaptativa = decisionMatch[1]
      .split('\n')
      .map(l => l.replace(/^-\s*/, '').trim())
      .filter(l => l.length > 0);
  }

  // No equipo, or one the app doesn't know, is "sin definir" (null) — never a guessed
  // barbell: a made-up implement would split or pollute the exercise's numbers later.
  // Compared ignoring case ("Landmine", "Barbell"); the ids are the app's English ones, no Spanish aliases.
  const equipoKey = typeof metadata.equipo === 'string' ? metadata.equipo.trim().toLowerCase() : '';
  const declared = VALID_EQUIPMENT.includes(equipoKey) ? equipoKey : null;
  const equipment = declared ?? suffix?.equipment ?? null; // el `equipo` del YAML manda sobre lo pegado al nombre
  if (metadata.equipo && !declared) {
    warnings.push(`Equipo desconocido "${metadata.equipo}" en "${name}" — ${equipment ? `se usa «${suffix.label}» del nombre` : 'queda sin definir'}`);
  } else if (!equipment) {
    warnings.push(`Ejercicio "${name}" sin equipo — queda sin definir (el Coach debe declararlo)`);
  }
  if (suffix) {
    if (declared && suffix.equipment && declared !== suffix.equipment) warnings.push(`«${written}»: vale el equipo del YAML (${implementText(declared)}), no «${suffix.label}»`);
    else if (!declared && suffix.equipment) warnings.push(`«${written}»: «${suffix.label}» se leyó como equipo`);
    else warnings.push(`«${written}»: se importa como «${name}»`);
  }

  // Optional: the family a NEW exercise is grouped under (grouping only). Absent = as before. It is matched
  // against the existing families ignoring case and accents ("SENTADILLA" -> Sentadilla); no match = a new
  // family, which the import warns about. Nothing is written here.
  const familiaRaw = typeof metadata.familia === 'string' ? metadata.familia.trim().replace(/^["']|["']$/g, '').trim() : '';
  const fam = familiaRaw ? matchFamily(familiaRaw) : { name: '', isNew: false };
  const familia = fam.name;
  if (fam.isNew && !getFamilyEntry(name) && !getExerciseMeta(name).family && normalizeExerciseName(fam.name) !== normalizeExerciseName(name)) {
    warnings.push(`Familia nueva: ${fam.name} (para "${name}")`);
  }

  const tagValue = metadata.tag;
  const validTag = TAG_OPTIONS.includes(tagValue) ? tagValue : null;

  const restSeconds = parseRestSeconds(metadata.descanso) || 90;
  if (!metadata.descanso) {
    warnings.push(`Ejercicio "${name}" sin descanso — se asume 90s`);
  }

  // Optional per-exercise back-off: overrides the block's backoff_pct for this exercise only.
  const bp = parseBackoffPct(metadata.backoff_pct);
  if (bp.status === 'bad') {
    warnings.push(`Ejercicio "${name}": backoff_pct "${metadata.backoff_pct}" fuera de rango (0.5–1.0)${bp.hint} — se ignora, usa el del bloque`);
  }

  return {
    id: `imp-ex-${Date.now()}-${idx}`,
    name,
    equipment,
    ...(familia ? { familia } : {}),
    tagSuggested: validTag,
    restSeconds,
    ...(bp.status === 'ok' ? { backoffPct: bp.value } : {}),
    notes: metadata.nota_ejercicio || '',
    decisionAdaptativa: decisionAdaptativa || null,
    unilateral: metadata.unilateral === 'true',
    supersetGroup: metadata.superset || null,
    sets,
  };
};

const parseSetsTable = (tableContent, exerciseIdx, warnings) => {
  const rows = tableContent
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.startsWith('|') && !l.match(/^[\|\-\s]+$/));

  return rows
    .map((row, rowIdx) => {
      const cells = row.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
      // Expect: Set | Tipo | Peso | Reps | RPE | Descanso (at least 5 cells)
      if (cells.length < 5) {
        warnings.push(`Fila incompleta ejercicio ${exerciseIdx} fila ${rowIdx}`);
        return null;
      }
      const [, type, peso, reps, rpe, descanso] = cells;
      return parseSet({ type, peso, reps, rpe, descanso }, rowIdx, warnings);
    })
    .filter(Boolean);
};

const parseSet = ({ type, peso, reps, rpe, descanso }, idx, warnings) => {
  const set = {
    id: `imp-set-${Date.now()}-${idx}`,
    type: 'normal',
    weight: '',
    reps: '',
    rpe: '',
    completed: false,
    notes: '',
  };

  const normalizedType = (type || '').toLowerCase().trim();
  if (VALID_SET_TYPES.includes(normalizedType)) {
    set.type = normalizedType;
  } else if (normalizedType && normalizedType !== '-') {
    warnings.push(`Tipo desconocido "${type}", default normal`);
  }

  const pesoTrimmed = (peso || '').trim();
  if (pesoTrimmed && pesoTrimmed !== '-') {
    const pc = pesoTrimmed.match(BODYWEIGHT_LOAD_PATTERN);
    if (/^\d+(\.\d+)?$/.test(pesoTrimmed)) {
      set.weight = pesoTrimmed;
    } else if (pc) {
      // "PC" = bodyweight with no added load: the app stores that as NO weight (a set is bodyweight when its
      // weight is empty/0 — formatSetSummary prints it "PC"). "PC+10" = bodyweight plus 10 kg of ballast: the
      // app stores the ADDED load as the set's weight ("10"). The Coach's text stays in set.planned.weight.
      set.weight = pc[1] || '';
    } else if (/^\d+(\.\d+)?-\d+(\.\d+)?$/.test(pesoTrimmed)) {
      // (planned text lives in set.planned, not in the athlete's notes field)
    } else {
      warnings.push(`Peso no parseable: "${peso}"`);
    }
  }

  const repsTrimmed = (reps || '').trim();
  if (repsTrimmed && repsTrimmed !== '-') {
    if (repsTrimmed.toUpperCase() === 'AMRAP') {
      set.type = 'amrap';
    } else if (/^\d+$/.test(repsTrimmed)) {
      set.reps = repsTrimmed;
    } else if (/^\d+-\d+$/.test(repsTrimmed)) {
      // (see set.planned)
    } else if (isMaxTimePlan(repsTrimmed)) {
      // "máx s": an explicit time max. Same duration signal as "36s" (_rawReps: it makes a
      // new exercise auto-detect as Tiempo and keeps its sibling plain "máx" sets timed),
      // but no target — parseRestSeconds finds no number. Never AMRAP.
      set._rawReps = repsTrimmed;
    } else if (isMaxPlan(repsTrimmed)) {
      // "máx": no target. What it means (open-ended hold vs. as many reps as possible)
      // depends on the exercise's measurement, which the row doesn't know — parseExerciseBlock
      // resolves it once all sets are parsed. `_` marks it parser-internal.
      set._rawMax = true;
    } else if (TIME_SHAPE_PATTERN.test(repsTrimmed)) {
      // A valid duration ("25s", "10min", "30-40s", "1-2min") is not a warning. The raw
      // value is stashed here (instead of trying to correlate it back out of `warnings`
      // later) because parseExerciseBlock already attaches this returned set to the right
      // ex.name/ex.sets. `_` marks it parser-internal: convertImportedToRoutine builds the
      // persisted set from an explicit field whitelist, so this never leaks into saved data.
      set._rawReps = repsTrimmed;
    } else {
      warnings.push(`Reps no parseables: "${reps}"`);
    }
  }

  const rpeTrimmed = (rpe || '').trim();
  if (rpeTrimmed && rpeTrimmed !== '-') {
    if (/^\d+(\.\d+)?$/.test(rpeTrimmed)) {
      set.rpe = rpeTrimmed;
    } else if (/^\d+(\.\d+)?\s*[-–—]\s*\d+(\.\d+)?$/.test(rpeTrimmed)) {
      // A planned RANGE is not a real RPE (rpe stays empty), but its lower end is kept
      // as the set's planned RPE: the back-off placeholder uses it instead of deriving a
      // number from the top. Accepts en/em dashes — the Contract writes "7.5–8".
      const [lo, hi] = rpeTrimmed.split(/\s*[-–—]\s*/);
      set.plannedRpe = lo;
    } else {
      warnings.push(`RPE no parseable: "${rpe}"`);
    }
  }

  // The plan as the Coach wrote it, raw (weight "100", reps "5" / "25s", RPE "7–8"): a
  // separate field so the athlete's note stays the athlete's and the plan survives edits.
  const planned = {};
  if (pesoTrimmed && pesoTrimmed !== '-') planned.weight = pesoTrimmed;
  if (repsTrimmed && repsTrimmed !== '-') planned.reps = repsTrimmed;
  if (rpeTrimmed && rpeTrimmed !== '-') planned.rpeText = rpeTrimmed;
  if (Object.keys(planned).length > 0) set.planned = planned;

  const descansoTrimmed = (descanso || '').trim();
  if (descansoTrimmed && descansoTrimmed !== '-') {
    const restSec = parseRestSeconds(descansoTrimmed);
    if (restSec) set.restSeconds = restSec;
  }

  return set;
};

export const parseRestSeconds = (str) => {
  if (!str) return null;
  const t = str.trim().toLowerCase();
  // \b instead of $ end-anchors: ignore descriptive text after the value
  // ("90s post-superset" → 90), not just the bare "90s" case. Accepts "s"/"seg"/"sec" —
  // same duration vocabulary TIME_SHAPE_PATTERN already treats as time-shaped, so a
  // "30seg"/"30sec" reps-column value (used for targetSeconds) parses here too instead
  // of silently returning null.
  // A range ("30-40s", "1-2min") is a target of its lower end.
  const range = t.match(/^(\d+)\s*[-–—]\s*\d+\s*(s(?:eg|ec)?|min)\b/);
  if (range) return parseInt(range[1], 10) * (range[2] === 'min' ? 60 : 1);
  const sMatch = t.match(/^(\d+)\s*s(?:eg|ec)?\b/);
  if (sMatch) return parseInt(sMatch[1], 10);
  const minMatch = t.match(/^(\d+)\s*min\b/);
  if (minMatch) return parseInt(minMatch[1], 10) * 60;
  const num = t.match(/^(\d+)\b/);
  if (num) return parseInt(num[1], 10);
  return null;
};

const extractNotasCierre = (body) => {
  const match = body.match(/^# NOTAS DE CIERRE\s*\n([\s\S]*)$/m);
  if (!match) return '';
  return match[1].trim();
};
