// @vitest-environment jsdom
// Zona 9, formulario: para cada caso, la metadata y la base quedan idénticas con el formulario viejo y con el nuevo.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import CreateExerciseModal from '../src/components/modals/CreateExerciseModal.jsx';
import FormularioEjercicio from '../src/components/selector/FormularioEjercicio.jsx';
import { useDesignStore } from '../src/stores/designStore.js';
import { CASOS, VIEJO, NUEVO, AHORA, META, correr } from './helpers/formularioCasos.js';

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); });
beforeEach(() => { vi.setSystemTime(AHORA); });
afterAll(() => { vi.useRealTimers(); useDesignStore.setState({ newDesign: false }); });

const SIN_ESCRIBIR = ['usar ese', 'tabla: guardar sin cambiar nada', 'renombrar y cancelar', 'sesión activa'];
describe('lo que se guarda es lo mismo', () => {
  it.each(CASOS)('%s', async (...caso) => {
    useDesignStore.setState({ newDesign: false }); const viejo = await correr(CreateExerciseModal, VIEJO, caso);
    useDesignStore.setState({ newDesign: true }); const nuevo = await correr(FormularioEjercicio, NUEVO, caso);
    expect(nuevo).toEqual(viejo);
    // Los casos hacen algo: escriben, salvo los que no deben.
    const escribe = JSON.stringify(viejo.metadata) !== JSON.stringify(META);
    expect(escribe).toBe(!SIN_ESCRIBIR.some((s) => caso[0].includes(s)));
  });
});

describe('renombrar', () => {
  const caso = (n) => CASOS.find((c) => c[0] === n);
  it('respalda antes y actualiza sesiones y plantillas', async () => {
    const q = await correr(FormularioEjercicio, NUEVO, caso('unir con otro propio'));
    expect(q.base.backups.map((b) => b.trigger)).toEqual(['pre-rename-exercise']);
    expect(JSON.stringify([q.base.history, q.base.routines])).not.toContain('Remo Inventado'); expect(q.base.customExercises).not.toContain('Remo Inventado');
  });
  it('al cancelar no queda nada escrito: ni lo editado, ni el músculo de su familia, ni respaldo', async () => {
    const q = await correr(FormularioEjercicio, NUEVO, caso('renombrar y cancelar'));
    expect(q.base.backups).toEqual([]); expect(q.base.customExercises).toContain('Zancada Inventada'); expect(q.entrega).toEqual([]);
    expect(q.metadata).toEqual(META);
  });
});
