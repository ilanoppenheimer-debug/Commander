// Resultados de la pantalla «Diagnóstico»: se guardan en el teléfono y se copian como texto.
const CLAVE = 'diag:resultados';

export const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
export const anotar = (prueba, detalle) => {
  const lista = [...leer(), { t: Date.now(), prueba, detalle }];
  localStorage.setItem(CLAVE, JSON.stringify(lista));
  return lista;
};

// Cada descanso iniciado (o tanda) tiene su número; las respuestas Sí/No quedan atadas a él.
const GRUPO = 'diag:grupo';
const RESPUESTAS = 'diag:respuestas';
export const grupoActual = () => Number(localStorage.getItem(GRUPO)) || 0;
export const siguienteGrupo = () => { const n = grupoActual() + 1; localStorage.setItem(GRUPO, n); return n; };
export const respuestas = () => { try { return JSON.parse(localStorage.getItem(RESPUESTAS)) || {}; } catch { return {}; } };
export const responder = (grupo, pregunta, valor) => {
  const todas = respuestas();
  todas[grupo] = { ...todas[grupo], [pregunta]: valor };
  localStorage.setItem(RESPUESTAS, JSON.stringify(todas));
  return todas;
};

export const borrar = () => [CLAVE, GRUPO, RESPUESTAS].forEach((k) => localStorage.removeItem(k));

const dos = (n) => String(n).padStart(2, '0');
export const hora = (ms) => { const d = new Date(ms); return `${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`; };

/** Una fila por descanso: atraso entre la hora programada y la real, cómo estaba el teléfono y por dónde sonó. */
export const lineaDescanso = (r) => {
  const partes = [`#${r.id}`, `plan ${hora(r.plan)}`];
  partes.push(r.real ? `real ${hora(r.real)} (${((r.real - r.plan) / 1000).toFixed(1)} s)` : 'sin hora real');
  if (r.real) {
    partes.push(`sonó por ${r.via}`, r.bloqueado ? 'bloqueado' : 'desbloqueado', `timbre ${r.timbre}`, `No molestar ${r.noMolestar}`);
    partes.push(`audífonos ${r.audifonos}`, `como ${r.uso ?? '?'}`, `salida ${r.salida ?? 'no informada'}`);
    partes.push(`volumen de alarma ${r.nivelAlarma}`, `multimedia ${r.nivelMultimedia}`);
  }
  if (r.foco !== undefined) partes.push(r.foco ? 'con foco de audio' : 'sin foco de audio');
  if (r.respaldo === false) partes.push('sin respaldo (falta alarma exacta)');
  if (r.eventos?.length) partes.push(r.eventos.join(', '));
  return partes.join(' · ');
};

/** Los descansos agrupados por número, cada uno con sus respuestas. */
const bloques = (descansos, contestado) => [...new Set(descansos.map((r) => r.grupo))].flatMap((g) => {
  const filas = descansos.filter((r) => r.grupo === g);
  return [
    `— Descanso ${g}${filas.length > 1 ? ` (tanda de ${filas.length})` : ''}`,
    ...filas.map(lineaDescanso),
    ...Object.entries(contestado[g] ?? {}).map(([p, v]) => `   ${p} ${v}`),
  ];
});

export const informe = (telefono, descansos, resultados, contestado = respuestas(), drive = []) => [
  'DIAGNÓSTICO APK 0B',
  ...Object.entries(telefono).map(([k, v]) => `${k}: ${v}`),
  '',
  ...drive,
  '',
  'Descansos',
  ...(descansos.length ? bloques(descansos, contestado) : ['(ninguno)']),
  '',
  'Pruebas',
  ...resultados.map((r) => `${hora(r.t)} · ${r.prueba}: ${r.detalle}`),
].join('\n');
