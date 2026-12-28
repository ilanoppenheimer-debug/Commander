import { useLayoutEffect } from 'react';
import { TrendingUp } from 'lucide-react';
import { SIN_FILTROS } from '../utils/historyView';
import { avisarToqueDeBarra } from '../utils/toqueDeBarra';

// Barra del «Diseño nuevo» (docs/design/zona11-bloques/PLAN.md §1): Ahora · Historial · (centro) · Progreso · Calculadora.
// Progreso no es una pestaña guardada: es `history` con el modo `stats`, y Historial es `history` con `log`. Bloques ya no
// está en la barra; si quedó guardado, se muestra «Ahora». Con el diseño viejo todo pasa tal cual.
export function useBarraNueva({ nuevo, cargando, tabs, activeTab, setActiveTab, historyMode, setHistoryMode, irA, setHistoryFiltros, setHistorySearch }) {
  // Espera a que carguen los ajustes: antes de eso el cambio no se guardaría.
  useLayoutEffect(() => { if (!cargando && nuevo && activeTab === 'blocks') setActiveTab('routines'); }, [cargando, nuevo, activeTab]);

  if (!nuevo) return { tabs, activa: activeTab, ir: irA, irHistorial: () => setActiveTab('history') };

  const [ahora, historial, , calculadora] = tabs;
  return {
    tabs: [ahora, historial, { id: 'progreso', label: 'Progreso', icon: TrendingUp }, calculadora],
    activa: activeTab === 'history' && historyMode === 'stats' ? 'progreso' : activeTab,
    ir: (id) => {
      avisarToqueDeBarra();
      if (id === 'history' || id === 'progreso') { setHistoryMode(id === 'progreso' ? 'stats' : 'log'); irA('history'); return; }
      irA(id);
    },
    irHistorial: () => { setHistoryMode('log'); setActiveTab('history'); },
    // «Ver sus sesiones» desde «Ahora»: Historial, sin búsqueda ni otros filtros.
    verSesiones: (id) => { setHistorySearch(''); setHistoryFiltros({ ...SIN_FILTROS, block: id }); setHistoryMode('log'); irA('history'); },
  };
}
