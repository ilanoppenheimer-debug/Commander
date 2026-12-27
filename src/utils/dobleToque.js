// Un toque que cierra o cambia la pantalla: el segundo de un doble toque caería sobre lo que queda debajo. Se ignora si llega
// enseguida y en el mismo sitio. `detail` 0 es el teclado, que no tiene segundo toque.
export const ignorarSegundoToque = ({ detail, clientX, clientY }) => {
  if (!detail) return;
  const parar = (e) => { if (Math.hypot(e.clientX - clientX, e.clientY - clientY) < 30) { e.preventDefault(); e.stopPropagation(); } };
  window.addEventListener('click', parar, true);
  setTimeout(() => window.removeEventListener('click', parar, true), 350);
};
