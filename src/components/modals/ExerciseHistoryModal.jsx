import React, { useState, useMemo } from "react";
import { X, BarChart2, Share2 } from "lucide-react";
import Modal from "../ui/Modal";
import { makeVariantMatcher } from "../../utils/exerciseVariant";
import { sendExerciseToCoach, SEND_TO_COACH_MESSAGES } from "../../utils/exerciseHistoryLines";
import { fmtDate } from '../../utils/dateFormat';
import { isUnsetRpe } from '../../utils/rpe';

// equipment (optional): variant to show; null/absent = by name only (all implements).
const ExerciseHistoryModal = ({ exName, equipment = null, label, history, onClose, barUnit, showNotify }) => {
  const [limit, setLimit] = useState(5);

  const pastPerformances = useMemo(() => {
    if (!Array.isArray(history)) return [];

    const matches = [];
    const isVariant = makeVariantMatcher(exName, equipment);

    history.forEach((session) => {
      if (!session) return;

      const exData = (session.exercises || []).find(
        (e) => e && isVariant(e)
      );

      if (exData && Array.isArray(exData.sets) && exData.sets.length > 0) {
        matches.push({
          date: session.completedAt || new Date().toISOString(),
          sessionName: session.name || "Sesión",
          sets: exData.sets,
        });
      }
    });

    return matches.slice(0, limit === "all" ? undefined : limit);
  }, [history, exName, equipment, limit]);

  // Always the last 6 appearances, regardless of the 5/10/todas selector: this text is
  // for the Coach, not for the screen.
  const handleSendToCoach = async () => {
    const result = await sendExerciseToCoach(exName, history, equipment);
    const msg = SEND_TO_COACH_MESSAGES[result];
    if (msg) showNotify?.(msg[0], msg[1]);
  };

  return (
    <Modal isOpen atras={onClose} onClose={onClose} size="2xl">
      <div className="bg-slate-900 w-full max-h-[85vh] min-h-[420px] rounded-t-2xl sm:rounded-2xl flex flex-col border border-slate-700 shadow-2xl">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-lg font-bold text-sky-400 flex items-center gap-2">
              <BarChart2 size={20} /> Comparativa
            </h2>
            <span className="text-xs text-white uppercase">{label || exName}</span>
          </div>
          <div className="flex items-center gap-2">
          <button
            onClick={handleSendToCoach}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 transition"
          >
            <Share2 size={14} /> Enviar al Coach
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X size={24} />
          </button>
          </div>
        </div>

        <div className="p-3 border-b border-slate-800 bg-slate-900/50 flex gap-2 overflow-x-auto shrink-0">
          {[5, 10, "all"].map((num) => (
            <button
              key={num}
              onClick={() => setLimit(num)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                limit === num
                  ? "bg-sky-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              {num === "all" ? "Todas" : `Últimas ${num}`}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {pastPerformances.length > 0 ? (
            pastPerformances.map((perf, idx) => (
              <div
                key={idx}
                className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden"
              >
                <div className="bg-slate-900/50 p-2 border-b border-slate-700 flex justify-between items-center">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest">
                    {perf.sessionName}
                  </span>
                  <span className="text-[10px] text-sky-400 font-mono bg-sky-900/20 px-2 py-0.5 rounded">
                    {fmtDate(perf.date)}
                  </span>
                </div>

                <div className="p-2 space-y-1">
                  {(perf.sets || []).map((s, i) => (
                    <div
                      key={i}
                      className="flex justify-between text-xs items-center px-2 py-1 rounded bg-slate-900/30"
                    >
                      <span className="text-slate-500 font-mono w-6">
                        {i + 1}.
                      </span>
                      <span className="font-bold text-accent-500">
                        {s?.weight > 0 ? `${s.weight}${barUnit}` : "-"}
                      </span>
                      <span className="text-white w-12 text-center">
                        {s?.reps > 0 ? `${s.reps} reps` : "-"}
                      </span>
                      <span className="text-slate-400 text-[10px] w-8 text-right">
                        {!isUnsetRpe(s?.rpe) ? `RPE ${s.rpe}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 text-slate-500 italic">
              No hay registros previos para este ejercicio.
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ExerciseHistoryModal;
