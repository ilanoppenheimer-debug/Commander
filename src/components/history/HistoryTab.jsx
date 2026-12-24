import React from 'react';
import { Clock, Download, Search } from 'lucide-react';
import SessionCard from './SessionCard';
import TrendList from './TrendList';
import { buildDisplayNameIndex } from '../../utils/exerciseName';
import { getSessionFase } from '../../utils/sessionFase';
import { filterAndSortHistory } from '../../utils/historyFilter';
import { plural } from '../../utils/plural';

// Pestaña "Historial": modo Sesiones (búsqueda, filtros, lista) y modo Tendencias. Sin estado propio: el modo, los filtros y
// las sesiones abiertas viven en App (sobreviven al cambio de pestaña); los modales de detalle, editor y tendencia también
// se montan en App, así que acá solo se avisa qué se abrió.
export default function HistoryTab({
  history,
  blocksById,
  barUnit,
  historyMode, setHistoryMode,
  historySearch, setHistorySearch,
  historyExFilter, setHistoryExFilter,
  historyPeriod, setHistoryPeriod,
  historySort, setHistorySort,
  onDownload,
  onOpenSettings,
  onStartTraining,
  onOpenSession,
  onEditSession,
  onOpenTrend,
}) {
  // ── Filter + sort pipeline (memoized via IIFE — fine for ~300 items) ──
  const filtered = filterAndSortHistory(history, {
    search: historySearch, exFilter: historyExFilter, period: historyPeriod, sort: historySort,
  });

  const allExNames = [...buildDisplayNameIndex(history).values()].sort();
  const hasFilters = historySearch || historyExFilter || historyPeriod !== 'all' || historySort !== 'newest';

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <h2 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2"><Clock className="text-sky-500"/> Historial</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-mono">{plural(history.length, 'sesión')}</span>
          <button onClick={onDownload} className="p-1.5 text-sky-400 hover:bg-slate-800 rounded transition" title="Descargar respaldo (JSON)"><Download size={14}/></button>
        </div>
      </div>

      {/* Mode toggle */}
      <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
        <button onClick={() => setHistoryMode('log')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors ${historyMode === 'log' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>Sesiones</button>
        <button onClick={() => setHistoryMode('stats')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors ${historyMode === 'stats' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>Tendencias</button>
      </div>

      {historyMode === 'log' ? (
        <>
          {/* Filters */}
          <div className="space-y-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar sesión..."
                value={historySearch}
                onChange={e => setHistorySearch(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-accent-500 placeholder-slate-600"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <select
                value={historyExFilter}
                onChange={e => setHistoryExFilter(e.target.value)}
                className="flex-1 min-w-[120px] bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent-500"
              >
                <option value="">Todos los ejercicios</option>
                {allExNames.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
              <select
                value={historyPeriod}
                onChange={e => setHistoryPeriod(e.target.value)}
                className="flex-1 min-w-[110px] bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent-500"
              >
                <option value="all">Todo el tiempo</option>
                <option value="week">Última semana</option>
                <option value="month">Último mes</option>
                <option value="3m">Últimos 3 meses</option>
                <option value="6m">Últimos 6 meses</option>
                <option value="year">Último año</option>
              </select>
              <select
                value={historySort}
                onChange={e => setHistorySort(e.target.value)}
                className="flex-1 min-w-[110px] bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent-500"
              >
                <option value="newest">Más reciente</option>
                <option value="oldest">Más antigua</option>
                <option value="volume">Mayor volumen</option>
              </select>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Mostrando {filtered.length} de {plural(history.length, 'sesión')}</span>
              {hasFilters && (
                <button
                  onClick={() => { setHistorySearch(''); setHistoryExFilter(''); setHistoryPeriod('all'); setHistorySort('newest'); }}
                  className="text-accent-400 hover:text-accent-300 transition"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            history.length === 0 ? (
              <div className="md:max-w-md md:mx-auto text-center py-16 space-y-4">
                <p className="text-slate-500 text-sm">Sin sesiones registradas.</p>
                <p className="text-slate-600 text-xs">Importa tu historial de Strong o inicia una sesión.</p>
                <div className="flex gap-3 justify-center">
                  <button onClick={() => { onOpenSettings(); }} className="px-4 py-2 bg-slate-800 border border-slate-600 text-slate-300 text-sm font-bold rounded-xl hover:bg-slate-700 transition">Importar Strong</button>
                  <button onClick={() => { onStartTraining(); }} className="px-4 py-2 bg-accent-600 text-black text-sm font-bold rounded-xl hover:bg-accent-500 transition">Iniciar</button>
                </div>
              </div>
            ) : (
              <div className="md:max-w-md md:mx-auto text-center py-10 text-slate-500 text-sm">
                Sin resultados para los filtros aplicados.
              </div>
            )
          ) : (
            <div className="space-y-2">
              {filtered.map(h => (
                <SessionCard
                  key={h.historyId || h._id}
                  session={h}
                  fase={getSessionFase(h, blocksById)}
                  barUnit={barUnit}
                  onClick={onOpenSession}
                  onEdit={onEditSession}
                  onDelete={(s) => onOpenSession(s)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <TrendList history={history} onOpenTrend={onOpenTrend} />
      )}
    </div>
  );
}
