// Etapa 0B: las lecturas de Drive hechas desde el teléfono y lo que responden. El correo de la cuenta de prueba se queda
// en el teléfono: no entra en el informe.
import { registerPlugin } from '@capacitor/core';

const Drive = registerPlugin('Drive');

const LECTURAS = 'diag:drive';
const CORREO = 'diag:correo';
const HORA = 3_600_000;

export const leerCorreo = () => localStorage.getItem(CORREO) || '';
export const guardarCorreo = (v) => localStorage.setItem(CORREO, v);
export const lecturas = () => { try { return JSON.parse(localStorage.getItem(LECTURAS)) || []; } catch { return []; } };
export const borrarLecturas = () => localStorage.removeItem(LECTURAS);

export const leerDrive = async (correo) => {
  guardarCorreo(correo);
  const r = await Drive.leer({ correo });
  localStorage.setItem(LECTURAS, JSON.stringify([...lecturas(), { t: Date.now(), ...r }].slice(-30)));
  return r;
};

const entro = (l) => l.coincide === true && !l.error;
const dia = (t) => new Date(t).toDateString();
const fecha = (t) => new Date(t).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
const lapso = (ms) => `${Math.floor(ms / HORA)} h ${String(Math.floor((ms % HORA) / 60_000)).padStart(2, '0')} min`;

/**
 * (a) ¿Entra y renueva sin preguntar? Pide una lectura pasada 1 h y otra otro día, con la app cerrada entremedio y sin
 *     ventana de Google. (b) ¿Ve los archivos que subió la web? Son preguntas distintas y se responden aparte.
 */
export const respuestasDrive = (todas = lecturas()) => {
  const buenas = todas.filter(entro);
  if (!buenas.length) return { a: 'sin entrar todavía', b: 'pendiente' };
  const primera = buenas[0];
  const renovacion = (cumple) => {
    const i = todas.findIndex((l, n) => n > 0 && l.t > primera.t && cumple(l));
    if (i < 0) return 'pendiente';
    const l = todas[i];
    const cerrada = l.arranque !== primera.arranque ? '' : ' (ojo: la app no se había cerrado)';
    if (l.ventana) return `NO: apareció una ventana de Google${cerrada}`;
    return entro(l) ? `sí, sin ventana${cerrada}` : `NO: ${l.error ?? 'otra cuenta'}${cerrada}`;
  };
  const ultima = buenas.at(-1);
  const archivos = ultima.archivos?.filter((f) => !f.carpeta) ?? [];
  return {
    a: `entra: sí · pasada 1 h: ${renovacion((l) => l.t - primera.t >= HORA && dia(l.t) === dia(primera.t))} · otro día: ${renovacion((l) => dia(l.t) !== dia(primera.t))}`,
    b: archivos.length ? `sí, ve ${archivos.length} archivo(s)` : 'no ve ningún archivo (lista vacía o solo carpetas)',
  };
};

export const informeDrive = (todas = lecturas()) => {
  if (!todas.length) return ['Google y Drive', '(sin lecturas)'];
  const { a, b } = respuestasDrive(todas);
  const ultima = todas.filter(entro).at(-1);
  return [
    'Google y Drive',
    `(a) Entrar y renovar: ${a}`,
    `(b) Archivos de la web: ${b}`,
    '',
    ...todas.map((l, i) => [
      `#${i + 1} ${fecha(l.t)}`,
      i ? `desde la primera ${lapso(l.t - todas[0].t)}` : 'primera',
      i ? `app cerrada entremedio: ${l.arranque !== todas[i - 1].arranque ? 'sí' : 'no'}` : null,
      `ventana de Google: ${l.ventana ? 'sí' : 'no'}`,
      l.huella && i ? `token nuevo: ${l.huella !== todas[i - 1].huella ? 'sí' : 'no'}` : null,
      l.coincide === false ? 'OTRA CUENTA: no se listó nada' : null,
      entro(l) ? `${l.archivos.length} elementos${l.hayMas ? ' o más' : ''}` : null,
      l.error ? `error: ${l.error}` : null,
    ].filter(Boolean).join(' · ')),
    ...(ultima?.archivos?.length ? ['', 'Lo que se ve:', ...ultima.archivos.map((f) => `  ${f.carpeta ? '[carpeta] ' : ''}${f.nombre}${f.carpeta ? '' : ` · ${f.bytes} B`} · ${f.creado}`)] : []),
    ...(ultima?.leido ? [`Leído ${ultima.leido.nombre}: ${ultima.leido.error ?? `${ultima.leido.sesiones} sesiones, ${ultima.leido.rutinas} rutinas`}`] : []),
  ];
};
