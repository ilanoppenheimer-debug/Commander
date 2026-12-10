// @vitest-environment jsdom
// Regresión del fallo intermitente de CI en app.smoke ("Unable to find role button /Finalizar sesión/"): el debounce de
// 500 ms de sessionStore vive en un temporizador de módulo. Un test que termina con una escritura pendiente (p. ej. el
// borrado de finishSession) la dispara DURANTE el test siguiente y le borra la sesión activa recién guardada.
// tests/setup.js descarta la pendiente al terminar cada test; el segundo test depende de eso.
import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';

describe('aislamiento de la escritura diferida de la sesión activa', () => {
  it('(A) deja una escritura pendiente: finishSession programa el borrado a 500 ms', async () => {
    const { useSessionStore } = await import('../src/stores/sessionStore.js');
    useSessionStore.getState().finishSession();
  });
  it('(B) la sesión activa que guarda este test sobrevive a lo que dejó el anterior', async () => {
    const { setSetting, getSetting } = await import('../src/db/repository.js');
    await setSetting('activeSession', { id: 'S', exercises: [] });
    await new Promise((r) => setTimeout(r, 700)); // más que el debounce: si quedó algo pendiente, ya disparó
    expect(await getSetting('activeSession')).toEqual({ id: 'S', exercises: [] });
  });
});
