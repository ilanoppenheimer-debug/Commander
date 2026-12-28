import { useEffect } from 'react';
import { useCalculatorStore } from '../../stores/calculatorStore';
import StrengthCalculator from '../StrengthCalculator';
import { Cargar } from './Cargar';
import { Sumar } from './Sumar';

const PESTANAS = [['cargar', 'Cargar'], ['sumar', 'Sumar'], ['fuerza', 'Fuerza']];

// «Diseño nuevo», Zona 10 (docs/design/zona10-calculadora/DISCOS.md): Cargar · Sumar · Fuerza. Fuerza es, por ahora, la calculadora de 1RM de siempre.
export default function CalculadoraNew({ history, barUnit, barWeight, inventory, setInventory, globalIncrementOverrides }) {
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
    <div data-testid="calculadora-nueva" className={`${tab === 'fuerza' ? '' : 'h-[calc(100dvh-7.25rem-env(safe-area-inset-bottom,0px))] '}flex flex-col gap-1 px-4 pt-[calc(env(safe-area-inset-top,0px)+16px)] max-w-md mx-auto text-ic-text [@media(max-height:700px)]:pt-[calc(env(safe-area-inset-top,0px)+8px)]`}>
      <div role="tablist" aria-label="Calculadora" className="shrink-0 flex justify-center gap-6">
        {PESTANAS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => usar({ tab: id })} className={`h-11 min-w-11 px-1 text-[15px] font-semibold ${tab === id ? 'text-ic-text' : 'text-ic-muted'}`}>
            <span className={`block py-1.5 border-b-2 ${tab === id ? 'border-ic-text' : 'border-transparent'}`}>{label}</span>
          </button>
        ))}
      </div>
      {tab === 'cargar' && <Cargar inventory={inventory} setInventory={setInventory} barWeight={barWeight} barUnit={barUnit} globalIncrementOverrides={globalIncrementOverrides} />}
      {tab === 'sumar' && <Sumar inventory={inventory} setInventory={setInventory} barWeight={barWeight} barUnit={barUnit} />}
      {tab === 'fuerza' && <div className="-mx-4"><StrengthCalculator history={history} barUnit={barUnit} /></div>}
    </div>
  );
}
