import React from 'react';
import { ChevronRight, ChevronDown, ClipboardList, FileText, Activity, Download } from 'lucide-react';
import { BlockColorDot } from '../blocks/BlockColorDot';
import { formatRelativeTime } from '../../utils/dateFormat';
import { getSessionTypeBreakdown } from '../../utils/routineImport/contextGenerator';
import { countSessionSets } from '../../utils/sessionStats';
import TemplatesAccordion from './TemplatesAccordion';
import { plural } from '../../utils/plural';

// Pestaña "Rutinas" (cuando no hay sesión en curso): bloque activo, ciclo con el Coach, Entrenamiento Libre, última sesión,
// sesiones por tipo, plantillas y backup. Sin estado propio: todo el estado de UI (acordeón, filtro, menú, edición de nombre)
// y los modales (reporte de bloque, contexto del Coach, importar, editor previo, borrar) viven en App; acá solo se avisa.
export default function RoutinesTab({
  activeBlocks, history,
  activeRoutines, archivedRoutines,
  templatesExpanded, setTemplatesExpanded,
  showArchivedTemplates, setShowArchivedTemplates,
  editingTemplateId, setEditingTemplateId,
  editingTemplateName, setEditingTemplateName,
  templateMenuUp, setTemplateMenuUp,
  rowKey,
  onOpenBlockReport, onOpenCoachContext, onOpenImport, onStartFreestyle, onDownload,
  onCreateRoutine, onStartRoutine, onStartEditName, onSaveName, onCloneRoutine, onToggleArchive, onRequestDelete,
}) {
  return (
    <div className="space-y-5 animate-fade-in">

      {/* Bloque activo — compacto, solo si existe. Sin tarjeta si no hay bloque.
          Dos líneas a propósito: el conteo de sesiones (el dato más mirado) va en
          su propia línea, sin truncate, para que un nombre de bloque largo no se
          lo coma. Tocable → abre el mismo reporte de bloque de la pestaña Bloques. */}
      {activeBlocks.length > 0 && (
        <div className="space-y-1.5">
          {activeBlocks.map(block => {
            const loggedCount = history.filter(
              s => Array.isArray(s.blockIds) && s.blockIds.includes(block.id)
            ).length;
            const p = block.params || {};
            const faseStr = block.fase ? String(block.fase).replace(/_/g, ' ') : null;
            const paramsStr = (p.repsRange && p.rpeRange)
              ? `${p.repsRange[0]}-${p.repsRange[1]} reps @ RPE ${p.rpeRange[0]}-${p.rpeRange[1]}`
              : null;
            const sessionStr = `Sesión ${loggedCount}${block.sessionsTarget ? `/${block.sessionsTarget}` : ''}`;
            const parts = [sessionStr, faseStr, paramsStr].filter(Boolean);
            return (
              <button
                key={block.id}
                onClick={() => onOpenBlockReport(block)}
                className="w-full flex items-center gap-2 bg-slate-900/40 border border-slate-800 rounded-lg px-3 py-2.5 hover:bg-slate-900/70 active:scale-[0.99] transition text-left"
              >
                <BlockColorDot color={block.color} size={9} className="shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-white truncate">{block.name}</div>
                  <div className="text-[11px] text-slate-400">{parts.join(' · ')}</div>
                </div>
                <ChevronRight size={16} className="text-slate-600 shrink-0" />
              </button>
            );
          })}
        </div>
      )}

      {/* Ciclo con el Coach — pedido → import, como una secuencia */}
      <div className="bg-slate-900/60 border border-slate-700 rounded-2xl overflow-hidden shadow-md">
        <div className="px-4 pt-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Ciclo con el Coach
        </div>
        <button
          onClick={() => onOpenCoachContext()}
          className="w-full flex items-center gap-3 px-4 py-5 hover:bg-slate-800/60 active:scale-[0.99] transition text-left"
        >
          <div className="w-8 h-8 rounded-full bg-sky-500/15 border border-sky-500/40 flex items-center justify-center text-sky-400 font-bold text-sm shrink-0">1</div>
          <ClipboardList size={24} className="text-sky-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-white">Contexto para el Coach</div>
            <div className="text-[11px] text-slate-500">Pide la próxima rutina</div>
          </div>
          <ChevronRight size={18} className="text-slate-600 shrink-0" />
        </button>

        <div className="flex justify-center border-t border-slate-800/60 py-1 bg-slate-950/30">
          <ChevronDown size={14} className="text-slate-700" />
        </div>

        <button
          onClick={() => onOpenImport()}
          className="w-full flex items-center gap-3 px-4 py-5 hover:bg-slate-800/60 active:scale-[0.99] transition border-t border-slate-800/60 text-left"
        >
          <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-sm shrink-0">2</div>
          <FileText size={24} className="text-emerald-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-white">Importar rutina del Coach</div>
            <div className="text-[11px] text-slate-500">Pega la rutina y empieza</div>
          </div>
          <ChevronRight size={18} className="text-slate-600 shrink-0" />
        </button>
      </div>

      {/* Entrenamiento Libre — sigue siendo un tap directo, sin pantalla intermedia */}
      <button
        onClick={onStartFreestyle}
        className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 hover:border-accent-500 transition w-full"
      >
        <Activity size={20} className="text-accent-500 shrink-0" />
        <span className="text-sm font-bold text-white">Entrenamiento Libre</span>
        <ChevronRight size={16} className="text-slate-500 ml-auto shrink-0" />
      </button>

      {/* Última sesión — descriptivo: qué pasó, no qué toca */}
      {history.length > 0 && (() => {
        const last = history[0];
        const setsCount = countSessionSets(last);
        const metaParts = [
          formatRelativeTime(last.completedAt),
          last.durationSec > 0 ? `${Math.round(last.durationSec / 60)} min` : null,
          setsCount > 0 ? plural(setsCount, 'serie') : null,
        ].filter(Boolean);
        return (
          <div className="bg-slate-900/40 border border-slate-800 rounded-lg px-4 py-3">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Última sesión</div>
            <div className="text-sm font-bold text-white truncate">{last.name || 'Sin nombre'}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{metaParts.join(' · ')}</div>
          </div>
        );
      })()}

      {/* Sesiones por tipo — derivado, tipos dinámicos, solo si hay bloque activo con sesiones */}
      {activeBlocks.map(block => {
        const breakdown = getSessionTypeBreakdown(block.id, history);
        if (breakdown.length === 0) return null;
        return (
          <div key={block.id} className="bg-slate-900/40 border border-slate-800 rounded-lg px-4 py-3">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">
              Sesiones por tipo{activeBlocks.length > 1 ? ` — ${block.name}` : ''}
            </div>
            <div className="text-xs text-slate-300">
              {breakdown.map(t => `${t.label} ${t.count}`).join(' · ')}
            </div>
          </div>
        );
      })}

      {/* Plantillas — acordeón cerrado por defecto */}
      <TemplatesAccordion
        activeRoutines={activeRoutines} archivedRoutines={archivedRoutines}
        templatesExpanded={templatesExpanded} setTemplatesExpanded={setTemplatesExpanded}
        showArchivedTemplates={showArchivedTemplates} setShowArchivedTemplates={setShowArchivedTemplates}
        editingTemplateId={editingTemplateId} setEditingTemplateId={setEditingTemplateId}
        editingTemplateName={editingTemplateName} setEditingTemplateName={setEditingTemplateName}
        templateMenuUp={templateMenuUp} setTemplateMenuUp={setTemplateMenuUp}
        rowKey={rowKey}
        onOpenImport={onOpenImport} onCreateRoutine={onCreateRoutine} onStartRoutine={onStartRoutine}
        onStartEditName={onStartEditName} onSaveName={onSaveName} onCloneRoutine={onCloneRoutine}
        onToggleArchive={onToggleArchive} onRequestDelete={onRequestDelete}
      />

      <div className="flex justify-center pt-4">
        <button onClick={onDownload} className="text-xs text-slate-500 flex items-center gap-2 hover:text-white transition"><Download size={14} /> Respaldo completo (JSON)</button>
      </div>
    </div>
  );
}
