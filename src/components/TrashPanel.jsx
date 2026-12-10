import React from 'react';
import { Trash2, RotateCcw, Clock, FileText, ClipboardList, Layers } from 'lucide-react';
import { useTrash } from '../db/hooks';
import { restoreTrashItem, deleteTrashItem, emptyTrash } from '../db/trash';
import { daysLeft, restoredArchivedMessage, TRASH_DAYS } from '../utils/trash';
import { useConfirm } from './ui/ConfirmDialog';
import { fmtDate } from '../utils/dateFormat';

// Papelera (Ajustes → Datos): sesiones y plantillas borradas, restaurables durante 30 días. Mientras están acá no
// cuentan en historial, 1RM, CONTEXTO, reportes, conteos de bloque ni series por ejercicio.
const KIND_LABEL = { routine: 'Plantilla', block: 'Bloque', session: 'Sesión' };
const btn = 'min-h-[44px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95';

export default function TrashPanel({ showNotify }) {
  const confirm = useConfirm();
  const items = useTrash();
  const list = Array.isArray(items) ? items : [];

  const restore = async (it) => {
    const r = await restoreTrashItem(it.id);
    if (!r.ok) { showNotify?.('No se pudo restaurar', 'error'); return; }
    if (r.archivedReason) showNotify?.(restoredArchivedMessage(r.archivedReason), 'info');
    else if (r.kind === 'block') showNotify?.(r.idChanged ? 'Bloque restaurado como borrador (con id nuevo)' : 'Bloque restaurado como borrador', 'success');
    else showNotify?.(r.kind === 'routine' ? 'Plantilla restaurada' : 'Sesión restaurada', 'success');
  };

  const remove = async (it) => {
    const ok = await confirm({
      title: '¿Eliminar para siempre?',
      message: `"${it.name || 'Sin nombre'}" se elimina de verdad y no se puede recuperar.`,
      confirmLabel: 'Eliminar para siempre', danger: true,
    });
    if (!ok) return;
    await deleteTrashItem(it.id);
    showNotify?.('Eliminado para siempre', 'success');
  };

  const empty = async () => {
    const ok = await confirm({
      title: '¿Vaciar la papelera?',
      message: `Se eliminan para siempre ${list.length} elemento${list.length !== 1 ? 's' : ''}. No se puede deshacer.`,
      items: list.map((it) => it.name || 'Sin nombre'),
      confirmLabel: 'Vaciar papelera', danger: true,
    });
    if (!ok) return;
    const n = await emptyTrash();
    showNotify?.(`Papelera vaciada (${n})`, 'success');
  };

  return (
    <section data-testid="trash-panel" className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-white flex items-center gap-2"><Trash2 size={14} /> Papelera ({list.length})</h3>
        {list.length > 0 && (
          <button onClick={empty} className={`${btn} bg-red-900/30 hover:bg-red-900/50 text-red-300 border border-red-700/40`}>Vaciar papelera</button>
        )}
      </div>
      <p className="text-[11px] text-slate-500">Lo que borras (sesiones, plantillas y bloques) queda aquí {TRASH_DAYS} días y después se elimina. Mientras tanto no cuenta en el historial, el 1RM ni el CONTEXTO.</p>
      {list.length === 0 ? (
        <p className="text-sm text-slate-600 text-center py-2" data-testid="trash-empty">La papelera está vacía.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((it) => {
            const left = daysLeft(it.deletedAt);
            return (
              <li key={it.id} data-testid="trash-item" className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2 min-w-0">
                  {it.kind === 'routine' ? <ClipboardList size={14} className="text-slate-500 shrink-0" /> : it.kind === 'block' ? <Layers size={14} className="text-slate-500 shrink-0" /> : <FileText size={14} className="text-slate-500 shrink-0" />}
                  <span className="text-sm font-bold text-slate-200 truncate">{it.name || 'Sin nombre'}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 shrink-0">{KIND_LABEL[it.kind] || 'Sesión'}</span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1" data-testid="trash-days-left">
                  <Clock size={11} /> Quedan {left} día{left !== 1 ? 's' : ''} · borrada el {fmtDate(it.deletedAt)}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => restore(it)} className={`${btn} flex-1 bg-accent-600 hover:bg-accent-500 text-black`}><RotateCcw size={13} /> Restaurar</button>
                  <button onClick={() => remove(it)} className={`${btn} flex-1 bg-slate-800 hover:bg-slate-700 text-red-300 border border-slate-700`}>Eliminar para siempre</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
