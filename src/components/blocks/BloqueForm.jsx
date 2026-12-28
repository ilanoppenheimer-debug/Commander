import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { BLOCK_TEMPLATES, TAG_OPTIONS, TAG_LABELS, createBlockFromTemplate } from '../../constants/blockTemplates';
import { upsertBlock } from '../../db/blocks';
import { useConfirm } from '../ui/ConfirmDialog';
import { Pantalla } from '../history/Pantalla';

// Crear y editar un bloque, diseño nuevo (docs/design/zona11-bloques/PLAN.md §5): los campos y reglas de BlockCreateModal y
// BlockEditModal, salvo el color, que no se ofrece: al editar queda el guardado y al crear va el del tipo.
const PROGRESIONES = [['rpe_based', 'Basado en RPE'], ['linear', 'Lineal'], ['dup', 'DUP'], ['none', 'Sin progresión']];
const CARGAS_SNC = ['high', 'medium', 'low'];
const RANGOS = [['setsRange', 'Series'], ['repsRange', 'Reps'], ['rpeRange', 'RPE'], ['intensityRange', '% 1RM']];
const rotulo = 'block text-[11px] font-semibold tracking-[0.12em] uppercase text-ic-muted';
const campo = 'w-full min-w-0 min-h-[46px] rounded-xl bg-ic-surface px-3.5 text-[15px] text-ic-text outline-none disabled:opacity-40';
const chip = (on) => `min-h-[44px] px-4 rounded-full border-[1.5px] text-sm font-semibold ${on ? 'bg-ic-text text-ic-bg border-ic-text' : 'border-ic-line text-ic-muted'}`;

const inicial = (block) => {
  if (!block) {
    const t = BLOCK_TEMPLATES.peaking;
    return { type: 'peaking', name: t.defaultName, appliesTo: [...t.suggestedTags], unlimited: t.sessionsTarget === null, sessionsTarget: t.sessionsTarget || 10, params: { ...t.params } };
  }
  return { type: null, name: block.name || '', appliesTo: block.appliesTo || [], unlimited: block.sessionsTarget === null, sessionsTarget: block.sessionsTarget ?? '', params: null };
};

const cambiado = (v, block) => {
  const orden = (l) => [...l].sort().join();
  if (!block) {
    const t = BLOCK_TEMPLATES[v.type];
    return v.name !== t.defaultName || v.unlimited !== (t.sessionsTarget === null)
      || (!v.unlimited && String(v.sessionsTarget) !== String(t.sessionsTarget || 10))
      || orden(v.appliesTo) !== orden(t.suggestedTags) || JSON.stringify(v.params) !== JSON.stringify(t.params);
  }
  return v.name !== (block.name || '') || v.unlimited !== (block.sessionsTarget === null)
    || (!v.unlimited && String(v.sessionsTarget) !== String(block.sessionsTarget ?? ''))
    || orden(v.appliesTo) !== orden(block.appliesTo || []);
};

// `block` null = crear.
export function BloqueForm({ block = null, sesiones = 0, onClose }) {
  const confirm = useConfirm();
  const [v, setV] = useState(() => inicial(block));
  const [avanzados, setAvanzados] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const poner = (cambio) => setV((antes) => ({ ...antes, ...cambio }));
  const param = (clave, valor) => setV((antes) => ({ ...antes, params: { ...antes.params, [clave]: valor } }));
  const rango = (clave, i, texto) => {
    const n = parseFloat(texto);
    if (Number.isNaN(n)) return;
    const r = [...(v.params[clave] || [0, 0])];
    r[i] = n;
    param(clave, r);
  };
  const tipo = (id) => {
    const t = BLOCK_TEMPLATES[id];
    poner({ type: id, name: t.defaultName, appliesTo: [...t.suggestedTags], unlimited: t.sessionsTarget === null, sessionsTarget: t.sessionsTarget || 10, params: { ...t.params } });
  };
  const puedeElegirTags = !block || sesiones === 0;
  const tag = (id) => { if (puedeElegirTags) poner({ appliesTo: v.appliesTo.includes(id) ? v.appliesTo.filter((t) => t !== id) : [...v.appliesTo, id] }); };

  // Volver (y «atrás»): si cambió algo pregunta, y guardando no hace nada.
  const salir = async () => {
    if (guardando) return;
    if (cambiado(v, block) && !(await confirm({
      title: block ? '¿Descartar los cambios?' : '¿Descartar el bloque?', message: block ? 'El bloque queda como estaba.' : 'No se crea nada.',
      confirmLabel: 'Descartar', danger: true, capa: 'z-[220]',
    }))) return;
    onClose();
  };

  const valido = !!block || (!!v.name.trim() && v.appliesTo.length > 0);
  const guardar = async () => {
    if (!valido || guardando) return;
    setGuardando(true);
    const objetivo = v.unlimited ? null : (parseInt(v.sessionsTarget, 10) || null);
    try {
      if (block) {
        await upsertBlock({ ...block, name: v.name.trim() || block.name, appliesTo: puedeElegirTags ? v.appliesTo : block.appliesTo, sessionsTarget: objetivo });
      } else {
        const nuevo = createBlockFromTemplate(v.type, { name: v.name.trim(), appliesTo: v.appliesTo, color: BLOCK_TEMPLATES[v.type].defaultColor, sessionsTarget: objetivo, params: v.params });
        nuevo.status = 'active';
        nuevo.startedAt = new Date().toISOString();
        await upsertBlock(nuevo);
      }
      onClose();
    } finally { setGuardando(false); }
  };

  const titulo = block ? 'Editar bloque' : 'Nuevo bloque';
  return createPortal(
    <Pantalla
      label={titulo} capa="z-[210]" testid="form-bloque" onClose={salir}
      pie={(
        <div className="shrink-0 px-[18px] pt-2 pb-3">
          <button type="button" onClick={guardar} disabled={!valido || guardando} className="h-14 w-full rounded-[28px] bg-volt text-on-volt font-cond font-extrabold text-2xl tracking-[0.08em] uppercase disabled:opacity-40">
            {guardando ? 'Guardando…' : block ? 'Guardar' : 'Crear y activar'}
          </button>
        </div>
      )}
    >
      <h1 className="font-cond font-extrabold text-[32px] leading-none uppercase">{titulo}</h1>

      {!block && (
        <section role="group" aria-label="Tipo" className="mt-4">
          <span className={rotulo}>Tipo</span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {Object.entries(BLOCK_TEMPLATES).map(([id, t]) => (
              <button key={id} type="button" aria-pressed={v.type === id} aria-label={t.label} onClick={() => tipo(id)} className={`min-w-0 min-h-[52px] rounded-xl border-[1.5px] px-3 py-1.5 text-left ${v.type === id ? 'bg-ic-text text-ic-bg border-ic-text' : 'border-ic-line'}`}>
                <span className="block text-sm font-semibold">{t.label}</span>
                <span className="block truncate text-[11px] opacity-70">{t.description}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <label className="mt-4 block">
        <span className={rotulo}>Nombre</span>
        <input type="text" value={v.name} onChange={(e) => poner({ name: e.target.value })} className={`mt-2 ${campo}`} />
      </label>

      <section role="group" aria-label="Aplica a" className="mt-4">
        <span className={rotulo}>Aplica a</span>
        {!puedeElegirTags && <span className="mt-1 block text-[13px] text-ic-muted">Fijo porque ya tiene sesiones</span>}
        <div className="mt-2 flex flex-wrap gap-2">
          {TAG_OPTIONS.map((id) => <button key={id} type="button" aria-pressed={v.appliesTo.includes(id)} disabled={!puedeElegirTags} onClick={() => tag(id)} className={`${chip(v.appliesTo.includes(id))} disabled:opacity-50`}>{TAG_LABELS[id]}</button>)}
        </div>
      </section>

      <section className="mt-4">
        <span className={rotulo}>Sesiones objetivo</span>
        <div className="mt-2 flex items-center gap-3">
          <input type="number" inputMode="numeric" aria-label="Sesiones objetivo" value={v.unlimited ? '' : v.sessionsTarget} disabled={v.unlimited} onChange={(e) => poner({ sessionsTarget: e.target.value })} className={`${campo} !w-24 text-center`} />
          <button type="button" aria-pressed={v.unlimited} onClick={() => poner({ unlimited: !v.unlimited })} className={chip(v.unlimited)}>Sin límite</button>
        </div>
      </section>

      {!block && (
        <section className="mt-4">
          <button type="button" aria-expanded={avanzados} onClick={() => setAvanzados((a) => !a)} className={`${rotulo} w-full min-h-[44px] !flex items-center justify-between`}>
            Parámetros avanzados {avanzados ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {avanzados && (
            <div className="space-y-4">
              {RANGOS.map(([clave, nombre]) => (
                <div key={clave}>
                  <span className={rotulo}>{nombre} (mín / máx)</span>
                  <div className="mt-2 flex gap-2">
                    {[0, 1].map((i) => <input key={i} type="number" inputMode="decimal" aria-label={`${nombre} ${i ? 'máximo' : 'mínimo'}`} value={v.params[clave]?.[i] ?? ''} onChange={(e) => rango(clave, i, e.target.value)} className={`${campo} flex-1 text-center`} />)}
                  </div>
                </div>
              ))}
              <label className="block">
                <span className={rotulo}>Progresión</span>
                <select value={v.params.weightProgression || 'none'} onChange={(e) => param('weightProgression', e.target.value)} className={`mt-2 ${campo}`}>
                  {PROGRESIONES.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
                </select>
              </label>
              <label className="block">
                <span className={rotulo}>Mod. semanal: {((v.params.weeklyMod || 1) * 100 - 100).toFixed(1)}%</span>
                <input type="range" min="0.95" max="1.05" step="0.005" value={v.params.weeklyMod || 1.0} onChange={(e) => param('weeklyMod', parseFloat(e.target.value))} className="mt-1 h-11 w-full accent-volt" />
              </label>
              <div role="group" aria-label="Carga SNC">
                <span className={rotulo}>Carga SNC</span>
                <div className="mt-2 flex gap-2">
                  {CARGAS_SNC.map((id) => <button key={id} type="button" aria-pressed={v.params.cnsLoad === id} onClick={() => param('cnsLoad', id)} className={`flex-1 capitalize ${chip(v.params.cnsLoad === id)}`}>{id}</button>)}
                </div>
              </div>
              <label className="block">
                <span className={rotulo}>Frecuencia (días/semana)</span>
                <input type="number" inputMode="numeric" min="1" max="7" value={v.params.suggestedFrequency || 2} onChange={(e) => param('suggestedFrequency', parseInt(e.target.value, 10) || 2)} className={`mt-2 ${campo} !w-24 text-center`} />
              </label>
              <label className="block">
                <span className={rotulo}>Notas</span>
                <textarea rows={2} value={v.params.notes || ''} onChange={(e) => param('notes', e.target.value)} className={`mt-2 ${campo} py-2.5 resize-none`} />
              </label>
            </div>
          )}
        </section>
      )}
      <div className="h-4" />
    </Pantalla>,
    document.body,
  );
}
