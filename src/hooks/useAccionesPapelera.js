import { useConfirm } from '../components/ui/ConfirmDialog';
import { restoreTrashItem, deleteTrashItem, emptyTrash } from '../db/trash';
import { restoredArchivedMessage } from '../utils/trash';
import { plural } from '../utils/plural.js';

// Restaurar, eliminar para siempre y vaciar la Papelera (los dos diseños).
export function useAccionesPapelera(showNotify, list) {
  const confirm = useConfirm();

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
      message: `"${it.name || 'Sin nombre'}" se elimina para siempre.`,
      confirmLabel: 'Eliminar para siempre', danger: true,
    });
    if (!ok) return;
    await deleteTrashItem(it.id);
    showNotify?.('Eliminado para siempre', 'success');
  };

  const empty = async () => {
    const ok = await confirm({
      title: '¿Vaciar la papelera?',
      message: `Se eliminan ${plural(list.length, 'elemento')} para siempre.`,
      items: list.map((it) => it.name || 'Sin nombre'),
      confirmLabel: 'Vaciar papelera', danger: true,
    });
    if (!ok) return;
    const n = await emptyTrash();
    showNotify?.(`Papelera vaciada (${n})`, 'success');
  };

  return { restore, remove, empty };
}
