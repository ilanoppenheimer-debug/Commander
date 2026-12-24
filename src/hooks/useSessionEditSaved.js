import { deshacerEdicion, subirRespaldoADrive } from '../services/sessionEditSave';
import { userMessage } from '../services/driveErrors';

const NO_DESHECHO = {
  gone: 'No se deshizo: la sesión ya no existe.',
  changed: 'No se deshizo: la sesión cambió después de guardar.',
};

// Lo que pasa después de guardar una edición (zona 6, H4): «Deshacer» por 10 s y, aparte, la subida a Drive.
export const useSessionEditSaved = ({ showNotify, setSession }) => {
  const deshacer = async (resultado) => {
    const r = await deshacerEdicion(resultado);
    if (!r.ok) { showNotify(NO_DESHECHO[r.reason] || 'No se pudo deshacer.', 'error'); return; }
    setSession((abierta) => (abierta?._id === r.fila._id ? r.fila : abierta)); // el detalle abierto vuelve a lo anterior
    showNotify('Edición deshecha', 'success');
  };
  return (resultado) => {
    showNotify('Cambios guardados', 'success', { duration: 10000, fijo: true, action: { label: 'Deshacer', onClick: () => deshacer(resultado) } });
    subirRespaldoADrive(resultado.respaldoId).then((error) => { if (error) showNotify(userMessage(error), 'info'); }).catch(() => {});
  };
};
