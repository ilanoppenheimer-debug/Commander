import { useEffect } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import StrengthCalculator from '../StrengthCalculator';
import { Cargar } from './Cargar';
import { Sumar } from './Sumar';

const PESTANAS = [['cargar', 'Cargar'], ['sumar', 'Sumar'], ['fuerza', 'Fuerza']];

// «Diseño nuevo», Zona 10 (docs/design/zona10-calculadora/PLAN.md): Cargar · Sumar · Fuerza. Fuerza es, por ahora, la calculadora de 1RM de siempre.
export default function CalculadoraNew({ history, barUnit, barWeight, inventory, globalIncrementOverrides }) {
  const tab = useCalculatorStore((s) => s.tab);
  const usar = useCalculatorStore((s) => s.usar);
  const revisar = useCalculatorStore((s) => s.revisar);
  useEffect(() => {
    revisar();
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [revisar]);

  return (
    <div data-testid="calculadora-nueva" className={`${tab === 'fuerza' ? '' : 'h-[calc(100dvh-7.25rem-env(safe-area-inset-bottom,0px))] '}flex flex-col gap-1.5 px-4 pt-[calc(env(safe-area-inset-top,0px)+8px)] max-w-md mx-auto text-ic-text [@media(max-height:700px)]:gap-1 [@media(max-height:700px)]:pt-[calc(env(safe-area-inset-top,0px)+4px)]`}>
      <div role="tablist" aria-label="Calculadora" className="grid grid-cols-3 gap-1.5">
        {PESTANAS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => usar({ tab: id })} className={`h-11 rounded-[14px] text-sm font-semibold ${tab === id ? 'bg-ic-text text-ic-bg' : 'bg-ic-surface text-ic-muted'}`}>{label}</button>
        ))}
      </div>
      {tab === 'cargar' && <Cargar inventory={inventory} barWeight={barWeight} barUnit={barUnit} globalIncrementOverrides={globalIncrementOverrides} />}
      {tab === 'sumar' && <Sumar barWeight={barWeight} barUnit={barUnit} />}
      {tab === 'fuerza' && <div className="-mx-4"><StrengthCalculator history={history} barUnit={barUnit} /></div>}
    </div>
  );
}
