import React, { useState } from 'react';
import { annotationText } from '../../utils/unionImplements';
import { X, ChevronDown, AlertTriangle } from 'lucide-react';
import Modal from '../ui/Modal';
import { EQUIPMENT_TYPES } from '../../constants/gymConstants';
import { TAG_LABELS } from '../../constants/blockTemplates';
import { MUSCLE_GROUP_OPTIONS } from '../../constants/exerciseMetadata';
import { normalizeExerciseName } from '../../utils/exerciseName';
import { useFormularioEjercicio, renameErrorText } from '../../hooks/useFormularioEjercicio';

// Family field: the family the exercise is grouped under in the selector. Default (null) = "Nueva
// familia: <name>" (a family of one). Typing searches the existing families; a text that matches none
// can also be used as a new family. Only grouping: nothing here touches the history.
function FamilyPicker({ value, onChange, options, newLabelName, locked = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const q = normalizeExerciseName(query);
  const filtered = options.filter(o => !q || normalizeExerciseName(o.name).includes(q));
  const exactTyped = options.some(o => normalizeExerciseName(o.name) === q);
  const shown = value === null ? `Nueva familia: ${newLabelName || '…'}` : value;
  return (
    <div>
      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Familia</label>
      <button
        type="button"
        data-testid="family-picker"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white text-left focus:border-accent-500"
      >
        <span className={value === null ? 'text-slate-400 italic' : ''}>{shown}</span>
        <ChevronDown size={14} className="text-slate-500" />
      </button>
      {open && (
        <div className="mt-1 bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          <input
            autoFocus
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar familia..."
            className="w-full bg-slate-950 px-3 py-2 text-sm text-white border-b border-slate-800 focus:outline-none"
          />
          <div className="max-h-48 overflow-y-auto">
            {!locked && (
              <button type="button" onClick={() => { onChange(null); setOpen(false); setQuery(''); }} className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
                ▸ Nueva familia: {newLabelName || '…'}
              </button>
            )}
            {filtered.map(o => (
              <button key={o.name} type="button" onClick={() => { onChange(o.name); setOpen(false); setQuery(''); }} className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-800 ${value === o.name ? 'text-accent-400' : 'text-slate-200'}`}>
                ▸ {o.name} <span className="text-slate-500 text-xs">(existente · {o.count})</span>
              </button>
            ))}
            {query.trim() && !exactTyped && (
              <button type="button" onClick={() => { onChange(query.trim()); setOpen(false); setQuery(''); }} className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 border-t border-slate-800">
                ▸ Nueva familia: {query.trim()}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Diseño viejo. Las reglas están en useFormularioEjercicio, compartidas con el nuevo (selector/FormularioEjercicio).
export default function CreateExerciseModal({ existingName, allExerciseNames = [], customExerciseNames = [], initialName = '', onSave, onClose }) {
  const {
    isEdit, isCustomExercise, tableVariantEdit, canRename, isRenameAttempt,
    name, setName, duplicate, showSuggest, notTheSame,
    family, chooseFamily, familyOptions, otherMembers,
    shownGroup, groupLocked, wholeFamilyEdit, chooseMuscle,
    equipment, setEquipment, suggestedEquipment,
    uniOptions, uniMarked, toggleUnilateral,
    canSave, handleSave, atras,
    renamePreview, setRenamePreview, renameBusy, renameError, handleConfirmRename,
  } = useFormularioEjercicio({ existingName, allExerciseNames, customExerciseNames, initialName, onSave, onClose });
  const groupLabel = MUSCLE_GROUP_OPTIONS.find(m => m.id === shownGroup)?.label || shownGroup;

  if (renamePreview) {
    return (
      <Modal isOpen onClose={onClose} atras={atras} size="md" align="center">
        <div className="bg-slate-900 w-full max-h-[90vh] rounded-2xl border border-slate-700 shadow-2xl flex flex-col">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
            <h2 className="font-bold text-white text-base">Confirmar renombrado</h2>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition"><X size={18} /></button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0 text-sm">
            <div className="text-slate-300">
              <span className="text-white font-bold">"{renamePreview.oldName}"</span> pasa a llamarse{' '}
              <span className="text-white font-bold">"{renamePreview.newName}"</span>.
            </div>
            {renamePreview.caseOnly && (
              <div className="text-xs text-sky-300 bg-sky-900/20 border border-sky-500/30 rounded-lg p-2">
                Solo cambian mayúsculas, tildes o espacios: para la app sigue siendo el mismo ejercicio. Se unifica cómo está escrito en el historial y las rutinas.
              </div>
            )}

            <div className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-2 space-y-1 text-slate-300 text-xs">
              <div>Sesiones del historial a actualizar: <span className="text-white font-bold">{renamePreview.sessionsAffected}</span></div>
              <div>Plantillas a actualizar: <span className="text-white font-bold">{renamePreview.routinesAffected}</span></div>
            </div>

            {renamePreview.willMerge ? (
              <div className="bg-amber-950/30 border border-amber-600/40 rounded-lg px-3 py-2 text-amber-200 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold"><AlertTriangle size={12} /> Se fusiona con un ejercicio existente</div>
                <div>"{renamePreview.newName}" ya existe — su historial se une al de "{renamePreview.oldName}" bajo un solo nombre.</div>
                {renamePreview.mergedMetaPreview && (
                  <div className="pt-1 text-amber-300/90">
                    Tipo: {renamePreview.mergedMetaPreview.defaultTag ? TAG_LABELS[renamePreview.mergedMetaPreview.defaultTag] : '—'}
                    {' · '}Equipo: {renamePreview.mergedMetaPreview.equipment || '—'}
                    {' · '}Favorito: {renamePreview.mergedMetaPreview.favorite ? 'sí' : 'no'}
                  </div>
                )}
                  <div className="mt-1">Quedan los ajustes de «{renamePreview.newName}»: lo que editaste no se aplica.</div>
                {renamePreview.annotation && (
                  <div className="mt-1">{annotationText(renamePreview.annotation)}</div>
                )}
              </div>
            ) : (
              <div className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-2 text-slate-400 text-xs">
                "{renamePreview.newName}" es un nombre nuevo — no hay fusión, solo se actualiza la etiqueta.
              </div>
            )}

            {renameError && (
              <div className="bg-red-950/30 border border-red-600/40 rounded-lg px-3 py-2 text-red-300 text-xs">
                {renameErrorText(renameError)}
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-800 flex gap-2 shrink-0">
            <button onClick={() => setRenamePreview(null)} disabled={renameBusy} className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white font-bold text-sm rounded-xl transition">Cancelar</button>
            <button
              onClick={handleConfirmRename}
              disabled={renameBusy}
              className="flex-1 py-2.5 bg-accent-600 hover:bg-accent-500 disabled:opacity-40 text-black font-bold text-sm rounded-xl transition"
            >
              {renameBusy ? 'Renombrando...' : 'Confirmar renombrado'}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen onClose={onClose} atras={atras} size="md" align="center">
      <div className="bg-slate-900 w-full max-h-[90vh] rounded-2xl border border-slate-700 shadow-2xl flex flex-col">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <h2 className="font-bold text-white text-base">{isEdit ? `Editar: ${existingName}` : 'Nuevo ejercicio'}</h2>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition"><X size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
          {renameError && (
            <div className="bg-red-950/30 border border-red-600/40 rounded-lg px-3 py-2 text-red-300 text-xs">
              {renameErrorText(renameError)}
            </div>
          )}

          {isEdit && !isCustomExercise && !tableVariantEdit && (
            <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-2 text-slate-400 text-xs">
              <AlertTriangle size={14} className="shrink-0" />
              Ejercicio de catálogo — renombrar todavía no está disponible para estos.
            </div>
          )}

          {/* Table variant: the name is locked, only the family can change */}
          {tableVariantEdit && (
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Nombre</label>
              <div data-testid="locked-name" className="w-full bg-slate-800/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-500 text-sm">{existingName}</div>
            </div>
          )}

          {/* Name */}
          {(!isEdit || canRename) && (
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Nombre *</label>
              <input
                autoFocus={!isEdit}
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ej: Remo con Cable Bajo"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-accent-500 focus:outline-none"
              />
              {!isEdit && duplicate.exact && (
                <div className="mt-2 flex items-center gap-2 bg-amber-950/30 border border-amber-600/40 rounded-lg px-3 py-2 text-amber-300 text-xs">
                  <span>Ya existe "{duplicate.exact}"</span>
                  <button onClick={() => { onSave(duplicate.exact, null); }} className="ml-auto underline text-accent-400">Usar este</button>
                </div>
              )}
              {showSuggest && (
                <div data-testid="es-x" className="mt-2 bg-amber-950/30 border border-amber-600/40 rounded-lg px-3 py-2 text-amber-300 text-xs space-y-2">
                  <div className="flex items-center gap-1.5"><AlertTriangle size={12} className="shrink-0" /> ¿Es "{duplicate.suggest.name}"?</div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { onSave(duplicate.suggest.name, null); }} className="px-2.5 py-1 rounded-lg bg-accent-600 text-black font-bold">Usar existente</button>
                    <button type="button" onClick={notTheSame} className="px-2.5 py-1 rounded-lg bg-slate-700 text-white font-bold">No, es otro</button>
                  </div>
                </div>
              )}
              {isEdit && isRenameAttempt && duplicate.exact && (
                <div className="mt-2 bg-amber-950/30 border border-amber-600/40 rounded-lg px-3 py-2 text-amber-300 text-xs">
                  Ya existe "{duplicate.exact}" — al guardar se van a fusionar.
                </div>
              )}
            </div>
          )}

          {/* Family: preloads the muscle group and suggests implements (create); alone in "solo familia" */}
          <FamilyPicker value={family} onChange={chooseFamily} options={familyOptions} newLabelName={isEdit ? existingName : name.trim()} locked={tableVariantEdit} />
          {tableVariantEdit && (
            <div className="text-[11px] text-slate-500">Cambia dónde aparece en el selector y de qué grupo es.</div>
          )}

          {/* Muscle group: the family's. Read-only when the family already has one; chips for a new family
              (or to change the group of a family of the athlete's own, which applies to all its variants). */}
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Grupo muscular{groupLocked ? '' : ' *'}</label>
            {groupLocked ? (
              <div data-testid="group-readonly" className="bg-slate-800/50 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-300">
                Grupo: <span className="text-white font-bold">{groupLabel}</span> <span className="text-slate-500">· de la familia</span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-1.5">
                  {MUSCLE_GROUP_OPTIONS.map(mg => (
                    <button
                      key={mg.id}
                      type="button"
                      onClick={() => chooseMuscle(mg.id)}
                      className={`py-2 rounded-lg text-xs font-bold transition border ${shownGroup === mg.id ? 'bg-accent-600 border-accent-500 text-black' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                    >
                      {mg.label}
                    </button>
                  ))}
                </div>
                {wholeFamilyEdit && (
                  <div data-testid="group-note" className="mt-2 text-[11px] text-slate-500">Es el grupo de la familia: cambiarlo lo cambia en las {otherMembers.length + 1} variantes.</div>
                )}
              </>
            )}
          </div>

          {!tableVariantEdit && (<>
          {/* Equipment */}
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Equipamiento *</label>
            {suggestedEquipment.length > 0 && (
              <div className="text-[10px] text-slate-500 mb-1.5">Sugeridos por la familia (con borde punteado)</div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {[...EQUIPMENT_TYPES].sort((a, b) => (suggestedEquipment.includes(b.id) ? 1 : 0) - (suggestedEquipment.includes(a.id) ? 1 : 0)).map(eq => (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => setEquipment(eq.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${equipment === eq.id ? 'bg-accent-600 border-accent-500 text-black' : `bg-slate-800 text-slate-400 hover:text-white ${suggestedEquipment.includes(eq.id) ? 'border-dashed border-accent-500/60' : 'border-slate-700'}`}`}
                >
                  {eq.label}
                </button>
              ))}
            </div>
          </div>

          </>)}

          {/* Unilateral con: implements done one side at a time. Preloaded with what the exercise resolves to. */}
          {uniOptions.length > 0 && (
            <div data-testid="unilateral-row">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Unilateral con:</label>
              <div className="flex flex-wrap gap-1.5">
                {uniOptions.map(id => {
                  const on = uniMarked.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleUnilateral(id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${on ? 'bg-accent-600 border-accent-500 text-black' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                    >
                      {EQUIPMENT_TYPES.find(e => e.id === id)?.label || id}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        <div className="p-4 border-t border-slate-800 flex gap-2 shrink-0">
          <button onClick={onClose} className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 text-white font-bold text-sm rounded-xl transition">Cancelar</button>
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="flex-1 py-2.5 bg-accent-600 hover:bg-accent-500 disabled:opacity-40 text-black font-bold text-sm rounded-xl transition"
          >
            {isRenameAttempt ? 'Continuar' : isEdit ? 'Guardar' : 'Crear'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
