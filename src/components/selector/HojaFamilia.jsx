import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Search, Check, Plus } from 'lucide-react';
import { Musculo } from '../icons/Musculo';
import { useAtras } from '../../utils/atras';
import { plural } from '../../utils/plural';
import { normalizeExerciseName } from '../../utils/exerciseName';
import { grupoDelSelector } from '../../utils/selectorEjercicios';

// La hoja Familia del formulario: «Ninguna», la elegida y el resto. `familias`: [{ name, count, group }]; `elegida`: su nombre o null.
// Va dentro del formulario, que ya ocupa solo lo visible sobre el teclado. onElegir(nombre | null, evento).
function Fila({ dibujo, nombre, detalle, elegida = false, onClick }) {
  return (
    <button type="button" aria-pressed={elegida} onClick={onClick} data-testid="opcion-familia" className="w-full min-h-[60px] py-1.5 flex items-center gap-[13px] border-b border-ic-line text-left">
      <span className="h-12 w-12 shrink-0 rounded-[14px] bg-ic-bg flex items-center justify-center">{dibujo}</span>
      <span className="flex-1 min-w-0">
        <span className="block break-words text-[17px] leading-snug font-medium">{nombre}</span>
        {detalle && <span className="block text-[13px] text-ic-muted">{detalle}</span>}
      </span>
      {elegida && <Check size={22} strokeWidth={3} aria-hidden="true" className="shrink-0" />}
    </button>
  );
}

export default function HojaFamilia({ familias, elegida, conNinguna, onElegir, onClose }) {
  const [texto, setTexto] = useState('');
  const hoja = useRef(null);
  useAtras(onClose, { capa: 201 });
  useEffect(() => { hoja.current?.focus({ preventScroll: true }); }, []);

  const q = normalizeExerciseName(texto);
  const es = (f, k) => normalizeExerciseName(f) === k;
  const orden = useMemo(() => {
    const k = elegida === null ? null : normalizeExerciseName(elegida);
    return k === null ? familias : [...familias.filter((f) => es(f.name, k)), ...familias.filter((f) => !es(f.name, k))];
  }, [familias, elegida]);
  const lista = q ? orden.filter((f) => normalizeExerciseName(f.name).includes(q)) : orden;
  const nueva = q && !familias.some((f) => es(f.name, q)) ? texto.trim() : null;

  return (
    <div className="absolute inset-0 flex flex-col justify-end">
      <div data-testid="velo-familia" aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div ref={hoja} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Familia" className="relative mx-auto w-full max-w-[480px] h-[80%] min-h-[min(100%,340px)] flex flex-col rounded-t-[28px] bg-ic-surface pt-3.5 outline-none">
        <div className="shrink-0 px-[18px] pb-2">
          <div className="h-11 flex items-center">
            <h2 className="flex-1 font-cond font-extrabold text-[32px] leading-none">FAMILIA</h2>
            <button type="button" onClick={onClose} aria-label="Cerrar familia" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted"><X size={24} /></button>
          </div>
          <label className="mt-2 h-[50px] flex items-center gap-2.5 rounded-2xl bg-ic-bg px-4 text-ic-muted focus-within:outline focus-within:outline-2 focus-within:outline-ic-text">
            <Search size={20} strokeWidth={2.4} aria-hidden="true" className="shrink-0" />
            <input
              type="text" aria-label="Buscar familia" placeholder="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
              className="flex-1 min-w-0 h-full bg-transparent text-[17px] text-ic-text placeholder:text-ic-muted outline-none"
            />
          </label>
        </div>
        <div key={q} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-[18px]" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}>
          {conNinguna && !q && <Fila dibujo={<Musculo grupo="sin-grupo" />} nombre="Ninguna" detalle="Va solo en la lista" elegida={elegida === null} onClick={(e) => onElegir(null, e)} />}
          {lista.map((f) => (
            <Fila key={f.name} dibujo={<Musculo grupo={grupoDelSelector(f.group)} />} nombre={f.name} detalle={f.count ? plural(f.count, 'variante') : null} elegida={elegida !== null && es(f.name, normalizeExerciseName(elegida))} onClick={(e) => onElegir(f.name, e)} />
          ))}
          {nueva && (
            <button type="button" onClick={(e) => onElegir(nueva, e)} className="mt-4 w-full min-h-[56px] rounded-2xl border-[1.5px] border-ic-line px-4 py-2 flex items-center justify-center gap-1.5 text-base font-semibold">
              <Plus size={18} strokeWidth={2.6} aria-hidden="true" className="shrink-0" /><span className="min-w-0 break-words">{`Nueva familia «${nueva}»`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
