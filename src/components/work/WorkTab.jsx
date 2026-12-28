import React from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../ErrorFallback';
import StrengthCalculator from '../StrengthCalculator';
import TargetCalculator from '../TargetCalculator';
import ReverseCalculator from '../ReverseCalculator';
import CalculadoraNew from '../calculadora/CalculadoraNew';
import { useNewDesign } from '../../hooks/useNewDesign';

// Pestaña "Fuerza" de la app: sub-pestañas Fuerza (Mis 1RM / Calculadora) y Placas (Cargar / Sumar).
// Sin estado propio: las sub-pestañas activas viven en App, así sobreviven al cambio de pestaña principal.
export default function WorkTab({ workSubTab, setWorkSubTab, platesSubTab, setPlatesSubTab, history, barUnit, barWeight, inventory, setInventory, globalIncrementOverrides }) {
  if (useNewDesign()) { // zona 10: otra pantalla; la de abajo queda como estaba
    return (
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <CalculadoraNew history={history} barUnit={barUnit} barWeight={barWeight} inventory={inventory} setInventory={setInventory} globalIncrementOverrides={globalIncrementOverrides} />
      </ErrorBoundary>
    );
  }
  return (
    <div className="animate-fade-in">
      {/* Fuerza / Placas sub-tabs */}
      <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-700 mb-4">
        {[{ id: 'strength', label: 'Fuerza' }, { id: 'plates', label: 'Placas' }].map(t => (
          <button key={t.id} onClick={() => setWorkSubTab(t.id)}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${workSubTab === t.id ? 'bg-accent-600 text-black shadow' : 'text-slate-400 hover:text-white'}`}
          >{t.label}</button>
        ))}
      </div>
      {workSubTab === 'strength' && (
        <ErrorBoundary FallbackComponent={ErrorFallback}>
          <StrengthCalculator history={history} barUnit={barUnit} />
        </ErrorBoundary>
      )}
      {workSubTab === 'plates' && (
        <ErrorBoundary FallbackComponent={ErrorFallback}>
          <div>
            <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-700 mb-4">
              {[{ id: 'target', label: 'Cargar' }, { id: 'reverse', label: 'Sumar' }].map(t => (
                <button key={t.id} onClick={() => setPlatesSubTab(t.id)}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${platesSubTab === t.id ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                >{t.label}</button>
              ))}
            </div>
            {platesSubTab === 'target'  && <TargetCalculator barWeight={barWeight} barUnit={barUnit} inventory={inventory} />}
            {platesSubTab === 'reverse' && <ReverseCalculator barWeight={barWeight} barUnit={barUnit} />}
          </div>
        </ErrorBoundary>
      )}
    </div>
  );
}
