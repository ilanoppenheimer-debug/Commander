import { create } from 'zustand';

// ¿Por qué este ajuste vive en un store y los demás en useState de App?
// Porque el interruptor «Diseño nuevo» se lee desde CUALQUIER zona rediseñada (a cualquier profundidad) sin perforar props.
// Los demás ajustes siguen en App y bajan por props: en este PR no se mueve nada más a un store.
// La persistencia (Dexie settings, clave `newDesign`) la hacen useStartupLoad y useSettingsPersistence, igual que accent/barUnit.
// Es el diseño oficial: sin valor guardado queda encendido. Solo un `false` guardado deja el anterior.
export const disenoGuardado = (valor) => valor !== false;

export const useDesignStore = create((put) => ({
  newDesign: true,
  setNewDesign: (v) => put({ newDesign: !!v }),
}));
