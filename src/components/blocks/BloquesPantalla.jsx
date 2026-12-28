import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { agruparBloques, conteoCorto, fechasDeBloque, sesionesPorBloque } from '../../utils/bloquesVista';
import { shortBlockName } from '../routines/rutinasText';
import { Pantalla } from '../history/Pantalla';
import { BloqueHoja } from './BloqueHoja';
import { BloqueForm } from './BloqueForm';

// La lista de bloques, encima de Historial (docs/design/zona11-bloques/PLAN.md §3). Solo lee.
const rotulo = 'text-[11px] font-semibold tracking-[0.12em] uppercase text-ic-muted';

function Fila({ block, sesiones, grande, onOpen }) {
  const fechas = fechasDeBloque(block);
  return (
    <li className="border-b border-ic-line">
      <button type="button" onClick={() => onOpen(block.id)} data-testid="fila-bloque" className={`w-full ${grande ? 'min-h-[76px]' : 'min-h-[60px]'} py-2 flex items-center gap-3 text-left`}>
        <span className="h-3 w-3 shrink-0 rounded-[2px]" style={{ backgroundColor: block.color || '#475569' }} />
        <span className="min-w-0 flex-1">
          <span className={`block font-cond font-extrabold uppercase leading-tight break-words ${grande ? 'text-[30px]' : 'text-[22px]'}`}>{shortBlockName(block.name)}</span>
          {fechas && <span className="block text-[13px] text-ic-muted">{fechas}</span>}
        </span>
        <span className="shrink-0 whitespace-nowrap font-cond font-extrabold text-[15px] text-ic-muted">{conteoCorto(block, sesiones)}</span>
      </button>
    </li>
  );
}

export function BloquesPantalla({ blocksById, history, onClose, onVerSesiones }) {
  const [hoja, setHoja] = useState(null); // id del bloque
  const [archivados, setArchivados] = useState(false);
  const [creando, setCreando] = useState(false);
  const cuenta = useMemo(() => sesionesPorBloque(history), [history]);
  const grupos = useMemo(() => agruparBloques([...blocksById.values()], cuenta), [blocksById, cuenta]);
  const filas = (lista, grande) => <ul>{lista.map((b) => <Fila key={b.id} block={b} sesiones={cuenta.get(b.id) || 0} grande={grande} onOpen={setHoja} />)}</ul>;
  const seccion = (titulo, lista, grande = false) => lista.length > 0 && (
    <section aria-label={titulo}><h2 className={`${rotulo} mt-5`}>{titulo}</h2>{filas(lista, grande)}</section>
  );

  return (
    <>
      <Pantalla
        label="Bloques" testid="pantalla-bloques" onClose={onClose}
        accion={<button type="button" onClick={() => setCreando(true)} className="min-h-[44px] pl-3 text-[15px] font-semibold">+ Nuevo</button>}
      >
        <h1 className="font-cond font-extrabold text-[32px] leading-none uppercase">Bloques</h1>
        {blocksById.size === 0 && <p className="py-16 text-center text-sm text-ic-muted">Sin bloques</p>}
        {seccion('En curso', grupos.active, true)}
        {seccion('Pausados', grupos.paused)}
        {seccion('Borradores', grupos.draft)}
        {seccion('Anteriores', grupos.completed)}
        {grupos.archived.length > 0 && (
          <section aria-label="Archivados">
            <button type="button" aria-expanded={archivados} onClick={() => setArchivados((v) => !v)} className={`${rotulo} mt-3 min-h-[44px] flex items-center gap-1`}>
              Archivados {archivados ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {archivados && filas(grupos.archived)}
          </section>
        )}
        <div className="h-4" />
      </Pantalla>
      {creando && <BloqueForm onClose={() => setCreando(false)} />}
      {hoja && <BloqueHoja key={hoja} id={hoja} history={history} onClose={() => setHoja(null)} onVerSesiones={onVerSesiones} />}
    </>
  );
}
