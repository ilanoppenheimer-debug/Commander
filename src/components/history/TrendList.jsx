import { ChevronLeft } from 'lucide-react';
import { getExerciseDetails } from '../../features/exerciseMeta.jsx';
import { trendEntries, REFERENCE_LABEL } from '../../utils/trendData';
import { plural } from '../../utils/plural';

// Las tendencias por ejercicio, tal cual estaban en HistoryTab: las usan el diseño viejo («Tendencias») y el nuevo («Progreso»).
export default function TrendList({ history, onOpenTrend }) {
  return (
    history.length === 0 ? (
          <div className="md:max-w-md md:mx-auto text-center py-16 text-slate-500 text-sm">
            Faltan sesiones para ver tendencias.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {(() => {
              const entries = trendEntries(history);
              if (entries.length === 0) return <div className="col-span-full text-center py-10 text-slate-500 text-sm">Sin 1RM aún. Solo cuentan ejercicios con carga (no peso corporal ni por tiempo).</div>;
              return entries.map((entry) => {
                const { name, label, kind, count } = entry;
                const details = getExerciseDetails(name);
                return (
                  <div key={entry.key} onClick={() => { onOpenTrend(name, entry.equipment); }} className="flex justify-between items-center bg-slate-800 p-3 rounded-xl border border-slate-700 cursor-pointer hover:border-purple-500 hover:bg-slate-750 transition group">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg border ${details.bg} ${details.border} ${details.color}`}>{details.icon}</div>
                      <div>
                        <span className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors">{label}</span>
                        {kind === 'reference' && <span className="block text-[10px] text-slate-500">{REFERENCE_LABEL}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-purple-400 font-bold bg-purple-900/20 border border-purple-500/20 px-2 py-1 rounded-lg">{plural(count, 'sesión')}</span>
                      <ChevronLeft size={16} className="text-slate-500 rotate-180 group-hover:text-purple-400" />
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )
  );
}
