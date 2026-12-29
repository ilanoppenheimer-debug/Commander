// Resultados de la pantalla «Diagnóstico»: se guardan en el teléfono y se copian como texto.
const CLAVE = 'diag:resultados';

export const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
export const anotar = (prueba, detalle) => {
  const lista = [...leer(), { t: Date.now(), prueba, detalle }];
  localStorage.setItem(CLAVE, JSON.stringify(lista));
  return lista;
};
export const borrar = () => localStorage.removeItem(CLAVE);

const dos = (n) => String(n).padStart(2, '0');
export const hora = (ms) => { const d = new Date(ms); return `${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`; };

/** Una fila por descanso: atraso en segundos entre la hora programada y la real. */
export const lineaDescanso = (r) => {
  const partes = [`${r.variante} #${r.id}`, `plan ${hora(r.plan)}`];
  partes.push(r.real ? `real ${hora(r.real)} (${((r.real - r.plan) / 1000).toFixed(1)} s)` : 'sin hora real');
  if (r.doze !== undefined) partes.push(r.doze ? 'en Doze' : 'sin Doze');
  if (r.foco !== undefined) partes.push(r.foco ? 'con foco de audio' : 'sin foco de audio');
  if (r.eventos?.length) partes.push(r.eventos.join(', '));
  return partes.join(' · ');
};

export const informe = (telefono, descansos, resultados) => [
  'DIAGNÓSTICO APK 0A',
  ...Object.entries(telefono).map(([k, v]) => `${k}: ${v}`),
  '',
  'Descansos',
  ...(descansos.length ? descansos.map(lineaDescanso) : ['(ninguno)']),
  '',
  'Pruebas',
  ...resultados.map((r) => `${hora(r.t)} · ${r.prueba}: ${r.detalle}`),
].join('\n');
