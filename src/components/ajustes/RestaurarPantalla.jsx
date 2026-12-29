import { useEffect, useRef, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Pantalla } from '../history/Pantalla';
import Modal from '../ui/Modal';
import { useRestaurar } from '../../hooks/useRestaurar';
import { listBackups } from '../../services/googleDriveService';
import { listAutoBackups, downloadAutoBackupAsFile } from '../../services/backupService';
import { userMessage } from '../../services/driveErrors';
import { autoBackupLabel } from '../../utils/backupLabels';
import { useAtras } from '../../utils/atras';
import { Comparacion } from './Comparacion';
import { Segmentos, Principal } from './piezas';
import { cuandoEnLista } from './fechas';

const ORIGENES = [{ id: 'drive', label: 'Drive' }, { id: 'telefono', label: 'Este teléfono' }, { id: 'archivo', label: 'Archivo' }];
const FILA = 'min-h-[60px] min-w-0 flex-1 text-left font-cond font-extrabold text-2xl disabled:opacity-40';
const vacio = (t) => <p className="py-10 text-center text-sm text-ic-muted">{t}</p>;

export default function RestaurarPantalla({ drive, showNotify, onClose }) {
  const [origen, setOrigen] = useState('drive');
  const [lista, setLista] = useState(null); // Drive
  const [error, setError] = useState(null);
  const [todos, setTodos] = useState(false);
  const [autos, setAutos] = useState([]);
  const entrada = useRef(null);
  const estado = drive.estado?.state;
  const { restaurando, escribiendo, desdeDrive, desdeArchivo, desdeAutomatico } = useRestaurar({
    showNotify, contenido: (datos) => <Comparacion {...datos} />, alFallar: () => { drive.cargar(); return leerAutos(); },
  });
  useAtras(() => {}, { capa: 200, activo: !!restaurando }); // restaurando, «atrás» no hace nada

  const leerAutos = () => listAutoBackups().then((l) => setAutos(Array.isArray(l) ? l : [])).catch(() => {});
  useEffect(() => { leerAutos(); }, []);
  useEffect(() => {
    if (estado !== 'connected') { setLista(null); return; }
    listBackups().then((l) => { setLista(l); setError(null); })
      .catch((e) => { setLista([]); setError(userMessage(e)); drive.cargar(); }); // un 401 deja el estado en «vencida»
  }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps

  const conectar = (texto) => (
    <div className="pt-8">
      <Principal onClick={drive.conectar} disabled={drive.fase !== 'quieto' || !import.meta.env.VITE_GOOGLE_CLIENT_ID}>{drive.fase === 'conectando' ? 'CONECTANDO…' : texto}</Principal>
    </div>
  );

  return (
    <Pantalla label="Restaurar" titulo="Restaurar" capa="z-[81]" testid="restaurar" onClose={onClose}>
      <div className="pt-3"><Segmentos label="De dónde restaurar" opciones={ORIGENES} valor={origen} onCambiar={setOrigen} /></div>

      {origen === 'drive' && estado === 'disconnected' && conectar('CONECTAR DRIVE')}
      {origen === 'drive' && estado === 'expired' && conectar('RECONECTAR DRIVE')}
      {origen === 'drive' && estado === 'connected' && (
        <>
          {error && <p className="pt-4 text-sm text-[#F87171]">No se pudieron leer tus respaldos de Drive: {error}</p>}
          {!lista && vacio('Cargando…')}
          {lista && !lista.length && !error && vacio('Aún no hay respaldos en Drive.')}
          <ul data-testid="drive-backups">
            {(lista || []).slice(0, todos ? undefined : 5).map((f) => (
              <li key={f.id} className="flex items-center border-b border-ic-line">
                <button type="button" className={FILA} disabled={!!restaurando} onClick={() => desdeDrive(f.id)}>{cuandoEnLista(f.createdTime)}</button>
                {restaurando === f.id && <Loader2 size={18} className="animate-spin" />}
              </li>
            ))}
          </ul>
          {lista?.length > 5 && <button type="button" onClick={() => setTodos((v) => !v)} className="h-12 w-full text-[15px] font-semibold">{todos ? 'Ver menos' : `Ver todos (${lista.length})`}</button>}
        </>
      )}

      {origen === 'telefono' && (
        <>
          {!autos.length && vacio('Aún no hay.')}
          <ul data-testid="auto-backups">
            {autos.map((b) => (
              <li key={b.id} className="flex items-center gap-2 border-b border-ic-line">
                <button type="button" className={`${FILA} py-2`} disabled={!!restaurando} onClick={() => desdeAutomatico(b)}>
                  <span className="block">{cuandoEnLista(b.createdAt)}</span>
                  <span className="block font-sans text-[13px] font-normal text-ic-muted">{autoBackupLabel(b.trigger)}</span>
                </button>
                <button type="button" aria-label="Descargar" onClick={() => downloadAutoBackupAsFile(b)} className="flex h-11 w-11 shrink-0 items-center justify-center text-ic-muted"><Download size={20} /></button>
              </li>
            ))}
          </ul>
        </>
      )}

      {origen === 'archivo' && (
        <div className="pt-8">
          <Principal onClick={() => entrada.current?.click()} disabled={!!restaurando}>ELEGIR ARCHIVO</Principal>
          <input ref={entrada} type="file" accept=".json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) await desdeArchivo(f); e.target.value = ''; }} />
        </div>
      )}

      {escribiendo && (
        <Modal isOpen onClose={() => {}} atras={() => {}} closeOnBackdrop={false} closeOnEscape={false} capa="z-[230]" size="sm" align="center">
          <div role="status" data-testid="restaurando" className="flex items-center justify-center gap-3 rounded-2xl bg-ic-surface p-5 text-sm font-bold text-ic-text">
            <Loader2 size={18} className="animate-spin" /> Restaurando…
          </div>
        </Modal>
      )}
    </Pantalla>
  );
}
