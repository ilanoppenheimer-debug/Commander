// Estado de la Calculadora (Zona 10): SOLO en memoria. No toca Equipo, Ajustes, Dexie ni localStorage.
// Vive fuera de la vista porque la vista se desmonta al cambiar de pestaña. `null` en unidad o barra = lo de Equipo.
import { create } from 'zustand';

export const SIN_USO_MS = 6 * 60 * 60 * 1000;
const SIN_LIMITES = { kg: {}, lb: {} };

export const calculatorInitial = () => ({
  tab: 'cargar',
  peso: '100',
  unit: null,
  barra: null, // { valor: '30', unit: 'kg' }
  limites: SIN_LIMITES, // { kg: { 25: 1 } }: máximo por lado
  usadaEn: 0,
  puestos: [], // Sumar: [{ id, weight, unit }]
  unidadDiscos: null,
  fuerza: { kg: '', reps: '', rpe: '' }, // la serie escrita en Fuerza
  medios: false, // @7,5 · @8,5 · @9,5
});

export const useCalculatorStore = create((set) => ({
  ...calculatorInitial(),
  // Cada toque: guarda el cambio y anota que se usó. No revisa los límites.
  usar: (cambio) => set((s) => ({ ...(typeof cambio === 'function' ? cambio(s) : cambio), usadaEn: Date.now() })),
  // Al abrir la pantalla y al volver a la app: pasadas 6 horas sin usarla, los límites se borran.
  revisar: () => set((s) => ({ limites: s.usadaEn && Date.now() - s.usadaEn >= SIN_USO_MS ? SIN_LIMITES : s.limites, usadaEn: Date.now() })),
}));
