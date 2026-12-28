import { useCalculatorStore } from '../../stores/calculatorStore';
import { Cargar } from './Cargar';
import { Sumar } from './Sumar';
import { Fuerza } from './Fuerza';
import { useRevisarLimites } from './useRevisarLimites';

const PESTANAS = [['cargar', 'Cargar'], ['sumar', 'Sumar'], ['fuerza', 'Fuerza']];

// «Diseño nuevo», Zona 10 (docs/design/zona10-calculadora/DISCOS.md): Cargar · Sumar · Fuerza. Fuerza: FUERZA.md.
export default function CalculadoraNew({ barUnit, barWeight, inventory, setInventory, globalIncrementOverrides }) {
  const tab = useCalculatorStore((s) => s.tab);
  const usar = useCalculatorStore((s) => s.usar);
  const fuerza = useCalculatorStore((s) => s.fuerza);
  const medios = useCalculatorStore((s) => s.medios);
  useRevisarLimites();
  const unit = barUnit === 'lb' ? 'lb' : 'kg';

  return (
    <div data-testid="calculadora-nueva" className={`h-[calc(100dvh-7.25rem-env(safe-area-inset-bottom,0px))] flex flex-col gap-1 px-4 pt-[calc(env(safe-area-inset-top,0px)+16px)] max-w-md mx-auto text-ic-text [@media(max-height:700px)]:pt-[calc(env(safe-area-inset-top,0px)+8px)]`}>
      <div role="tablist" aria-label="Calculadora" className="shrink-0 flex justify-center gap-6">
        {PESTANAS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => usar({ tab: id })} className={`h-11 min-w-11 px-1 text-[15px] font-semibold ${tab === id ? 'text-ic-text' : 'text-ic-muted'}`}>
            <span className={`block py-1.5 border-b-2 ${tab === id ? 'border-ic-text' : 'border-transparent'}`}>{label}</span>
          </button>
        ))}
      </div>
      {tab === 'cargar' && <Cargar inventory={inventory} setInventory={setInventory} barWeight={barWeight} barUnit={barUnit} globalIncrementOverrides={globalIncrementOverrides} />}
      {tab === 'sumar' && <Sumar inventory={inventory} barWeight={barWeight} barUnit={barUnit} />}
      {tab === 'fuerza' && (
        <Fuerza
          valores={fuerza} onValores={(v) => usar({ fuerza: v })} medios={medios} onMedios={() => usar({ medios: !medios })} unit={unit}
          onCarga={(w) => usar({ tab: 'cargar', peso: String(w), unit })}
        />
      )}
    </div>
  );
}
