import { Pantalla } from '../history/Pantalla';
import { useTrash } from '../../db/hooks';
import { useAccionesPapelera } from '../../hooks/useAccionesPapelera';
import { daysLeft, TRASH_DAYS } from '../../utils/trash';
import { plural } from '../../utils/plural.js';

const TIPO = { routine: 'Plantilla', block: 'Bloque', session: 'Sesión' };

// Restaurar a la vista; tocar la fila ofrece eliminar para siempre (con confirmación).
export default function PapeleraPantalla({ showNotify, onClose }) {
  const items = useTrash();
  const list = Array.isArray(items) ? items : [];
  const { restore, remove, empty } = useAccionesPapelera(showNotify, list);
  return (
    <Pantalla label="Papelera" titulo="Papelera" capa="z-[81]" testid="papelera" onClose={onClose}
      accion={list.length > 0 && <button type="button" onClick={empty} className="h-11 shrink-0 px-1 text-[15px] font-semibold text-ic-muted">Vaciar</button>}>
      <p className="pt-2 text-[13px] text-ic-muted">Lo que borras queda aquí {TRASH_DAYS} días.</p>
      {!list.length && <p className="py-10 text-center text-sm text-ic-muted">La papelera está vacía.</p>}
      <ul>
        {list.map((it) => (
          <li key={it.id} data-testid="trash-item" className="flex items-center gap-3 border-b border-ic-line">
            <button type="button" onClick={() => remove(it)} className="min-h-[60px] min-w-0 flex-1 py-2 text-left">
              <span className="block truncate font-cond font-extrabold text-2xl uppercase leading-tight">{it.name || 'Sin nombre'}</span>
              <span className="block text-[13px] text-ic-muted">{TIPO[it.kind] || 'Sesión'} · quedan {plural(daysLeft(it.deletedAt), 'día')}</span>
            </button>
            <button type="button" onClick={() => restore(it)} className="h-11 shrink-0 px-1 text-[15px] font-semibold">Restaurar</button>
          </li>
        ))}
      </ul>
    </Pantalla>
  );
}
