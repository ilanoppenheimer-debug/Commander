// Pantalla «Diagnóstico» del APK de prueba (etapa 0). No existe en la web.
import React, { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useAtras } from '../src/utils/atras';
import { atras } from './estadoAtras';
import { Diag, borrarDescansos, cancelarTodo, descansos, iniciar } from './descanso';
import { anotar, borrar, grupoActual, informe, leer, lineaDescanso, responder, respuestas } from './registro';
import { cargarDatos } from './datos';
import { borrarLecturas, informeDrive, leerCorreo, leerDrive, lecturas } from './drive';

const s = {
  boton: { minHeight: 44, padding: '8px 12px', border: '1px solid #2C3036', borderRadius: 8, background: '#1A1D22', color: '#EDEFF2', fontSize: 15 },
  activo: { background: '#C8F031', color: '#101215', borderColor: '#C8F031' },
  fila: { display: 'flex', flexWrap: 'wrap', gap: 8, margin: '8px 0' },
  titulo: { fontSize: 18, fontWeight: 700, margin: '20px 0 4px' },
  nota: { color: '#9AA0A8', fontSize: 13, margin: '4px 0' },
  texto: { width: '100%', minHeight: 44, padding: 8, borderRadius: 8, border: '1px solid #2C3036', background: '#1A1D22', color: '#EDEFF2', fontSize: 15 },
};

const B = ({ activo, ...props }) => <button type="button" style={{ ...s.boton, ...(activo ? s.activo : null) }} {...props} />;

// Con `valor`, la respuesta la guarda quien la usa (las de un descanso); sin él, la recuerda el propio control.
const SiNo = ({ pregunta, alResponder, valor, disabled }) => {
  const [propia, setPropia] = useState(null);
  const r = valor === undefined ? propia : valor;
  return (
    <div style={{ ...s.fila, alignItems: 'center', margin: '4px 0' }}>
      <span style={{ flex: 1, minWidth: 180 }}>{pregunta}</span>
      {['Sí', 'No'].map((v) => <B key={v} activo={r === v} disabled={disabled} onClick={() => { setPropia(v); alResponder(pregunta, v); }}>{v}</B>)}
    </div>
  );
};

const PREGUNTAS = ['¿Cuenta regresiva en vivo?', '¿Se leía «Sigue»?', '¿+15 y Saltar sin desbloquear?', '¿Sonó?', '¿Sonó con la música andando?', '¿La música siguió?', '¿Se pudo apagar ahí mismo?'];

const Capa = ({ n, onCerrar, onOtra }) => {
  useAtras(onCerrar, { capa: 1000 + n });
  return (
    <div style={{ position: 'fixed', left: 16 * n, right: 16 * n, top: 90 * n, padding: 16, background: '#1A1D22', border: '2px solid #C8F031', borderRadius: 12, zIndex: 1000 + n }}>
      <p style={s.titulo}>Capa {n}</p>
      <div style={s.fila}>
        {onOtra && <B onClick={onOtra}>Abrir otra capa</B>}
        <B onClick={onCerrar}>Cerrar</B>
      </div>
    </div>
  );
};

const PruebaAtras = ({ resultado }) => {
  const [nativo, setNativo] = useState(true);
  const [capas, setCapas] = useState(0);
  const cambiar = async (v) => { await App.toggleBackButtonHandler({ enabled: v }); setNativo(v); };
  const cerrar = (n) => () => {
    resultado('atrás', `capa ${n} cerrada por ${atras.porNativo ? 'evento nativo' : 'CloseWatcher o botón'} (manejador nativo ${nativo ? 'encendido' : 'apagado'})`);
    setCapas(n - 1);
  };
  return (
    <>
      <p style={s.titulo}>Gesto «atrás»</p>
      <p style={s.nota}>Primero con el manejador apagado (solo CloseWatcher) y después encendido. En cada caso: abre dos capas y haz «atrás» dos veces.</p>
      <div style={s.fila}>
        <B activo={!nativo} onClick={() => cambiar(false)}>Apagado</B>
        <B activo={nativo} onClick={() => cambiar(true)}>Encendido</B>
        <B onClick={() => setCapas(1)}>Abrir capas</B>
      </div>
      <SiNo pregunta="Apagado: ¿«atrás» cerró la capa?" alResponder={resultado} />
      <SiNo pregunta="Encendido: ¿cerró de a una capa?" alResponder={resultado} />
      {capas >= 1 && <Capa n={1} onCerrar={cerrar(1)} onOtra={capas === 1 ? () => setCapas(2) : null} />}
      {capas >= 2 && <Capa n={2} onCerrar={cerrar(2)} />}
    </>
  );
};

const JSON_PRUEBA = '{"prueba":"datos inventados"}';

const PruebaFunciones = ({ resultado }) => {
  const probar = (nombre, fn) => async () => {
    try { resultado(nombre, `ok ${(await fn()) ?? ''}`.trim()); } catch (e) { resultado(nombre, `FALLA ${e?.name}: ${e?.message}`); }
  };
  const archivo = (nombre) => (e) => { const f = e.target.files?.[0]; if (f) resultado(nombre, `elegido ${f.name} (${f.type || 'sin tipo'}, ${f.size} B)`); e.target.value = ''; };
  return (
    <>
      <p style={s.titulo}>Funciones web</p>
      <p style={s.nota}>Toca cada botón y responde la pregunta que sigue.</p>

      <div style={s.fila}>
        <B onClick={probar('descargar (web)', async () => {
          const url = URL.createObjectURL(new Blob([JSON_PRUEBA], { type: 'application/json' }));
          const a = document.createElement('a'); a.href = url; a.download = 'prueba-cmdr.json';
          document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
        })}>Descargar (web)</B>
        <B onClick={probar('descargar (plugins)', async () => {
          const { uri } = await Filesystem.writeFile({ path: 'prueba-cmdr.json', data: JSON_PRUEBA, directory: Directory.Cache, encoding: Encoding.UTF8 });
          await Share.share({ files: [uri] });
        })}>Guardar (plugins)</B>
      </div>
      <SiNo pregunta="¿Apareció el archivo con «Descargar (web)»?" alResponder={resultado} />
      <SiNo pregunta="¿Pudiste guardarlo con «Guardar (plugins)»?" alResponder={resultado} />

      <div style={s.fila}>
        <B onClick={probar('compartir (web)', async () => { if (!navigator.share) throw new Error('navigator.share no existe'); await navigator.share({ text: 'Prueba' }); })}>Compartir (web)</B>
        <B onClick={probar('compartir (plugin)', () => Share.share({ text: 'Prueba' }).then(() => undefined))}>Compartir (plugin)</B>
      </div>

      <label style={s.nota}>Elegir un .json (como al restaurar)<input type="file" accept=".json" style={s.texto} onChange={archivo('elegir .json')} /></label>
      <label style={s.nota}>Elegir un .csv (como al importar Strong)<input type="file" accept=".csv" style={s.texto} onChange={archivo('elegir .csv')} /></label>

      <div style={s.fila}>
        <B onClick={probar('wake lock', async () => { const w = await navigator.wakeLock.request('screen'); setTimeout(() => w.release(), 120000); return '(pantalla encendida 2 min)'; })}>Pantalla encendida</B>
        <B onClick={probar('vibración', async () => { if (!navigator.vibrate) throw new Error('no existe'); return `devolvió ${navigator.vibrate([300, 100, 300])}`; })}>Vibrar</B>
        <B onClick={probar('copiar', () => navigator.clipboard.writeText('Texto copiado desde Cmdr prueba'))}>Copiar</B>
        <B onClick={probar('pegar', async () => `«${(await navigator.clipboard.readText()).slice(0, 40)}»`)}>Pegar</B>
        <B onClick={probar('sonido', async () => {
          const ctx = new AudioContext(); const o = ctx.createOscillator(); o.frequency.value = 880; o.connect(ctx.destination);
          await ctx.resume(); o.start(); o.stop(ctx.currentTime + 0.4); setTimeout(() => ctx.close(), 800);
        })}>Pitido (con música)</B>
      </div>
      <p style={s.nota}>Pantalla encendida: deja el apagado automático en 30 s, toca el botón y no toques nada por 1 minuto.</p>
      <SiNo pregunta="¿La pantalla quedó encendida más que de costumbre?" alResponder={resultado} />
      <SiNo pregunta="¿Vibró?" alResponder={resultado} />
      <SiNo pregunta="¿Se oyó el pitido y la música siguió?" alResponder={resultado} />

      <input style={s.texto} placeholder="Escribe aquí (prueba del teclado)" />
      <SiNo pregunta="¿El campo quedó a la vista sobre el teclado?" alResponder={resultado} />
    </>
  );
};

const PruebaDrive = () => {
  const [correo, setCorreo] = useState(leerCorreo);
  const [todas, setTodas] = useState(lecturas);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState('');
  const leerAhora = async () => {
    setLeyendo(true); setAviso('');
    try {
      const r = await leerDrive(correo.trim());
      if (r.error) setAviso(r.error); else if (r.coincide === false) setAviso('Entraste con otra cuenta: no se listó nada.');
    } catch (e) {
      setAviso(e.message);
    }
    setTodas(lecturas()); setLeyendo(false);
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(informeDrive().join('\n')); setAviso('Informe de Drive copiado.'); } catch { setAviso('No se pudo copiar: usa «Copiar resultados», al final.'); }
  };
  return (
    <>
      <p style={s.titulo}>Google y Drive (solo lectura)</p>
      <p style={s.nota}>Solo con la cuenta de prueba, agregada antes al teléfono. Con otra cuenta no se lista nada. No sube ni borra.</p>
      <input style={s.texto} type="email" autoCapitalize="none" autoCorrect="off" placeholder="Correo de la cuenta de prueba" value={correo} onChange={(e) => setCorreo(e.target.value)} />
      <div style={s.fila}>
        <B disabled={leyendo || !correo.trim()} onClick={leerAhora}>{leyendo ? 'Leyendo…' : todas.length ? 'Leer otra vez' : 'Entrar y listar'}</B>
        <B disabled={!todas.length} onClick={copiar}>Copiar informe de Drive</B>
        <B disabled={!todas.length} onClick={() => { borrarLecturas(); setTodas([]); setAviso(''); }}>Borrar lecturas</B>
      </div>
      {aviso && <p style={{ color: '#C8F031' }} role="status">{aviso}</p>}
      {todas.length > 0 && <pre style={{ ...s.nota, whiteSpace: 'pre-wrap' }} data-prueba="drive">{informeDrive(todas).join('\n')}</pre>}
    </>
  );
};

const Panel = ({ onCerrar }) => {
  useAtras(onCerrar, { capa: 900 });
  const [telefono, setTelefono] = useState({});
  const [segundos, setSegundos] = useState(30);
  const [grupo, setGrupo] = useState(grupoActual);
  const [contestado, setContestado] = useState(respuestas);
  const [filas, setFilas] = useState([]);
  const [resultados, setResultados] = useState(leer);
  const [aviso, setAviso] = useState('');
  const [texto, setTexto] = useState('');

  const resultado = (prueba, detalle) => setResultados(anotar(prueba, detalle));

  const refrescar = async () => {
    const info = await Diag.info();
    const webview = /Chrome\/([\d.]+)/.exec(navigator.userAgent)?.[1] ?? 'desconocido';
    setTelefono({ ...info, webview, closeWatcher: typeof window.CloseWatcher === 'function', compartirWeb: !!navigator.share, mediaSession: 'mediaSession' in navigator, ventanaFlotante: !!document.pictureInPictureEnabled, commit: __APP_COMMIT__ });
    setFilas(await descansos());
  };
  useEffect(() => {
    refrescar();
    const volver = () => { if (document.visibilityState === 'visible') refrescar(); };
    document.addEventListener('visibilitychange', volver);
    return () => document.removeEventListener('visibilitychange', volver);
  }, []);

  const empezar = (cuantos) => async () => {
    try {
      setGrupo(await iniciar({ segundos, cuantos }));
      setAviso(cuantos > 1 ? `Tanda en marcha: bloquea y guarda el teléfono (~${Math.round((cuantos * (segundos + 60)) / 60)} min).` : `Descanso de ${segundos} s en marcha. Bloquea ahora.`);
    } catch (e) {
      setAviso(`No se pudo: ${e.message}`);
      resultado('descanso', `FALLA al iniciar: ${e.message}`);
    }
  };
  const copiar = async () => {
    const t = informe(telefono, await descansos(), leer(), undefined, informeDrive());
    setTexto(t);
    try { await navigator.clipboard.writeText(t); setAviso('Copiado. Si no pega, copia el texto de abajo a mano.'); } catch { setAviso('No se pudo copiar solo: mantén apretado el texto de abajo.'); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 900, overflowY: 'auto', background: '#101215', color: '#EDEFF2', padding: 16 }}>
      <div style={{ ...s.fila, justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 20 }}>Diagnóstico</strong>
        <B onClick={onCerrar}>Cerrar</B>
      </div>
      {aviso && <p style={{ color: '#C8F031' }} role="status">{aviso}</p>}

      <p style={s.titulo}>1. Permisos</p>
      <div style={s.fila}>
        <B onClick={async () => { await LocalNotifications.requestPermissions(); refrescar(); }}>Notificaciones: {telefono.notificaciones ? 'sí' : 'dar'}</B>
        <B onClick={async () => { await LocalNotifications.changeExactNotificationSetting(); refrescar(); }}>Alarma exacta: {telefono.alarmaExacta ? 'sí' : 'dar'}</B>
        <B onClick={async () => resultado('datos', await cargarDatos().then((r) => { if (r === 'ok') location.reload(); return r; }))}>Cargar datos inventados</B>
      </div>

      <PruebaDrive />

      <p style={s.titulo}>2. Fin del descanso</p>
      <p style={s.nota}>Con audífonos suena solo por ellos, como multimedia. Sin audífonos, por el parlante con volumen de alarma.</p>
      <div style={s.fila}>
        {[30, 90, 180].map((v) => <B key={v} activo={segundos === v} onClick={() => setSegundos(v)}>{v} s</B>)}
      </div>
      <div style={s.fila}>
        <B onClick={empezar(1)}>Iniciar descanso</B>
        <B onClick={empezar(5)}>Iniciar tanda de 5</B>
        <B onClick={async () => { await cancelarTodo(); setAviso('Cancelado'); }}>Cancelar</B>
      </div>

      <p style={s.nota}>{grupo ? `Responde sobre el descanso ${grupo}. Al iniciar otro, empiezan en blanco.` : 'Inicia un descanso para responder.'}</p>
      {PREGUNTAS.map((p) => <SiNo key={p} pregunta={p} valor={contestado[grupo]?.[p] ?? null} disabled={!grupo} alResponder={(q, v) => setContestado(responder(grupo, q, v))} />)}

      <div style={s.fila}>
        <B onClick={refrescar}>Actualizar horas</B>
      </div>
      {filas.map((r, i) => <p key={i} style={s.nota}>{lineaDescanso(r)}</p>)}

      <PruebaAtras resultado={resultado} />
      <PruebaFunciones resultado={resultado} />

      <p style={s.titulo}>Resultados</p>
      <div style={s.fila}>
        <B onClick={copiar}>Copiar resultados</B>
        <B onClick={() => Share.share({ text: informe(telefono, filas, leer()) }).catch(() => {})}>Compartir resultados</B>
        <B onClick={async () => { borrar(); await borrarDescansos(); setResultados([]); setFilas([]); setTexto(''); setGrupo(0); setContestado({}); }}>Borrar resultados</B>
      </div>
      <p style={s.nota}>{resultados.length} anotaciones guardadas.</p>
      {texto && <textarea readOnly value={texto} style={{ ...s.texto, minHeight: 220 }} />}
    </div>
  );
};

export default function Diagnostico() {
  const [abierto, setAbierto] = useState(false);
  return abierto
    ? <Panel onCerrar={() => setAbierto(false)} />
    : (
      <button type="button" onClick={() => setAbierto(true)} style={{ ...s.boton, ...s.activo, position: 'fixed', left: 8, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 100px)', zIndex: 900, fontSize: 13, opacity: 0.85 }}>
        Diagnóstico
      </button>
    );
}
