import { useEffect, useMemo, useRef, useState } from 'react';
import { annotationText } from '../../utils/unionImplements';
import { createPortal } from 'react-dom';
import { X, ChevronRight } from 'lucide-react';
import HojaFamilia from './HojaFamilia';
import { Musculo } from '../icons/Musculo';
import { useVisibleArea } from '../../hooks/useVisibleArea';
import { useFormularioEjercicio, renameErrorText } from '../../hooks/useFormularioEjercicio';
import { useAtras, atrasManda } from '../../utils/atras';
import { ignorarSegundoToque } from '../../utils/dobleToque';
import { normalizeExerciseName, sameExercise } from '../../utils/exerciseName';
import { familiaPropuesta, nombreExistente } from '../../utils/formularioEjercicio';
import { GRUPOS, grupoDelSelector, familiasDe, tamanosDe, porFamilia } from '../../utils/selectorEjercicios';

// Crear y editar un ejercicio, diseño nuevo (docs/design/zona9-selector/FORMULARIO.md). Las reglas y lo que se guarda son de
// useFormularioEjercicio, las mismas del formulario viejo; aquí está solo el aspecto y el orden.

const IMPLEMENTOS = [
  ['barbell', 'Barra'], ['dumbbell', 'Mancuernas'], ['machine', 'Máquina'], ['cable', 'Polea'], ['smith', 'Smith'], ['bodyweight', 'Peso corporal'],
  ['kettlebell', 'Kettlebell'], ['landmine', 'Landmine'], ['band', 'Banda'],
];
const MUSCULOS = [...GRUPOS, { id: 'other', label: 'Otro' }];
const TECLADO = 120; // px que tapa, como mínimo, un teclado abierto

const Titulo = ({ children }) => <h3 className="mt-[17px] mb-2 text-xs font-semibold tracking-[1.6px] text-ic-muted">{children}</h3>;
const chip = (on) => `min-h-[44px] rounded-[13px] px-[15px] text-[15px] font-semibold ${on ? 'bg-ic-text text-ic-bg' : 'bg-ic-surface text-ic-text'}`;
const accion = 'w-full min-h-[64px] rounded-[20px] font-cond font-extrabold text-[27px] leading-none';
const Tarjeta = ({ id, label, on = false, ...resto }) => (
  <button type="button" aria-pressed={on} className={`h-[76px] w-full min-w-0 rounded-2xl flex flex-col items-center justify-center gap-[3px] text-[13px] font-semibold ${on ? 'bg-ic-line outline outline-[2.5px] outline-ic-text' : 'bg-ic-surface'}`} {...resto}>
    <Musculo grupo={grupoDelSelector(id)} size={42} />{label}
  </button>
);

export default function FormularioEjercicio({ existingName, allExerciseNames = [], customExerciseNames = [], initialName = '', onSave, onClose }) {
  const raiz = useRef(null);
  const contenido = useRef(null);
  const botonFamilia = useRef(null);
  const [hoja, setHoja] = useState(false);
  const area = useVisibleArea();
  const teclado = !!area && window.innerHeight - area.height * (window.visualViewport?.scale || 1) > TECLADO;

  // Un doble toque hace las cosas una vez: mientras una acción sigue en curso, o si ya se guardó, no empieza otra.
  const ocupado = useRef(false);
  const f = useFormularioEjercicio({
    existingName, allExerciseNames, customExerciseNames, initialName, onClose,
    onSave: (...a) => { ocupado.current = 'listo'; onSave(...a); },
  });
  const unaVez = async (e, hacer) => {
    if (ocupado.current) return;
    ocupado.current = true;
    ignorarSegundoToque(e);
    try { await hacer(); } catch { f.setRenameBusy(false); f.setRenamePreview(null); f.setRenameError('error'); }
    if (ocupado.current !== 'listo') ocupado.current = false;
  };
  const usar = (nombre, e) => { ignorarSegundoToque(e); if (ocupado.current) return; ocupado.current = 'listo'; onSave(nombre, null); };

  // ── Familia ──
  const familias = useMemo(() => {
    const de = familiasDe(allExerciseNames);
    const grupos = new Map(porFamilia(allExerciseNames, de, tamanosDe(de)).map((g) => [g.key, g]));
    const con = (name) => { const g = grupos.get(normalizeExerciseName(name)); return { name, count: g?.names.length ?? 0, group: g?.group ?? null }; };
    const lista = f.familyOptions.map((o) => con(o.name));
    // La elegida puede no estar: una recién escrita, o un ejercicio que hasta ahora va solo.
    return !f.family || lista.some((o) => sameExercise(o.name, f.family)) ? lista : [con(f.family), ...lista];
  }, [allExerciseNames, f.familyOptions, f.family]);
  // Editando, «ninguna» es la familia con su propio nombre y sin nadie más.
  const sola = !f.family || (f.isEdit && sameExercise(f.family, existingName) && !f.otherMembers.length && !f.tableVariantEdit && !f.groupLocked);
  const propuesta = useMemo(
    () => (sola && (!f.isEdit || f.canRename) ? familiaPropuesta(f.name, f.familyOptions.map((o) => o.name).filter((n) => !sameExercise(n, existingName))) : null),
    [sola, f.isEdit, f.canRename, f.name, f.familyOptions, existingName]);
  const cerrarHoja = () => { setHoja(false); botonFamilia.current?.focus({ preventScroll: true }); };
  const elegirFamilia = (nombre, e) => { ignorarSegundoToque(e); f.chooseFamily(nombre); setHoja(false); };

  // ── Implemento y «un lado a la vez» ──
  const varios = f.tableVariantEdit ? f.uniOptions.length > 1 : f.isEdit && f.uniOptions.length > 1;
  const unico = f.tableVariantEdit ? f.uniOptions[0] : f.equipment;
  const unLado = !!unico && f.uniMarked.includes(unico);
  const elegirImplemento = (id) => {
    if (id === f.equipment) return;
    f.setEquipment(id);
    // Con el interruptor, otro implemento vuelve a lo que le corresponde; con la fila de varios, lo marcado queda a la vista.
    if (!f.isEdit || f.uniOptionsWith(id).length <= 1) f.setUniMarked(f.storedUnilateral());
  };
  const implementos = [...IMPLEMENTOS].sort((a, b) => f.suggestedEquipment.includes(b[0]) - f.suggestedEquipment.includes(a[0]));

  // El aviso de nombre repetido espera a que se deje de escribir; el botón, no.
  const repetido = !f.isEdit && !!nombreExistente(allExerciseNames, f.name);
  const listo = f.canSave && !repetido;

  useAtras(f.atras, { capa: 200 });
  useEffect(() => { raiz.current?.focus({ preventScroll: true }); }, []);
  // Escape sin CloseWatcher: la hoja, después lo mismo que «atrás», y nunca lo de debajo. La confirmación atiende el suyo.
  const alEscapar = useRef(null);
  alEscapar.current = (e) => {
    if (e.key !== 'Escape' || atrasManda() || document.querySelector('[data-testid="confirm-dialog"]')) return;
    e.stopImmediatePropagation();
    if (hoja) cerrarHoja(); else f.atras();
  };
  useEffect(() => {
    const onKey = (e) => alEscapar.current(e);
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  const p = f.renamePreview;
  // También si es del catálogo o está escrito distinto; cambiar solo tildes o mayúsculas no es unir.
  const une = !!p?.willMerge;
  const conNombre = !f.isEdit || f.canRename;
  const titulo = p ? 'CAMBIAR NOMBRE' : f.isEdit ? 'EDITAR' : 'NUEVO EJERCICIO';
  const error = f.renameError && <p role="alert" className="mt-2.5 rounded-[18px] border-[1.5px] border-int-red px-4 py-3 text-[15px]">{renameErrorText(f.renameError)}</p>;

  return createPortal(
    <div className="fixed inset-0 z-[200] bg-ic-bg">
      {/* Solo la parte visible: con el teclado abierto, el campo, los avisos y la familia quedan sobre él. */}
      <div ref={raiz} tabIndex={-1} role="dialog" aria-modal="true" aria-label={f.isEdit ? `Editar ${existingName}` : 'Nuevo ejercicio'} data-testid="formulario" className="absolute inset-0 text-ic-text outline-none" style={area}>
        <div className="mx-auto h-full w-full max-w-[480px] flex flex-col" style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top, 0px))' }}>
          <div className="shrink-0 h-11 px-[18px] flex items-center">
            <h2 className="flex-1 font-cond font-extrabold text-[32px] leading-none">{titulo}</h2>
            <button type="button" onClick={f.atras} disabled={f.renameBusy} aria-label="Cerrar" className="h-11 w-11 -mr-2.5 flex items-center justify-center text-ic-muted disabled:opacity-40"><X size={24} /></button>
          </div>

          {p ? (
            <div key="cambiar" className="flex-1 min-h-0 overflow-y-auto px-[18px] pb-4">
              <p className="mt-3 break-words text-[15px] text-ic-muted">{p.oldName}</p>
              <p className="mt-1 break-words font-cond font-extrabold text-[34px] leading-[1.05] uppercase">{p.newName}</p>
              <dl className="mt-5 rounded-[18px] bg-ic-surface px-4 text-base font-medium">
                <div className="h-14 flex items-center justify-between"><dt>Sesiones</dt><dd>{p.sessionsAffected}</dd></div>
                <div className="h-14 flex items-center justify-between border-t border-ic-line"><dt>Plantillas</dt><dd>{p.routinesAffected}</dd></div>
              </dl>
              {une && (
                <div className="mt-2.5 rounded-[18px] border-[1.5px] border-ic-muted px-4 py-3.5">
                  <p className="text-[15.5px] font-bold">Se une con uno que ya existe</p>
                  <p className="mt-2 text-sm leading-[1.45] text-ic-muted">Los dos historiales quedan como un solo ejercicio.</p>
                  <p className="mt-2 text-sm leading-[1.45] text-ic-muted">Quedan los ajustes de «{p.newName}»: lo que editaste no se aplica.</p>
                  {p.annotation && <p className="mt-2 text-sm leading-[1.45] text-ic-muted">{annotationText(p.annotation)}</p>}
                </div>
              )}
            </div>
          ) : (
            <div key="campos" ref={contenido} data-testid="campos" className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-[18px] pb-4">
              {error}
              {conNombre ? (
                <input
                  type="text" aria-label="Nombre" placeholder="Nombre" value={f.name} onChange={(e) => f.setName(e.target.value)} onFocus={() => { if (contenido.current) contenido.current.scrollTop = 0; }}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} enterKeyHint="done" autoComplete="off"
                  className="mt-2.5 h-[58px] w-full rounded-2xl bg-ic-surface px-4 text-[19px] font-medium placeholder:text-ic-muted outline-none focus:outline focus:outline-2 focus:outline-ic-text focus:-outline-offset-2"
                />
              ) : <p data-testid="nombre-fijo" className="mt-1 break-words font-cond font-extrabold text-[34px] leading-[1.05] uppercase">{existingName}</p>}

              {f.duplicate.exact && !sameExercise(f.duplicate.exact, existingName) && (
                <div data-testid="ya-existe" className="mt-2 rounded-[18px] bg-ic-surface px-4 py-3.5 text-[15.5px]">
                  <p className="break-words">Ya existe <b>{f.duplicate.exact}</b>{f.isEdit && '. Al guardar se unen.'}</p>
                  {!f.isEdit && <button type="button" onClick={(e) => usar(f.duplicate.exact, e)} className="mt-3 h-[46px] w-full rounded-[13px] bg-ic-text text-[15px] font-semibold text-ic-bg">Usar ese</button>}
                </div>
              )}
              {f.showSuggest && (
                <div data-testid="es-x" className="mt-2 rounded-[18px] bg-ic-surface px-4 py-3.5 text-[15.5px]">
                  <p className="break-words">¿Es <b>{f.duplicate.suggest.name}</b>?</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={(e) => usar(f.duplicate.suggest.name, e)} className="flex-1 h-[46px] rounded-[13px] bg-ic-text text-[15px] font-semibold text-ic-bg">Sí, usar ese</button>
                    <button type="button" onClick={(e) => { ignorarSegundoToque(e); f.notTheSame(); }} className="flex-1 h-[46px] rounded-[13px] bg-ic-line text-[15px] font-semibold">No, es otro</button>
                  </div>
                </div>
              )}

              <div className="mt-2 min-h-[58px] flex items-center rounded-2xl bg-ic-surface">
                <button ref={botonFamilia} type="button" aria-haspopup="dialog" onClick={() => setHoja(true)} data-testid="familia-fila" className="order-1 flex-1 min-w-0 min-h-[58px] pl-4 pr-3 py-2 flex items-center gap-3 text-left text-base font-medium">
                  <span className="flex-1">Familia</span>
                  {!propuesta && <span className={`min-w-0 break-words text-right ${sola ? 'text-ic-muted' : 'font-semibold'}`}>{sola ? 'Ninguna' : f.family}</span>}
                  {!propuesta && <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-ic-muted" />}
                </button>
                {propuesta && (
                  <>
                    <button type="button" aria-label={`Familia propuesta: ${propuesta}`} onClick={(e) => { ignorarSegundoToque(e); f.chooseFamily(propuesta); }} className="order-2 my-1.5 min-h-[44px] max-w-[60%] break-words rounded-xl bg-ic-line px-3.5 text-[15px] font-semibold">{`¿${propuesta}?`}</button>
                    <button type="button" aria-label="Elegir otra familia" onClick={() => setHoja(true)} className="order-3 h-[58px] w-11 shrink-0 flex items-center justify-center text-ic-muted"><ChevronRight size={20} aria-hidden="true" /></button>
                  </>
                )}
              </div>

              <Titulo>MÚSCULO</Titulo>
              {f.groupLocked ? (
                <div data-testid="musculo-familia" className="flex items-center gap-3.5">
                  <div className="h-[76px] w-[76px] shrink-0 rounded-2xl bg-ic-line outline outline-[2.5px] outline-ic-text flex flex-col items-center justify-center gap-[3px] text-[13px] font-semibold">
                    <Musculo grupo={grupoDelSelector(f.shownGroup)} size={42} />{(MUSCULOS.find((m) => m.id === grupoDelSelector(f.shownGroup)) ?? MUSCULOS.at(-1)).label}
                  </div>
                  <p className="text-sm text-ic-muted">Lo pone la familia</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-4 gap-2">
                    {MUSCULOS.map((m) => <Tarjeta key={m.id} {...m} on={f.shownGroup === m.id || (!!f.shownGroup && grupoDelSelector(f.shownGroup) === m.id)} onClick={() => f.chooseMuscle(m.id)} />)}
                  </div>
                  {f.wholeFamilyEdit && <p data-testid="nota-musculo" className="mt-2.5 text-sm text-ic-muted">{`Cambia en sus ${f.otherMembers.length + 1} variantes`}</p>}
                </>
              )}

              {!f.tableVariantEdit && (
                <>
                  <Titulo>IMPLEMENTO</Titulo>
                  <div role="group" aria-label="Implemento" className="flex flex-wrap gap-2">
                    {implementos.map(([id, label]) => <button key={id} type="button" aria-pressed={f.equipment === id} onClick={() => elegirImplemento(id)} className={chip(f.equipment === id)}>{label}</button>)}
                  </div>
                </>
              )}

              {varios && (
                <>
                  <Titulo>UN LADO A LA VEZ CON</Titulo>
                  <div role="group" aria-label="Un lado a la vez con" className="flex flex-wrap gap-2">
                    {IMPLEMENTOS.filter(([id]) => f.uniOptions.includes(id)).map(([id, label]) => <button key={id} type="button" aria-pressed={f.uniMarked.includes(id)} onClick={() => f.toggleUnilateral(id)} className={chip(f.uniMarked.includes(id))}>{label}</button>)}
                  </div>
                </>
              )}
              {!varios && (!f.tableVariantEdit || f.uniOptions.length === 1) && (
                <button type="button" role="switch" aria-checked={unLado} disabled={!unico} onClick={() => f.toggleUnilateral(unico)} className="mt-3.5 w-full min-h-[56px] flex items-center justify-between border-t border-ic-line text-left text-base font-medium disabled:text-ic-faint">
                  Un lado a la vez
                  <span aria-hidden="true" className={`h-[30px] w-[50px] shrink-0 rounded-full p-1 transition-colors ${unLado ? 'bg-ic-text' : 'bg-ic-line'}`}><span className={`block h-[22px] w-[22px] rounded-full transition-transform ${unLado ? 'translate-x-5 bg-ic-bg' : unico ? 'bg-ic-muted' : 'bg-ic-faint'}`} /></span>
                </button>
              )}
            </div>
          )}

          {!teclado && (
            <div className="shrink-0 px-[18px] pt-2.5 flex flex-col gap-2" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}>
              {p ? (
                <>
                  <button type="button" disabled={f.renameBusy} onClick={(e) => unaVez(e, f.handleConfirmRename)} className={`${accion} disabled:opacity-40 ${une ? 'bg-int-red text-white' : 'bg-volt text-on-volt'}`}>{une ? 'UNIR' : 'CAMBIAR'}</button>
                  <button type="button" disabled={f.renameBusy} onClick={f.atras} className={`${accion} border-[1.5px] border-ic-line disabled:opacity-40`}>CANCELAR</button>
                </>
              ) : (
                <button type="button" disabled={!listo} onClick={(e) => unaVez(e, f.handleSave)} className={`${accion} bg-volt text-on-volt disabled:bg-ic-surface disabled:text-ic-faint`}>{f.isEdit ? 'GUARDAR' : 'CREAR'}</button>
              )}
            </div>
          )}
        </div>
        {hoja && <HojaFamilia familias={familias} elegida={sola ? null : f.family} conNinguna={!f.tableVariantEdit} onElegir={elegirFamilia} onClose={cerrarHoja} />}
      </div>
    </div>,
    document.body,
  );
}
