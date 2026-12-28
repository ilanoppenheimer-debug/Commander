import { useState } from 'react';
import { HojaDiscos } from '../calculadora/HojaDiscos';
import { useLimitarDisco } from '../calculadora/useLimitarDisco';

// Ajustes → Equipo con diseño nuevo (TECLADO.md §4): la misma hoja de la calculadora, sin cantidades ni contador. Solo cambia el disco que se toca.
export default function DiscosQueHay({ inventory, setInventory, barUnit }) {
  const [hoja, setHoja] = useState(false);
  const [unit, setUnit] = useState(barUnit === 'lb' ? 'lb' : 'kg');
  const { limites, limitar } = useLimitarDisco({ unit, capa: 210, activo: false });
  return (
    <section>
      <button type="button" onClick={() => setHoja(true)} className="w-full min-h-[52px] flex items-center justify-between p-4 bg-slate-800 rounded-xl border border-slate-700 text-left text-sm font-bold text-white">
        Discos que hay
      </button>
      {hoja && (
        <HojaDiscos capa="z-[210]" unit={unit} inventory={inventory} setInventory={setInventory} limites={limites}
          onUnidad={setUnit} onApagar={(p) => limitar(p, null)} onClose={() => setHoja(false)} />
      )}
    </section>
  );
}
