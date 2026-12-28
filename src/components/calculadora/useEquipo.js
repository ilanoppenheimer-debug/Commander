import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import { DEFAULT_INVENTORY_STATE } from '../../constants/gymConstants';

// Lo de Equipo, SOLO LECTURA, para quien está lejos de App (Cargar abierto encima de Progreso). App guarda cada cambio en `settings`.
export const useEquipo = () => useLiveQuery(async () => {
  const [barWeight, inventory, saltos] = (await db.settings.bulkGet(['barWeight', 'inventory', 'globalIncrementOverrides'])).map((r) => r?.value);
  return {
    barWeight: barWeight ?? 20,
    inventory: { kg: { ...DEFAULT_INVENTORY_STATE.kg, ...inventory?.kg }, lb: { ...DEFAULT_INVENTORY_STATE.lb, ...inventory?.lb } },
    globalIncrementOverrides: saltos ?? {},
  };
}, []);
