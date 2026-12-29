import { useEffect, useState } from 'react';
import { db } from '../db/database';
import { useDesignStore, disenoGuardado } from '../stores/designStore';

// Qué diseño va, leído antes que las migraciones: la pantalla de carga no puede mostrar el otro. Solo lee.
// Devuelve false mientras no se sabe.
export function useDisenoAlAbrir() {
  const [leido, setLeido] = useState(false);
  useEffect(() => {
    db.settings.get('newDesign')
      .then((r) => useDesignStore.getState().setNewDesign(disenoGuardado(r?.value)))
      .catch(() => {}) // useStartupLoad vuelve a leerlo
      .finally(() => setLeido(true));
  }, []);
  return leido;
}
