import hoja from './musculos.svg?raw';

// Los dibujos del selector (zona 9) salen de musculos.svg, una hoja con un <g id> de 48×48 por renglón: para cambiarlos basta con
// cambiar ese archivo. Decorativos: el grupo lo dice en texto quien los usa.
export const DIBUJOS = Object.fromEntries([...hoja.matchAll(/^<g id="([\w-]+)"[^>]*>(.*)<\/g>$/gm)].map(([, id, dibujo]) => [id, { __html: dibujo }]));
const POR_GRUPO = { chest: 'pecho', back: 'espalda', legs: 'piernas', shoulders: 'hombros', arms: 'brazos', core: 'core', cardio: 'cardio' };

/** `grupo`: el id de un grupo del selector; cualquier otro valor es el cuerpo sin nada encendido. */
export const Musculo = ({ grupo, size = 40 }) => {
  const id = POR_GRUPO[grupo] ?? 'sin-grupo';
  return <svg aria-hidden="true" data-musculo={id} width={size} height={size} viewBox="0 0 48 48" className="shrink-0" dangerouslySetInnerHTML={DIBUJOS[id]} />;
};
