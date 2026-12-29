import React, { createContext, useContext, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import Modal from './Modal';
import { useNewDesign } from '../../hooks/useNewDesign';

// Diálogo de confirmación propio: reemplaza window.confirm. Una sola API con Promise, para que cada sitio quede casi
// igual que antes:
//
//   const confirm = useConfirm();
//   if (!(await confirm({ title: '¿Eliminar bloque?', message: '…', confirmLabel: 'Eliminar', danger: true }))) return;
//
// Opciones: title, message (acepta saltos de línea), contenido (solo «Diseño nuevo»: reemplaza al mensaje), items (lista de nombres, con scroll si es larga),
// confirmLabel (default "Confirmar"), cancelLabel (default "Cancelar"), danger (acción destructiva: botón rojo y el
// foco inicial queda en Cancelar, así un Enter suelto no destruye nada).
//
// Diseño: botones de al menos 48 px de alto (se usa en plena sesión, con una mano), la acción arriba y "Cancelar"
// abajo separado por una línea y aire: no se toca una por otra. Tocar fuera del diálogo o Escape = cancelar.
// Si se piden varios diálogos a la vez, se muestran de a uno, en orden.
// «Diseño nuevo»: otra piel sobre lo mismo (textos, foco inicial, Escape, «atrás» y capa no cambian). Con textos o listas
// largas se desplaza el texto; los botones quedan a la vista.
const ConfirmContext = createContext(null);

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm necesita estar dentro de <ConfirmProvider>');
  return ctx;
};

export function ConfirmProvider({ children }) {
  const [req, setReq] = useState(null);
  const nuevo = useNewDesign();
  const queue = useRef([]);
  const api = useRef(null);
  if (!api.current) {
    api.current = (opts = {}) => new Promise((resolve) => {
      const item = { ...opts, resolve };
      setReq((cur) => {
        if (cur) { queue.current.push(item); return cur; }
        return item;
      });
    });
  }

  const settle = (value) => {
    if (!req) return;
    req.resolve(value);
    setReq(queue.current.shift() || null);
  };

  const {
    title = '¿Confirmar?', message = '', items = null, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, capa, contenido = null,
  } = req || {};
  const Icon = danger ? AlertTriangle : HelpCircle;
  const btn = 'w-full min-h-[48px] px-4 py-3 rounded-xl font-bold text-sm transition active:scale-95';

  const btnNuevo = 'w-full shrink-0 min-h-[60px] px-4 py-2 rounded-[18px] font-cond font-extrabold text-[23px] leading-tight uppercase active:scale-95 transition';
  const conLista = Array.isArray(items) && items.length > 0;

  return (
    <ConfirmContext.Provider value={api.current}>
      {children}
      {req && nuevo && (
        <Modal isOpen onClose={() => settle(false)} atras={() => settle(false)} capa={capa} size="sm" align="center" fondo="bg-black/55">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            data-testid="confirm-dialog"
            className="w-full max-h-[calc(100dvh-32px)] flex flex-col gap-5 rounded-[24px] bg-ic-surface p-5 text-left shadow-2xl"
          >
            <div className="min-h-0 overflow-y-auto flex flex-col gap-3">
              <h3 className="shrink-0 font-cond font-extrabold text-[31px] leading-none uppercase break-words text-ic-text">{title}</h3>
              {contenido ? <div className="shrink-0 text-[15px] leading-relaxed text-ic-muted" data-testid="confirm-message">{contenido}</div>
                : message ? <p className="shrink-0 text-[15px] leading-relaxed whitespace-pre-line break-words text-ic-muted" data-testid="confirm-message">{message}</p> : null}
              {conLista && (
                <ul className="shrink-0 max-h-40 overflow-y-auto space-y-1 rounded-xl bg-ic-bg px-3 py-2 text-[15px] text-ic-text" data-testid="confirm-items">
                  {items.map((it, i) => <li key={i} className="truncate">• {it}</li>)}
                </ul>
              )}
            </div>
            <div className="shrink-0 flex flex-col gap-3">
              <button onClick={() => settle(true)} autoFocus={!danger} className={`${btnNuevo} ${danger ? 'bg-int-red text-white' : 'bg-volt text-on-volt'}`}>
                {confirmLabel}
              </button>
              <button onClick={() => settle(false)} autoFocus={danger} className={`${btnNuevo} border-[1.5px] border-ic-line text-ic-text`}>
                {cancelLabel}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {req && !nuevo && (
        <Modal isOpen onClose={() => settle(false)} atras={() => settle(false)} capa={capa} size="sm" align="center">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            data-testid="confirm-dialog"
            className={`bg-slate-900 w-full rounded-2xl border shadow-2xl p-5 ${danger ? 'border-red-500/50' : 'border-slate-700'}`}
          >
            <div className="flex flex-col items-center text-center gap-3">
              <div className={`p-3 rounded-full ${danger ? 'bg-red-900/20 text-red-500' : 'bg-slate-800 text-accent-400'}`}>
                <Icon size={28} />
              </div>
              <h3 className="text-lg font-bold text-white">{title}</h3>
              {message ? <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed" data-testid="confirm-message">{message}</p> : null}
              {Array.isArray(items) && items.length > 0 && (
                <ul className="w-full text-left text-sm text-slate-200 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 max-h-40 overflow-y-auto space-y-0.5" data-testid="confirm-items">
                  {items.map((it, i) => <li key={i} className="truncate">• {it}</li>)}
                </ul>
              )}
            </div>

            <div className="mt-5 flex flex-col">
              <button
                onClick={() => settle(true)}
                autoFocus={!danger}
                className={`${btn} ${danger ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/20' : 'bg-accent-600 hover:bg-accent-500 text-black'}`}
              >
                {confirmLabel}
              </button>
              <div className="my-3 border-t border-slate-800" aria-hidden="true" />
              <button
                onClick={() => settle(false)}
                autoFocus={danger}
                className={`${btn} bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700`}
              >
                {cancelLabel}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}
