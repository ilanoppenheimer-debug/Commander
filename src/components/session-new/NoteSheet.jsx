import { useRef } from 'react';
import { X } from 'lucide-react';
import { Sheet } from './Sheet';
import { useTeclado } from './useTeclado';
import { useNota, QUICK_TEMPLATES, NOTA_MAX } from '../session/useNota';
import { Principal } from '../ajustes/piezas';

// «PR personal» sale: la app ya detecta las marcas. El texto que escribe cada botón es el de siempre.
const RAPIDAS = QUICK_TEMPLATES.filter((t) => t.label !== 'PR personal').map((t) => (t.text.startsWith('Se sintió muy fácil') ? { ...t, label: 'Fácil' } : t));
const CONTADOR_DESDE = 400;

// La nota en «Diseño nuevo»: hoja desde abajo. Tocar fuera, ✕ y «atrás» preguntan si la nota cambió.
export function NoteSheet({ onClose, initialText, onSave, sobre }) {
  const nota = useNota({ open: true, initialText, onClose, onSave });
  const tapado = useTeclado();
  // Con la pregunta a la vista, Escape es de la pregunta: la hoja no la vuelve a abrir.
  const preguntando = useRef(false);
  const salir = async () => {
    if (preguntando.current) return;
    preguntando.current = true;
    await nota.cerrarPreguntando();
    setTimeout(() => { preguntando.current = false; }, 0);
  };
  return (
    <Sheet label="Nota" onClose={salir} capa="z-[50]" abajo={tapado}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-ic-muted">Nota</p>
          <p className="truncate font-cond font-extrabold text-[28px] leading-tight uppercase">{sobre}</p>
        </div>
        <button type="button" onClick={salir} aria-label="Cerrar" className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-ic-muted"><X size={22} /></button>
      </div>
      <textarea
        value={nota.text} onChange={(e) => nota.escribir(e.target.value)} autoFocus aria-label="Nota"
        placeholder="Notas, observaciones, sensaciones..."
        className="mt-2 block h-28 w-full resize-none rounded-2xl bg-ic-bg px-4 py-3 text-base text-ic-text placeholder:text-ic-faint outline-none"
      />
      {nota.text.length >= CONTADOR_DESDE && <p className="pt-1 text-right text-[13px] text-ic-muted">{nota.text.length}/{NOTA_MAX}</p>}
      <div className="flex flex-wrap gap-2 pt-3">
        {RAPIDAS.map((t) => (
          <button key={t.label} type="button" onClick={() => nota.agregar(t.text)} className="min-h-[44px] rounded-full border-[1.5px] border-ic-line px-4 text-sm text-ic-text">{t.label}</button>
        ))}
      </div>
      <div className="sticky bottom-0 bg-ic-surface pt-3">
        <Principal onClick={nota.guardar}>GUARDAR</Principal>
      </div>
    </Sheet>
  );
}
