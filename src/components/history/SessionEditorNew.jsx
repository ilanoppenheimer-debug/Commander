import { useEffect, useRef, useState } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { CustomNumPadNew } from '../session-new/CustomNumPadNew';
import { EditTimeKeypad } from './EditTimeKeypad';
import { Hoja, opcion } from './Hoja';
import { NoteSheet } from '../session-new/NoteSheet';
import SelectorEjercicios from '../selector/SelectorEjercicios';
import { useConfirm } from '../ui/ConfirmDialog';
import { typeBadge } from '../session-new/format';
import { getIncrementsFor } from '../keypad/keypadConfig';
import { cuando, lineaDeSerie, agruparSuperseries } from '../../utils/sessionView';
import { getMeasurement, getCompanion } from '../../constants/exerciseMetadata';
import { EQUIPMENT_TYPES, SET_TYPES } from '../../constants/gymConstants';
import { EQUIPMENT_LABEL_ES, offeredImplements } from '../../utils/exerciseVariant';
import { leerSesion, guardarEdicion } from '../../services/sessionEditSave';
import { logger } from '../../services/logger';
import * as edit from '../../utils/sessionEdit';
import { useAtras, atrasManda } from '../../utils/atras';

// Editar una sesión guardada, diseño nuevo (zona 6, H4). Todo es un borrador hasta GUARDAR: aquí no arrancan descansos, no se
// marcan horas y no se toca la sesión en curso.
const AVISOS = {
  gone: 'No se guardó: la sesión se borró. Tu borrador sigue abierto.',
  changed: 'No se guardó: la sesión cambió en otra ventana. Tu borrador sigue abierto.',
  backup: 'No se guardó: falló el respaldo previo. Tu borrador sigue abierto.',
  unexpected: 'No se guardó: apareció un cambio que no hiciste. Tu borrador sigue abierto.',
  error: 'No se pudo guardar. Tu borrador sigue abierto.',
};
const PUNTO = { 1: 'bg-int-green', 2: 'bg-int-yellow', 3: 'bg-int-red' };
const CAMPOS = ['weight', 'reps', 'rpe'];
const num = (v) => parseFloat(v) || 0;
// El título crece con el nombre: uno largo se ve entero.
const ajustarAlto = (el) => { if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; } };
const esDeTiempo = (set, nombre) => num(set?.reps) <= 0 && ((parseInt(set?.seconds, 10) || 0) > 0 || getMeasurement(nombre) === 'time');

function Fila({ serie, ejercicio, onOpen, etiqueta }) {
  const set = serie.data;
  const nombre = ejercicio.data?.name;
  const linea = lineaDeSerie(set, { equipment: ejercicio.data?.equipment ?? null, measurement: getMeasurement(nombre), companion: getCompanion(nombre) });
  const insignia = typeBadge(set?.type);
  return (
    <li className="border-t border-ic-line first:border-t-0">
      <button type="button" data-testid="serie" aria-label={etiqueta} onClick={onOpen} className={`w-full min-h-[44px] flex items-center gap-3 text-left ${linea.hecha ? '' : 'text-ic-faint'}`}>
        <span className="w-6 shrink-0 flex justify-center">
          {insignia && <span data-testid="tipo" className={`w-6 h-6 rounded-[6px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${insignia.cls}`}>{insignia.label}</span>}
        </span>
        <span className="flex-1 min-w-0 truncate font-cond font-extrabold text-[21px]">{linea.texto}</span>
        {set?.notes?.trim() && <FileText size={17} className="shrink-0" role="img" aria-label="Con nota" />}
        {linea.dificultad && (
          <span className="shrink-0 flex items-center gap-2 font-cond font-extrabold text-[17px] text-ic-muted"><span className={`w-2.5 h-2.5 rounded-full ${PUNTO[linea.dificultad.nivel]}`} />{linea.dificultad.texto}</span>
        )}
        {(linea.bpm || linea.rpe) && <span className="shrink-0 font-cond font-extrabold text-[17px] text-ic-muted">{linea.bpm || linea.rpe}</span>}
      </button>
    </li>
  );
}

export default function SessionEditorNew({ session, history, customExercises, addCustomExercise, removeCustomExercise, globalIncrementOverrides, setGlobalIncrementOverrides, onSaved, onCancel }) {
  const [base, setBase] = useState(null); // la fila tal como está guardada al abrir
  const [borrador, setBorrador] = useState(null);
  const [teclado, setTeclado] = useState(null); // { ek, sk, campo, tiempo, texto, reemplaza }
  const [menu, setMenu] = useState(null); // { ek, vista: 'opciones' | 'implemento' }
  const [nota, setNota] = useState(null); // { ek, sk? }
  const [selector, setSelector] = useState(null); // { ek? }: sin ek agrega, con ek cambia
  const [aviso, setAviso] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const candado = useRef(false);
  const raiz = useRef(null);
  const confirm = useConfirm();

  useEffect(() => {
    let vivo = true;
    leerSesion(session._id).then((fila) => {
      if (!vivo) return;
      if (!fila) { onCancel(null); return; }
      setBorrador(edit.crearBorrador(fila)); setBase(fila);
    }).catch((e) => {
      logger.error('No se pudo abrir la sesión para editar', { error: String(e?.name || 'Error') });
      if (vivo) setAviso('No se pudo abrir la sesión. Toca Cancelar para volver.');
    });
    raiz.current?.focus();
    return () => { vivo = false; };
  }, [session._id]);

  const cambios = !!borrador && edit.hayCambios(base, borrador);
  const cambiar = (fn) => { setAviso(null); setBorrador(fn); };

  const cancelar = async () => {
    if (cambios && !(await confirm({ title: '¿Descartar los cambios?', message: 'La sesión queda como estaba.', confirmLabel: 'Descartar', danger: true }))) return;
    // Cancelar cierra siempre: sin borrador no hace falta leer, y si la lectura falla se vuelve con lo que había.
    onCancel(borrador ? await leerSesion(session._id).catch(() => base) : session);
  };

  useAtras(() => { if (!candado.current) cancelar(); }, { capa: 45 }); // guardando: nada
  const tapado = !!teclado || !!menu || !!nota || !!selector;
  useEffect(() => {
    if (tapado) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !atrasManda() && !document.querySelector('[data-testid="confirm-dialog"]')) cancelar(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const guardar = async () => {
    if (candado.current || !cambios) return;
    candado.current = true; setGuardando(true); setAviso(null);
    const r = await guardarEdicion(base, borrador);
    if (r.ok) { onSaved(r); return; }
    candado.current = false; setGuardando(false);
    if (r.reason !== 'sin-cambios') setAviso(AVISOS[r.reason] || AVISOS.error);
  };

  const ejercicio = (ek) => borrador?.ejercicios.find((e) => e.k === ek);
  const abrir = (e, sk, data, campo) => {
    const tiempo = esDeTiempo(data, e.data?.name);
    const c = tiempo ? 'seconds' : campo || (e.data?.equipment === 'bodyweight' && !num(data?.weight) ? 'reps' : 'weight');
    setTeclado({ ek: e.k, sk, campo: c, tiempo, texto: null, reemplaza: CAMPOS });
  };
  const agregarSerie = (e) => {
    const r = edit.agregarSerie(borrador, e.k);
    cambiar(() => r.borrador);
    abrir(e, r.sk, r.borrador.ejercicios.find((x) => x.k === e.k).series.at(-1).data);
  };

  const actual = teclado && ejercicio(teclado.ek);
  const serie = actual?.series.find((s) => s.k === teclado.sk);
  const posicion = serie ? actual.series.indexOf(serie) : -1;
  const irACampo = (campo) => setTeclado((t) => ({ ...t, campo, texto: null, reemplaza: CAMPOS }));
  const escribir = (campo, valor) => {
    cambiar((b) => edit.cambiarSerie(b, teclado.ek, teclado.sk, campo, valor));
    setTeclado((t) => ({ ...t, campo, texto: String(valor), reemplaza: t.reemplaza.filter((f) => f !== campo) }));
  };
  const siguienteSerie = () => {
    const todas = borrador.ejercicios.flatMap((e) => e.series.map((s) => ({ e, s })));
    const sig = todas[todas.findIndex((x) => x.s.k === teclado.sk) + 1];
    if (sig) abrir(sig.e, sig.s.k, sig.s.data, teclado.tiempo ? undefined : 'weight'); else setTeclado(null);
  };
  const siguiente = () => (teclado.campo === 'weight' ? irACampo('reps') : teclado.campo === 'reps' ? irACampo('rpe') : siguienteSerie());
  const guardarIncremento = (campo, talla, valor) => {
    const equipment = actual?.data?.equipment ?? null;
    setGlobalIncrementOverrides?.((prev) => {
      const nuevo = { ...getIncrementsFor(campo, equipment, null, prev), [talla]: valor };
      return campo === 'weight' ? { ...prev, weight: { ...(prev?.weight || {}), [equipment]: nuevo } } : { ...prev, [campo]: nuevo };
    });
  };

  const insignia = typeBadge(serie?.data?.type);
  const tipo = Object.values(SET_TYPES).find((t) => t.id === (serie?.data?.type || 'normal'));
  const borrarSerie = () => { cambiar((b) => edit.quitarSerie(b, teclado.ek, teclado.sk)); setTeclado(null); };
  // Sobre el nombre: la letra del tipo (se toca para cambiarlo) y la nota; la papelera y cerrar quedan a la derecha.
  const encabezado = serie && (
    <div className="flex items-center gap-1">
      <button type="button" aria-label={`Tipo de serie: ${tipo?.label || 'Normal'}. Cambiar`} onClick={() => cambiar((b) => edit.cambiarTipo(b, teclado.ek, teclado.sk))} className="min-h-[36px] flex items-center gap-2">
        <span className={`w-[26px] h-[26px] shrink-0 rounded-[6px] border-[1.5px] inline-flex items-center justify-center text-xs font-semibold ${insignia?.cls || 'border-ic-line text-ic-muted'}`}>{insignia?.label || 'N'}</span>
        <span className="text-xs font-bold tracking-[0.14em] text-ic-muted whitespace-nowrap">SERIE {posicion + 1}</span>
      </button>
      <button type="button" aria-label="Nota de la serie" onClick={() => { setNota({ ek: teclado.ek, sk: teclado.sk }); setTeclado(null); }} className={`w-11 h-9 flex items-center justify-center ${serie.data?.notes?.trim() ? 'text-ic-text' : 'text-ic-muted'}`}><FileText size={18} /></button>
    </div>
  );

  const enMenu = menu && ejercicio(menu.ek);
  const implementos = enMenu ? offeredImplements(enMenu.data?.name, history) : [];
  const enNota = nota && ejercicio(nota.ek);
  const textoNota = nota?.sk ? enNota?.series.find((s) => s.k === nota.sk)?.data?.notes : enNota?.data?.exerciseNotes;
  const elegir = (name, equipment) => {
    cambiar((b) => (selector.ek ? edit.reemplazarEjercicio(b, selector.ek, name) : edit.agregarEjercicio(b, name, equipment)));
    setSelector(null);
  };
  const grupos = borrador ? agruparSuperseries(borrador.ejercicios.map((e) => ({ supersetId: e.data?.supersetId, e }))) : [];

  return (
    <div ref={raiz} tabIndex={-1} role="dialog" aria-label="Editar sesión" data-testid="editor" className="fixed inset-0 z-[45] flex flex-col bg-ic-bg text-ic-text outline-none">
      <div className="mx-auto w-full max-w-[480px] flex-1 min-h-0 flex flex-col px-[18px]" style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
        <div className="flex shrink-0 items-center justify-between pt-1">
          <button type="button" onClick={cancelar} className="h-11 text-base font-semibold">Cancelar</button>
          <span className="text-[11px] font-semibold tracking-[0.14em] text-ic-muted">EDITANDO</span>
        </div>
        {borrador && (
          <div className="flex-1 min-h-0 overflow-y-auto -mx-[18px] px-[18px] pb-3">
            <textarea ref={ajustarAlto} rows={1} aria-label="Nombre de la sesión" value={borrador.name ?? ''} placeholder="Entrenamiento Libre"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} onChange={(e) => cambiar((b) => edit.cambiarNombre(b, e.target.value.replace(/\n/g, ' ')))}
              className="block w-full resize-none overflow-hidden bg-transparent font-cond font-extrabold text-[32px] leading-none uppercase text-ic-text outline-none border-b-2 border-dashed border-transparent focus:border-ic-faint placeholder:text-ic-faint" />
            <p className="mt-1 text-sm text-ic-muted">{cuando(base)}</p>
            {grupos.map((g, i) => (
              <section key={i} data-testid="tarjeta" className="mt-3 rounded-2xl bg-ic-surface px-[14px] py-2">
                {g.superserie && <p className="pt-1 text-[11px] font-semibold tracking-[0.12em] text-ic-muted">SUPERSERIE</p>}
                {g.ejercicios.map(({ e }) => {
                  const nombre = e.data?.name || 'Ejercicio';
                  const implemento = e.data?.equipment && e.data.equipment !== 'bodyweight' ? (EQUIPMENT_LABEL_ES[e.data.equipment] || e.data.equipment) : null;
                  return (
                    <div key={e.k}>
                      <div className="flex items-center gap-2">
                        <h3 className="min-w-0 font-cond font-extrabold text-[20px] leading-tight uppercase break-words">{nombre}</h3>
                        {implemento && <span className="shrink-0 text-[13px] text-ic-muted first-letter:uppercase inline-block">{implemento}</span>}
                        <button type="button" aria-label={`Opciones de ${nombre}`} onClick={() => setMenu({ ek: e.k, vista: 'opciones' })} className="ml-auto h-11 w-11 -mr-3 shrink-0 flex items-center justify-center text-2xl leading-none text-ic-muted">⋯</button>
                      </div>
                      {e.data?.exerciseNotes?.trim() && (
                        <button type="button" onClick={() => setNota({ ek: e.k })} className="w-full min-h-[40px] text-left text-[13px] text-ic-muted whitespace-pre-wrap break-words">{e.data.exerciseNotes.trim()}</button>
                      )}
                      <ul>
                        {e.series.map((s, n) => <Fila key={s.k} serie={s} ejercicio={e} etiqueta={`Editar serie ${n + 1} de ${nombre}`} onOpen={() => abrir(e, s.k, s.data)} />)}
                      </ul>
                      <button type="button" onClick={() => agregarSerie(e)} aria-label={`Agregar serie a ${nombre}`} className="w-full min-h-[44px] border-t border-ic-line text-sm font-semibold text-ic-muted">+ Serie</button>
                    </div>
                  );
                })}
              </section>
            ))}
            <button type="button" onClick={() => setSelector({})} className="mt-3 w-full h-12 text-sm font-semibold text-ic-muted">+ Ejercicio</button>
          </div>
        )}
        {!borrador && <div className="flex-1" />}
        <div className="shrink-0 pt-3">
          {aviso && <p role="alert" className="mb-2 text-sm text-int-red">{aviso}</p>}
          <button type="button" onClick={guardar} disabled={!cambios || guardando} className={`h-14 w-full rounded-full font-cond font-extrabold text-[22px] tracking-[0.08em] ${cambios && !guardando ? 'bg-volt text-on-volt' : 'bg-ic-line text-ic-faint'}`}>GUARDAR</button>
        </div>
      </div>

      {serie && !teclado.tiempo && (
        <CustomNumPadNew
          open sinCalculadora encabezado={encabezado}
          set={teclado.texto === null ? serie.data : { ...serie.data, [teclado.campo]: teclado.texto }}
          exerciseName={actual.data?.name} equipment={actual.data?.equipment ?? null} globalOverrides={globalIncrementOverrides}
          activeField={teclado.campo} setIndex={posicion + 1} replaceOnType={teclado.reemplaza}
          onChange={escribir} onSwitchField={irACampo} onNext={siguiente} onSave={() => setTeclado(null)} onClose={() => setTeclado(null)}
          onDelete={borrarSerie}
          onSaveIncrement={guardarIncremento}
        />
      )}
      {serie && teclado.tiempo && (
        <EditTimeKeypad
          key={teclado.sk} set={serie.data} configured={getCompanion(actual.data?.name)} encabezado={encabezado} onDelete={borrarSerie} nombre={actual.data?.name}
          onSeconds={(v) => cambiar((b) => edit.cambiarSerie(b, teclado.ek, teclado.sk, 'seconds', v))}
          original={(serie.original !== undefined ? serie.original : serie.data)?.companionValue ?? ''}
          onCompanion={(v) => cambiar((b) => edit.cambiarSerie(b, teclado.ek, teclado.sk, 'companionValue', v))}
          onNext={siguienteSerie} onClose={() => setTeclado(null)}
        />
      )}

      {enMenu && menu.vista === 'opciones' && (
        <Hoja titulo={enMenu.data?.name || 'Ejercicio'} onClose={() => setMenu(null)}>
          <button type="button" className={opcion} onClick={() => { setSelector({ ek: menu.ek }); setMenu(null); }}>Cambiar ejercicio</button>
          <button type="button" className={opcion} onClick={() => setMenu({ ...menu, vista: 'implemento' })}>Implemento</button>
          <button type="button" className={opcion} onClick={() => { setNota({ ek: menu.ek }); setMenu(null); }}>Nota</button>
          <button type="button" className={`${opcion} text-[#F87171]`} onClick={() => { cambiar((b) => edit.quitarEjercicio(b, menu.ek)); setMenu(null); }}>Quitar ejercicio</button>
        </Hoja>
      )}
      {enMenu && menu.vista === 'implemento' && (
        <Hoja titulo="Implemento" onClose={() => setMenu(null)}>
          {[{ id: null, label: 'Sin definir' }, ...EQUIPMENT_TYPES.filter((q) => implementos.includes(q.id)), ...EQUIPMENT_TYPES.filter((q) => !implementos.includes(q.id))].map((q) => (
            <button key={q.id ?? 'sin'} type="button" aria-pressed={(enMenu.data?.equipment ?? null) === q.id} className={`${opcion} ${(enMenu.data?.equipment ?? null) === q.id ? 'text-volt' : ''}`}
              onClick={() => { cambiar((b) => edit.cambiarEjercicio(b, menu.ek, 'equipment', q.id)); setMenu(null); }}>{q.label}</button>
          ))}
        </Hoja>
      )}
      {enNota && (
        <NoteSheet
          sobre={nota.sk ? `Serie ${enNota.series.findIndex((s) => s.k === nota.sk) + 1}` : enNota.data?.name} initialText={textoNota || ''} onClose={() => setNota(null)}
          onSave={(texto) => cambiar((b) => (nota.sk ? edit.cambiarSerie(b, nota.ek, nota.sk, 'notes', texto) : edit.cambiarEjercicio(b, nota.ek, 'exerciseNotes', texto)))}
        />
      )}
      {selector && (
        <SelectorEjercicios onClose={() => setSelector(null)} onSelect={elegir} history={history} customExercises={customExercises} addCustomExercise={addCustomExercise} removeCustomExercise={removeCustomExercise} />
      )}
    </div>
  );
}
