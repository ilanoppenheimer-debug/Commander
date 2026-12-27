import { useState, useEffect, useRef, useMemo } from 'react';
import { EQUIPMENT_TYPES } from '../constants/gymConstants';
import { saveExerciseMeta, getExerciseMeta, resolveFamily, resolveMuscleGroup, isUnilateral, tableIsUnilateral, clearMetaFields } from '../constants/exerciseMetadata';
import { familyGroup, familyVariants, getFamilyEntry, offeredEquipment } from '../constants/exerciseFamilies';
import { scoreCandidates } from '../utils/routineImport/exerciseMatching';
import { previewRenameExercise, renameExercise } from '../utils/exerciseRename';
import { normalizeExerciseName } from '../utils/exerciseName';
import { familiasExistentes, nombreExistente } from '../utils/formularioEjercicio';
import { useConfirm } from '../components/ui/ConfirmDialog';

const DEBOUNCE_MS = 300;

const RENAME_ERROR_MESSAGES = {
  'not-custom': 'Este ejercicio es del catálogo — todavía no se puede renombrar.',
  'active-session-conflict': 'Hay una sesión activa con este ejercicio. Termínala o descártala antes.',
  'backup-failed': 'No se pudo respaldar: no se cambió nada. Inténtalo de nuevo.',
  'write-failed': 'No se pudo renombrar: no se cambió nada. Inténtalo de nuevo.',
  'revert-failed': 'No se pudo renombrar y los ajustes del ejercicio no volvieron a como estaban. Restaura el respaldo «Antes de renombrar un ejercicio».',
  'empty-name': 'El nombre no puede quedar vacío.',
  'same-name': null,
};
export const renameErrorText = (reason) => RENAME_ERROR_MESSAGES[reason] || 'No se pudo renombrar.';

// Las reglas de crear y editar un ejercicio (qué se escribe y cuándo, familia y su grupo, unilateral, duplicados, renombrar),
// compartidas por los dos diseños: CreateExerciseModal (viejo) y FormularioEjercicio (nuevo). Aquí no hay nada de aspecto.
export function useFormularioEjercicio({ existingName, allExerciseNames = [], customExerciseNames = [], initialName = '', onSave, onClose }) {
  const isEdit = !!existingName;
  const isCustomExercise = isEdit && customExerciseNames.includes(existingName);
  // Catalogue exercises (DEFAULT_EXERCISE_DB) are hardcoded arrays, not data — renaming
  // one would drop it out of muscle-group/tab classification with no way to fix that at
  // runtime. Renaming is scoped to custom exercises until that's addressed separately.
  // A variant of the families table — even if the athlete also has it among his own exercises (created
  // before the table existed): long press only lets him change its FAMILY and its muscle group. The name
  // is the table's identity and stays locked.
  const tableVariantEdit = isEdit && !!getFamilyEntry(existingName);
  const canRename = isEdit && isCustomExercise && !tableVariantEdit;

  const [name, setName] = useState(existingName || initialName);
  const [muscleGroup, setMuscleGroup] = useState('');
  // No preselected implement: creating requires choosing one. '' = sin definir.
  const [equipment, setEquipment] = useState('');
  // "Unilateral con:" — implements marked as one side at a time (ids). Starts as what the exercise resolves to
  // today (the table, or the athlete's override).
  const [uniMarked, setUniMarked] = useState([]);
  const [duplicate, setDuplicate] = useState({ exact: null, suggest: null });
  // Family: null = "Nueva familia: <name>" (a family of one, nothing is written). In edit mode it starts
  // as the family the exercise resolves to today.
  const [family, setFamily] = useState(() => (existingName ? resolveFamily(existingName) : null));
  const initialFamily = useRef(existingName ? resolveFamily(existingName) : null);
  const [muscleTouched, setMuscleTouched] = useState(false);
  const [dismissedFor, setDismissedFor] = useState(''); // "No, es otro" for this exact text

  // Rename confirmation sub-flow: null = normal form; an object = showing the preview
  // screen (sessions/plantillas affected, merge details) awaiting explicit confirm.
  const [renamePreview, setRenamePreview] = useState(null);
  const [renameError, setRenameError] = useState(null);
  const [renameBusy, setRenameBusy] = useState(false);

  // «Atrás»: como la ✕; pregunta si hay algo escrito o cambiado. En la confirmación del renombrado es «Cancelar»,
  // y renombrando no hace nada.
  const confirm = useConfirm();
  const storedUnilateral = () => (isEdit ? EQUIPMENT_TYPES.map(e => e.id).filter(e => isUnilateral(existingName, e)) : []);
  const cambiado = () => {
    if (name !== (existingName || initialName) || muscleTouched || family !== initialFamily.current) return true;
    if (equipment !== ((isEdit && getExerciseMeta(existingName).equipment) || '')) return true;
    const antes = storedUnilateral();
    return antes.length !== uniMarked.length || antes.some(e => !uniMarked.includes(e));
  };
  const atras = async () => {
    if (renamePreview) { if (!renameBusy) setRenamePreview(null); return; }
    if (cambiado() && !(await confirm(isEdit
      ? { title: '¿Descartar los cambios?', message: 'El ejercicio queda como estaba.', confirmLabel: 'Descartar', danger: true }
      : { title: '¿Descartar el ejercicio?', message: 'No se crea nada.', confirmLabel: 'Descartar', danger: true }))) return;
    onClose();
  };

  const debounceRef = useRef(null);

  // Pre-fill on edit
  useEffect(() => {
    if (isEdit && existingName) {
      const meta = getExerciseMeta(existingName);
      const g = resolveMuscleGroup(existingName).group || meta.muscleGroup;
      if (g) setMuscleGroup(g);
      if (meta.equipment) setEquipment(meta.equipment);
      setUniMarked(storedUnilateral());
    }
  }, [isEdit, existingName]);

  // Duplicate detection. In create mode an exact match blocks saving (offers "usar
  // este" instead). Besides that, an "¿Es X?" prompt only when the typed name is `probable` or a
  // `fuzzy` whose WHOLE name contains / is contained in an existing one (see scoreCandidates), so a
  // legitimate new variant ("Curl X") is not flooded with prompts. In rename mode an exact match is
  // expected and welcome — it's the fusion case — so it's surfaced as information on the confirm
  // screen, not here.
  useEffect(() => {
    if (isEdit && !canRename) return;
    clearTimeout(debounceRef.current);
    const trimmed = name.trim().toLowerCase();
    const isRenameAttempt = isEdit && trimmed !== existingName.toLowerCase();
    if (isEdit && !isRenameAttempt) { setDuplicate({ exact: null, suggest: null }); return; }
    if (!trimmed) { setDuplicate({ exact: null, suggest: null }); return; }
    debounceRef.current = setTimeout(() => {
      const exact = nombreExistente(allExerciseNames, trimmed);
      let suggest = null;
      if (!exact && !isEdit) {
        const r = scoreCandidates(name.trim(), allExerciseNames);
        if (r.type === 'probable') suggest = { name: r.exerciseName, tier: 'probable' };
        else if (r.type === 'fuzzy' && r.contained.length) suggest = { name: r.contained[0], tier: 'fuzzy' };
      }
      setDuplicate({ exact, suggest });
    }, DEBOUNCE_MS);
  }, [name, allExerciseNames, isEdit, canRename, existingName]);

  // Existing families to pick from: the table's plus the ones the athlete's exercises group under.
  const familyOptions = useMemo(() => familiasExistentes(allExerciseNames), [allExerciseNames]);

  // The muscle group belongs to the FAMILY. A family of the families table has its group fixed there
  // (read-only here). A family of the athlete's own has the group of its variants: joining it takes that
  // group; editing one of its variants changes the group of ALL of them. Only "Nueva familia" (a family of
  // one) picks a group with chips.
  const selfKey = normalizeExerciseName(isEdit ? existingName : name.trim());
  const familyMembers = useMemo(() => (family ? allExerciseNames.filter(n => normalizeExerciseName(resolveFamily(n)) === normalizeExerciseName(family)) : []), [family, allExerciseNames]);
  const otherMembers = useMemo(() => familyMembers.filter(n => normalizeExerciseName(n) !== selfKey), [familyMembers, selfKey]);
  const tableGroup = family ? familyGroup(family) : undefined;
  const athleteGroup = useMemo(() => {
    if (tableGroup || otherMembers.length === 0) return null;
    const groups = new Set(otherMembers.map(n => resolveMuscleGroup(n).group).filter(Boolean));
    return groups.size === 1 ? [...groups][0] : null;
  }, [tableGroup, otherMembers]);
  const familyGroupValue = tableGroup || athleteGroup || null;
  const groupLocked = !!tableGroup || (!isEdit && !!athleteGroup);
  const wholeFamilyEdit = !tableGroup && otherMembers.length > 0;
  const suggestedEquipment = useMemo(() => {
    if (!family) return [];
    const freq = new Map();
    for (const r of familyVariants(family)) for (const e of r.equipment) freq.set(e, (freq.get(e) || 0) + 1);
    for (const n of familyMembers) { const e = getExerciseMeta(n).equipment; if (e) freq.set(e, (freq.get(e) || 0) + 1); }
    return [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([e]) => e);
  }, [family, familyMembers]);
  // Choosing a family preloads its group (until the athlete picks one himself).
  useEffect(() => {
    if (muscleTouched || !familyGroupValue) return;
    setMuscleGroup(familyGroupValue);
  }, [familyGroupValue, muscleTouched]);

  const shownGroup = groupLocked ? (familyGroupValue || '') : muscleGroup;

  const isRenameAttempt = canRename && name.trim() && name.trim() !== existingName;
  // Editing an exercise that never had an implement may stay that way (equipment is then
  // simply not written); creating one must pick it.
  const canSave = tableVariantEdit
    ? !!shownGroup
    : isEdit
      ? (isRenameAttempt ? !!name.trim() : true) && !!shownGroup
      : !duplicate.exact && name.trim() && shownGroup && equipment;

  // The family is written ONLY when the athlete chose one different from what the exercise resolves to
  // (edit) or from its own name (create): "Nueva familia: <name>" is already the fallback.
  const familyToWrite = (() => {
    if (!family) return null;
    const base = isEdit ? initialFamily.current : name.trim();
    return normalizeExerciseName(family) !== normalizeExerciseName(base || '') ? family : null;
  })();

  // The advanced fields (patrón, estabilidad, SNC, lesión, gusto, conexión, notas) have no form any more:
  // whatever is stored is carried over as it is, never modified.
  const ADVANCED_FIELDS = ['movementPattern', 'stability', 'cnsLoad', 'injuryRisk', 'enjoyment', 'feelConnection', 'notes'];
  const ownGroupStamp = () => ({ muscleGroup: shownGroup, muscleGroupOverride: true, muscleGroupAssignedAt: new Date().toISOString(), muscleGroupAssignedBy: 'user-manual' });
  // Table family: its group rules, nothing is written. Any other family: the exercise carries the group of
  // the family, and so do all the other variants when it changed.
  // `escribir` guarda al tiro; renombrando, solo anota (ver handleSave).
  const escribir = { save: saveExerciseMeta, clear: clearMetaFields };
  const writeFamilyGroup = (selfName, { save } = escribir) => {
    if (tableGroup || !shownGroup) return;
    for (const n of otherMembers) {
      if (resolveMuscleGroup(n).group !== shownGroup) save(n, ownGroupStamp());
    }
    if (getExerciseMeta(selfName).muscleGroup !== shownGroup) save(selfName, ownGroupStamp());
  };

  // "Unilateral con:" — the implements the row offers. A variant of the table: the ones it offers. An own
  // exercise: the ones its family suggests plus its own (all of them while there is nothing to go on).
  const uniOptionsWith = (eq) => {
    if (tableVariantEdit) return offeredEquipment(existingName);
    const ids = new Set([...suggestedEquipment, ...(eq ? [eq] : [])]);
    return EQUIPMENT_TYPES.map(e => e.id).filter(e => ids.size === 0 || ids.has(e));
  };
  const uniOptions = uniOptionsWith(equipment);
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  // The table is the default: what is marked is saved as the athlete's override ONLY when it differs from
  // what the exercise resolves to today; going back to the default drops the override (nothing stays saved).
  const writeUnilateral = (name, { save, clear } = escribir) => {
    const desired = uniOptions.filter(e => uniMarked.includes(e));
    const current = uniOptions.filter(e => isUnilateral(name, e));
    if (sameSet(desired, current)) return;
    const base = tableVariantEdit ? uniOptions.filter(e => tableIsUnilateral(name, e)) : [];
    const legacyUni = !getFamilyEntry(name) && getExerciseMeta(name).bilateral === false;
    if (sameSet(desired, base) && !legacyUni) clear(name, ['unilateral']);
    else save(name, { unilateral: desired.length ? desired : false });
  };

  // Keys with no value are left OUT, not set to undefined: saveExerciseMeta merges
  // {...stored, ...data}, so an undefined key would erase what is already stored.
  const buildMeta = () => {
    const stored = isEdit ? getExerciseMeta(existingName) : {};
    const kept = {};
    for (const f of ADVANCED_FIELDS) if (stored[f] !== undefined) kept[f] = stored[f];
    return {
      ...kept,
      ...(equipment ? {
        equipment,
        equipmentOverride: true,
        equipmentAssignedAt: new Date().toISOString(),
        equipmentAssignedBy: 'user-manual',
      } : {}),
      ...(isEdit ? {} : { isCustom: true, createdAt: new Date().toISOString() }),
      ...(familyToWrite ? { family: familyToWrite } : {}),
      ...(!tableGroup && shownGroup ? ownGroupStamp() : {}),
    };
  };

  const handleSave = async () => {
    if (!canSave) return;
    setRenameError(null);

    if (tableVariantEdit) {
      // Only the family (and, when it moves to a family of the athlete's, that family's group).
      if (familyToWrite) saveExerciseMeta(existingName, { family: familyToWrite });
      writeFamilyGroup(existingName);
      writeUnilateral(existingName);
      onSave(existingName, null);
      return;
    }

    if (isRenameAttempt) {
      // Nada se escribe hasta confirmar: lo editado se anota y viaja con el cambio de nombre.
      const changes = [];
      const anotar = { save: (n, data) => changes.push({ name: n, data }), clear: (n, clear) => changes.push({ name: n, clear }) };
      anotar.save(existingName, buildMeta());
      writeFamilyGroup(existingName, anotar);
      writeUnilateral(existingName, anotar);
      const preview = await previewRenameExercise(existingName, name.trim(), { changes });
      if (!preview.ok) { setRenameError(preview.reason); return; }
      setRenamePreview(preview);
      return;
    }

    const finalName = isEdit ? existingName : name.trim();
    const meta = buildMeta();
    saveExerciseMeta(finalName, meta);
    writeFamilyGroup(finalName);
    writeUnilateral(finalName);
    onSave(finalName, meta);
  };

  const handleConfirmRename = async () => {
    if (!renamePreview) return;
    setRenameBusy(true);
    setRenameError(null);
    const result = await renameExercise(renamePreview.oldName, renamePreview.newName, { changes: renamePreview.changes });
    setRenameBusy(false);
    if (!result.ok) {
      setRenamePreview(null);
      setRenameError(result.reason);
      return;
    }
    onSave(result.to, null);
  };

  // ── Lo que hace cada campo ──
  const chooseFamily = (v) => setFamily(v === null && isEdit ? existingName : v);
  const chooseMuscle = (id) => { setMuscleGroup(id); setMuscleTouched(true); };
  const toggleUnilateral = (id) => setUniMarked(m => (m.includes(id) ? m.filter(x => x !== id) : [...m, id]));
  const notTheSame = () => { setDismissedFor(normalizeExerciseName(name)); setFamily(resolveFamily(duplicate.suggest.name)); setMuscleTouched(false); };
  const showSuggest = !isEdit && !duplicate.exact && !!duplicate.suggest && dismissedFor !== normalizeExerciseName(name);

  return {
    isEdit, isCustomExercise, tableVariantEdit, canRename, isRenameAttempt,
    name, setName, duplicate, showSuggest, notTheSame,
    family, chooseFamily, familyOptions, otherMembers,
    shownGroup, groupLocked, wholeFamilyEdit, chooseMuscle,
    equipment, setEquipment, suggestedEquipment,
    uniOptions, uniOptionsWith, uniMarked, setUniMarked, toggleUnilateral, storedUnilateral,
    canSave: !!canSave && (isEdit || !duplicate.exact), handleSave, atras,
    renamePreview, setRenamePreview, renameBusy, setRenameBusy, renameError, setRenameError, handleConfirmRename,
  };
}
