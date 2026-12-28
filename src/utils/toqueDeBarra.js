// Un toque en la barra inferior del diseño nuevo: lo que esté abierto encima de una pestaña, dejando la barra a la vista, se cierra.
export const TOQUE_DE_BARRA = 'iron-cmdr:toque-de-barra';
export const avisarToqueDeBarra = () => window.dispatchEvent(new Event(TOQUE_DE_BARRA));
