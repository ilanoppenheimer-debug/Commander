// «Ir a la serie en curso» (botón central de la barra sin descanso): la barra está en App y la tarjeta en ActiveSessionNew, y desde otra pestaña la vista de la sesión ni siquiera
// está montada. Se avisa con un evento y una marca que la vista consume al montar.
export const GO_CURRENT_EVENT = 'iron-cmdr:go-current';
let pending = false;
export const requestGoToCurrent = () => { pending = true; window.dispatchEvent(new CustomEvent(GO_CURRENT_EVENT)); };
export const consumeGoToCurrent = () => { const p = pending; pending = false; return p; };
