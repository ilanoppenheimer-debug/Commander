import { useState } from 'react';
import { Pantalla } from '../history/Pantalla';
import { Sheet } from '../session-new/Sheet';
import { HojaDiscos } from '../calculadora/HojaDiscos';
import { useLimitarDisco } from '../calculadora/useLimitarDisco';
import { useTrash } from '../../db/hooks';
import { downloadBackupAsFile } from '../../services/backupService';
import { normalizeBackgroundMode } from '../../features/restBackground';
import { useAtras } from '../../utils/atras';
import { fmtDateTime } from '../../utils/dateFormat';
import { useDrive } from './useDrive';
import RestaurarPantalla from './RestaurarPantalla';
import PapeleraPantalla from './PapeleraPantalla';
import MasPantalla from './MasPantalla';
import { Titulo, Fila, Segmentos, Principal, Secundario } from './piezas';
import { diasDeCalendario, fmtHora, hace } from './fechas';

const DESCANSO = [
  { id: 'music', label: 'Con música', hint: 'La música baja en el aviso y sigue. No bloquees la pantalla.' },
  { id: 'locked', label: 'Bloqueada', hint: 'Suena con el teléfono bloqueado. Corta la música.' },
];

function Respaldos({ drive, showNotify }) {
  const { estado, fase } = drive;
  const sinConectar = !estado || estado.state === 'disconnected';
  const ultimo = estado?.lastUploadAt;
  const grande = sinConectar ? 'Sin Drive' : ultimo ? hace(ultimo) : 'Sin respaldos';
  const detalle = sinConectar ? 'No conectado' : ultimo ? (diasDeCalendario(ultimo) <= 0 ? `Último en Drive, ${fmtHora(ultimo)}` : 'en Drive') : 'en Drive';
  const punto = sinConectar ? 'bg-ic-faint' : estado.needsAttention ? 'bg-int-yellow' : 'bg-int-green';
  const error = estado?.lastError;
  const descargar = async () => {
    try { showNotify?.(`Descargado: ${await downloadBackupAsFile()}`, 'success'); } catch (e) { showNotify?.('Error: ' + String(e), 'error'); }
  };
  return (
    <section aria-label="Respaldos">
      <Titulo>Respaldos</Titulo>
      <div className="flex items-baseline gap-3" data-testid="estado-drive">
        <p className="font-cond font-extrabold text-[44px] uppercase leading-none whitespace-nowrap">{estado ? grande : '…'}</p>
        <p className="min-w-0 flex-1 text-sm text-ic-muted">{estado ? detalle : ''}</p>
        <span aria-hidden="true" data-punto={punto.slice(3)} className={`h-2.5 w-2.5 shrink-0 self-center rounded-full ${punto}`} />
      </div>
      <div className="pt-3">
        {sinConectar ? (
          <Principal onClick={drive.conectar} disabled={fase !== 'quieto' || !import.meta.env.VITE_GOOGLE_CLIENT_ID}>
            {!import.meta.env.VITE_GOOGLE_CLIENT_ID ? 'DRIVE NO CONFIGURADO' : fase === 'conectando' ? 'CONECTANDO…' : 'CONECTAR DRIVE'}
          </Principal>
        ) : (
          <Principal onClick={drive.respaldar} disabled={fase === 'subiendo' || fase === 'conectando'}>
            {fase === 'subiendo' ? 'RESPALDANDO…' : fase === 'listo' ? '✓ RESPALDADO' : 'RESPALDAR EN DRIVE'}
          </Principal>
        )}
        {estado?.state === 'expired' && <p className="pt-1.5 text-center text-[13px] text-ic-muted">Google te pedirá entrar de nuevo</p>}
        {error && <p className="pt-1.5 text-[13px] text-[#F87171]">Último error de Drive ({fmtDateTime(error.at)} · {error.code}): {error.message}{error.hint ? ` ${error.hint}` : ''}</p>}
        <Secundario onClick={descargar}>Descargar al teléfono</Secundario>
      </div>
    </section>
  );
}

function HojaBarra({ barWeight, setBarWeight, barUnit, setBarUnit, onClose }) {
  return (
    <Sheet title="Barra" onClose={onClose} capa="z-[90]">
      <label className="block text-xs font-bold uppercase tracking-[0.14em] text-ic-muted">Peso
        <input type="number" inputMode="decimal" value={barWeight} onChange={(e) => setBarWeight(e.target.value)} className="mt-1 mb-3 block h-14 w-full rounded-2xl bg-ic-bg px-4 font-cond text-3xl font-extrabold text-ic-text outline-none" />
      </label>
      <Segmentos label="Unidad de la barra" opciones={[{ id: 'kg', label: 'kg' }, { id: 'lb', label: 'lb' }]} valor={barUnit} onCambiar={setBarUnit} />
    </Sheet>
  );
}

// Ajustes de «Diseño nuevo» (docs/design/zona12-ajustes/PLAN.md). `vistaInicial`: abrir directo en Restaurar (Historial vacío).
export default function AjustesNew({
  inventory, setInventory, barWeight, setBarWeight, barUnit, setBarUnit, restBgMode, setRestBgMode,
  globalIncrementOverrides, setGlobalIncrementOverrides, showNotify, onClose, onGoToHistory, vistaInicial = null,
}) {
  const [vista, setVista] = useState(vistaInicial); // restaurar | papelera | mas
  const [barra, setBarra] = useState(false);
  const [discos, setDiscos] = useState(false);
  const [unidad, setUnidad] = useState(barUnit === 'lb' ? 'lb' : 'kg');
  const { limites, limitar } = useLimitarDisco({ unit: unidad, capa: 210, activo: false });
  const drive = useDrive(showNotify);
  const trash = useTrash();
  const enPapelera = Array.isArray(trash) ? trash.length : 0;
  useAtras(() => {}, { capa: 200, activo: drive.fase === 'subiendo' }); // subiendo, «atrás» no hace nada
  const modo = normalizeBackgroundMode(restBgMode);
  const tiposDeDisco = Object.values(inventory?.[barUnit] || {}).filter((n) => n > 0).length;
  const volver = () => setVista(null);

  return (
    <Pantalla label="Ajustes" titulo="Ajustes" testid="ajustes" onClose={onClose}>
      <Respaldos drive={drive} showNotify={showNotify} />
      <Fila onClick={() => setVista('restaurar')}>Restaurar</Fila>
      <Fila onClick={() => setVista('papelera')} valor={enPapelera || null}>Papelera</Fila>

      <Titulo>Gimnasio</Titulo>
      <Fila onClick={() => setBarra(true)} valor={`${barWeight} ${barUnit}`}>Barra</Fila>
      <Fila onClick={() => { setUnidad(barUnit === 'lb' ? 'lb' : 'kg'); setDiscos(true); }} valor={tiposDeDisco}>Discos que hay</Fila>

      <Titulo>Descanso fuera de la app</Titulo>
      <Segmentos label="Descanso fuera de la app" opciones={DESCANSO} valor={modo} onCambiar={setRestBgMode} />
      <p className="pt-1.5 text-[13px] text-ic-muted">{DESCANSO.find((d) => d.id === modo).hint} Se aplica desde el próximo descanso.</p>

      <div className="pt-2 pb-4"><Fila onClick={() => setVista('mas')}>Más</Fila></div>

      {barra && <HojaBarra barWeight={barWeight} setBarWeight={setBarWeight} barUnit={barUnit} setBarUnit={setBarUnit} onClose={() => setBarra(false)} />}
      {discos && (
        <HojaDiscos capa="z-[210]" unit={unidad} inventory={inventory} setInventory={setInventory} limites={limites}
          onUnidad={setUnidad} onApagar={(p) => limitar(p, null)} onClose={() => setDiscos(false)} />
      )}
      {vista === 'restaurar' && <RestaurarPantalla drive={drive} showNotify={showNotify} onClose={volver} />}
      {vista === 'papelera' && <PapeleraPantalla showNotify={showNotify} onClose={volver} />}
      {vista === 'mas' && (
        <MasPantalla drive={drive} showNotify={showNotify} onGoToHistory={onGoToHistory}
          globalIncrementOverrides={globalIncrementOverrides} setGlobalIncrementOverrides={setGlobalIncrementOverrides} onClose={volver} />
      )}
    </Pantalla>
  );
}
