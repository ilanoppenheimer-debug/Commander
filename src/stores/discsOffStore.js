// Discos apagados en el panel de discos del teclado (zona 2, decisión 7): «este no está libre en el gym». Solo en memoria y por sesión: no toca Equipo ni Dexie.
// Vive fuera de la vista porque la vista se desmonta al cambiar de pestaña.
import { create } from 'zustand';

export const useDiscsOffStore = create((set) => ({
  sessionId: null,
  off: {}, // { kg: [25], lb: [] }
  toggle: (sessionId, unit, plate) => set((s) => {
    const off = s.sessionId === sessionId ? s.off : {};
    const list = off[unit] ?? [];
    return { sessionId, off: { ...off, [unit]: list.includes(plate) ? list.filter((p) => p !== plate) : [...list, plate] } };
  }),
}));

const NONE = [];
export const offOf = (state, sessionId, unit) => (state.sessionId === sessionId ? state.off[unit] ?? NONE : NONE);
