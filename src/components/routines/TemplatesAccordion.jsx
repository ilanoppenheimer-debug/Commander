import React from 'react';
import { ChevronUp, ChevronDown, Plus, Play, Check, MoreVertical, Edit3, Copy, Archive, Trash2, FileText } from 'lucide-react';
import { formatRelativeTime } from '../../utils/dateFormat';

// Acordeón "Mis plantillas": lista activas/archivadas, menú ⋮ por fila, edición de nombre y estados vacíos. Sin estado propio:
// el acordeón, el filtro, el menú y la edición viven en App (sobreviven al cambio de pestaña); las acciones también.
export default function TemplatesAccordion({
  activeRoutines, archivedRoutines,
  templatesExpanded, setTemplatesExpanded,
  showArchivedTemplates, setShowArchivedTemplates,
  editingTemplateId, setEditingTemplateId,
  editingTemplateName, setEditingTemplateName,
  templateMenuUp, setTemplateMenuUp,
  rowKey,
  onOpenImport, onCreateRoutine, onStartRoutine, onStartEditName, onSaveName, onCloneRoutine, onToggleArchive, onRequestDelete,
}) {
  return (
      <div className="border border-slate-800 rounded-xl">
        <button
          onClick={() => setTemplatesExpanded(v => !v)}
          className={`w-full flex items-center justify-between px-4 py-3 bg-slate-900/40 hover:bg-slate-900/70 transition ${templatesExpanded ? 'rounded-t-xl' : 'rounded-xl'}`}
        >
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            Mis plantillas ({activeRoutines.length})
          </span>
          {templatesExpanded ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
        </button>

        {templatesExpanded && (
          <div className="p-3 space-y-3 border-t border-slate-800">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                <button
                  onClick={() => setShowArchivedTemplates(false)}
                  className={`px-3 py-1.5 rounded text-[10px] font-bold uppercase transition ${!showArchivedTemplates ? 'bg-accent-600 text-black' : 'text-slate-500'}`}
                >
                  Activas
                </button>
                <button
                  onClick={() => setShowArchivedTemplates(true)}
                  className={`px-3 py-1.5 rounded text-[10px] font-bold uppercase transition ${showArchivedTemplates ? 'bg-accent-600 text-black' : 'text-slate-500'}`}
                >
                  Archivadas ({archivedRoutines.length})
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={onCreateRoutine} className="text-[10px] font-bold uppercase bg-slate-800 text-accent-500 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-accent-500 transition flex items-center gap-1 shadow-md">
                  <Plus size={12} /> Nueva
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {(showArchivedTemplates ? archivedRoutines : activeRoutines).map(routine => {
                const exCount = Array.isArray(routine.exercises) ? routine.exercises.length : 0;
                const isMenuOpen = editingTemplateId === `menu-${rowKey(routine)}`;
                return (
                  <div key={rowKey(routine)} className="bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 relative">
                    <div className="flex items-center gap-3">
                      {/* Play button */}
                      <button
                        onClick={() => onStartRoutine(routine)}
                        className="w-10 h-10 shrink-0 rounded-full bg-accent-600 flex items-center justify-center text-black hover:bg-accent-500 active:scale-95 transition shadow-md"
                        title="Iniciar plantilla"
                      >
                        <Play fill="currentColor" size={15} className="ml-0.5" />
                      </button>

                      {/* Name + meta */}
                      <div className="flex-1 min-w-0">
                        {editingTemplateId === rowKey(routine) ? (
                          <div className="flex items-center gap-2">
                            <input
                              autoFocus
                              value={editingTemplateName}
                              onChange={(e) => setEditingTemplateName(e.target.value)}
                              className="bg-slate-950 border border-accent-500 text-white text-sm font-bold rounded px-2 py-0.5 w-full"
                            />
                            <button onClick={(e) => onSaveName(e, routine)} className="p-1.5 bg-accent-600 text-black rounded shrink-0"><Check size={13}/></button>
                          </div>
                        ) : (
                          <div
                            className="text-sm font-bold text-slate-100 truncate cursor-pointer hover:text-accent-400 transition-colors"
                            onClick={(e) => onStartEditName(e, routine)}
                          >
                            {routine.name || 'Plantilla sin nombre'}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {exCount} ejercicio{exCount !== 1 ? 's' : ''}
                          {routine.lastPerformed && <span className="ml-1">· {formatRelativeTime(routine.lastPerformed)}</span>}
                        </div>
                      </div>

                      {/* ⋮ menu */}
                      <div className="relative shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isMenuOpen) {
                              // Lugar libre bajo el botón = hasta la barra de navegación; el menú mide ~150 px.
                              const navH = document.querySelector('nav')?.offsetHeight || 80;
                              setTemplateMenuUp(window.innerHeight - navH - e.currentTarget.getBoundingClientRect().bottom < 170);
                            }
                            setEditingTemplateId(isMenuOpen ? null : `menu-${rowKey(routine)}`);
                          }}
                          className="w-9 h-9 flex items-center justify-center text-slate-500 hover:text-slate-200 active:scale-90 transition rounded-lg"
                        >
                          <MoreVertical size={16} />
                        </button>
                        {isMenuOpen && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setEditingTemplateId(null)} />
                            <div className={`absolute right-0 ${templateMenuUp ? 'bottom-10' : 'top-10'} z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1 min-w-[140px]`}>
                              <button
                                onClick={(e) => onStartEditName(e, routine)} // pone editingTemplateId = rowKey(routine): entra en edición y cierra el menú
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                              >
                                <Edit3 size={12} /> Editar nombre
                              </button>
                              <button
                                onClick={(e) => { onCloneRoutine(e, routine); setEditingTemplateId(null); }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                              >
                                <Copy size={12} /> Clonar
                              </button>
                              <button
                                onClick={(e) => { onToggleArchive(e, routine); setEditingTemplateId(null); }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                              >
                                <Archive size={12} /> {routine.archived ? 'Desarchivar' : 'Archivar'}
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); onRequestDelete(routine._id); setEditingTemplateId(null); }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-slate-800"
                              >
                                <Trash2 size={12} /> Borrar
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {!showArchivedTemplates && activeRoutines.length === 0 && (
                <div className="text-center py-12 space-y-4">
                  <p className="text-slate-500 text-sm font-medium">Sin plantillas guardadas.</p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-sm mx-auto">
                    <button onClick={() => onOpenImport()} className="flex-1 px-4 py-3 bg-slate-800 border border-slate-600 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-700 transition flex items-center justify-center gap-2"><FileText size={14}/> Importar rutina del Coach</button>
                    <button onClick={onCreateRoutine} className="flex-1 px-4 py-3 bg-accent-600 text-black text-xs font-bold rounded-xl hover:bg-accent-500 transition flex items-center justify-center gap-2"><Plus size={14}/> Crear manual</button>
                  </div>
                </div>
              )}
              {showArchivedTemplates && archivedRoutines.length === 0 && (
                <div className="text-center py-8 text-slate-500 text-sm">Sin plantillas archivadas.</div>
              )}
            </div>
          </div>
        )}
      </div>
  );
}
