import { useEffect, useState } from 'react';
import { Pantalla } from '../history/Pantalla';
import DataReviewPanel from '../dataReview/DataReviewPanel';
import KeypadTab from '../settings/KeypadTab';
import VisorRegistros from '../data/VisorRegistros';
import { getDatabaseCounts } from '../../db/repository';
import { exportarRegistros, exportarEjercicios } from '../../services/exportarArchivos';
import { borrarTodo } from '../../services/borrarTodo';
import { useSessionStore } from '../../stores/sessionStore';
import { useDesignStore } from '../../stores/designStore';
import { useAtras } from '../../utils/atras';
import { APP_VERSION } from '../../constants/appVersion';
import { plural } from '../../utils/plural.js';
import { Titulo, Fila } from './piezas';

const FALLOS = {
  'sin-copia': 'No se pudo guardar la copia. No se borró nada.',
  'sin-descarga': 'No se pudo descargar el respaldo. No se borró nada.',
  fallo: 'No se pudo borrar. No se borró nada.',
};

function BorrarTodo({ showNotify, onClose }) {
  const [palabra, setPalabra] = useState('');
  const [borrando, setBorrando] = useState(false);
  const enCurso = useSessionStore((s) => !!s.session);
  useAtras(() => {}, { capa: 200, activo: borrando });
  const borrar = async () => {
    if (palabra !== 'BORRAR' || borrando) return;
    setBorrando(true);
    const r = await borrarTodo();
    if (r.estado !== 'borrado') { showNotify?.(FALLOS[r.estado], 'error'); setBorrando(false); }
  };
  return (
    <Pantalla label="Borrar todo" titulo="Borrar todo" capa="z-[82]" testid="borrar-todo" onClose={borrando ? () => {} : onClose}>
      <div className="flex flex-col gap-4 pt-3">
        <p className="text-[15px] leading-relaxed text-ic-muted">Antes se guarda una copia en el teléfono y se descarga un respaldo.</p>
        {enCurso && <p className="text-[15px] font-semibold text-[#F87171]">Tu sesión en curso se borra.</p>}
        <input type="text" aria-label="Escribe BORRAR" placeholder="Escribe BORRAR" value={palabra} onChange={(e) => setPalabra(e.target.value)} autoCapitalize="characters" autoComplete="off"
          className="h-14 w-full rounded-2xl bg-ic-surface px-4 text-lg text-ic-text placeholder:text-ic-faint outline-none" />
        <button type="button" onClick={borrar} disabled={palabra !== 'BORRAR' || borrando} className="min-h-[56px] w-full rounded-[28px] bg-int-red font-cond font-extrabold text-[22px] uppercase tracking-[0.06em] text-white disabled:opacity-30">
          {borrando ? 'BORRANDO…' : 'BORRAR TODO'}
        </button>
      </div>
    </Pantalla>
  );
}

export default function MasPantalla({ drive, showNotify, onGoToHistory, globalIncrementOverrides, setGlobalIncrementOverrides, onClose }) {
  const [sub, setSub] = useState(null); // revisar | diagnostico | saltos | borrar
  const [registros, setRegistros] = useState(false);
  const [counts, setCounts] = useState(null);
  const nuevo = useDesignStore((s) => s.newDesign);
  const setNuevo = useDesignStore((s) => s.setNewDesign);
  useEffect(() => { getDatabaseCounts().then(setCounts).catch(() => {}); }, [sub]);
  const volver = () => setSub(null);
  const cuenta = drive.estado && drive.estado.state !== 'disconnected';

  return (
    <Pantalla label="Más" titulo="Más" capa="z-[81]" testid="mas" onClose={onClose}>
      {cuenta && (
        <>
          <Titulo>Cuenta de Drive</Titulo>
          <div className="flex items-center gap-3 border-b border-ic-line">
            <span className="min-w-0 flex-1 truncate text-[15px]">{drive.estado.email || 'Conectado'}</span>
            <button type="button" onClick={drive.desconectar} className="h-12 shrink-0 text-[15px] font-semibold text-ic-muted">Desconectar</button>
          </div>
        </>
      )}
      <div className="pt-4">
        <Fila onClick={() => setSub('revisar')}>Revisar datos</Fila>
        <Fila onClick={exportarEjercicios} flecha={false}>Exportar ejercicios</Fila>
        <Fila onClick={() => setSub('diagnostico')}>Diagnóstico</Fila>
        <Fila onClick={() => setSub('saltos')}>Saltos del teclado</Fila>
        <button type="button" role="switch" aria-checked={nuevo} onClick={() => setNuevo(!nuevo)} className="flex min-h-[52px] w-full items-center gap-3 border-b border-ic-line text-left text-[17px] font-semibold">
          <span className="flex-1">Diseño nuevo</span>
          <span aria-hidden="true" className={`flex h-7 w-12 shrink-0 rounded-full p-0.5 ${nuevo ? 'justify-end bg-volt' : 'justify-start bg-ic-line'}`}><span className="h-6 w-6 rounded-full bg-white" /></span>
        </button>
        <Fila onClick={() => setSub('borrar')} peligro>Borrar todo</Fila>
      </div>
      <p className="pt-6 pb-4 text-center text-[13px] text-ic-faint">
        {counts && <span className="block" data-testid="data-counts">{plural(counts.history, 'sesión', 'sesiones')} · {plural(counts.routines, 'plantilla')} · {plural(counts.customExercises, 'propio')}</span>}
        <span data-testid="app-version">Versión {APP_VERSION}</span>
      </p>

      {sub === 'revisar' && (
        <Pantalla label="Revisar datos" titulo="Revisar datos" capa="z-[82]" testid="revisar" onClose={volver}>
          <div className="pt-3 pb-4"><DataReviewPanel showNotify={showNotify} onGoToHistory={onGoToHistory} /></div>
        </Pantalla>
      )}
      {sub === 'diagnostico' && (
        <Pantalla label="Diagnóstico" titulo="Diagnóstico" capa="z-[82]" testid="diagnostico" onClose={volver}>
          <div className="pt-3">
            <Fila onClick={() => setRegistros(true)} valor={counts?.logs}>Ver</Fila>
            <Fila onClick={exportarRegistros} flecha={false}>Exportar</Fila>
          </div>
          {registros && <VisorRegistros titulo="Diagnóstico" onClose={() => setRegistros(false)} />}
        </Pantalla>
      )}
      {sub === 'saltos' && (
        <Pantalla label="Saltos del teclado" titulo="Saltos" capa="z-[82]" testid="saltos" onClose={volver}>
          <div className="pt-3 pb-4"><KeypadTab globalIncrementOverrides={globalIncrementOverrides} setGlobalIncrementOverrides={setGlobalIncrementOverrides} /></div>
        </Pantalla>
      )}
      {sub === 'borrar' && <BorrarTodo showNotify={showNotify} onClose={volver} />}
    </Pantalla>
  );
}
