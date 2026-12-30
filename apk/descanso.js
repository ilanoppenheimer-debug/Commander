// El aviso de fin de descanso: servicio en primer plano propio, con setAlarmClock de respaldo (Java).
// Las variantes A (plugin de notificaciones) y B (solo alarma del sistema) se probaron y se descartaron.
import { registerPlugin } from '@capacitor/core';
import { siguienteGrupo } from './registro';

export const Diag = registerPlugin('Diag');

const SIGUE = 'Sigue: Press Banca · serie 3 de 4 · 60 kg × 8';

export const cancelarTodo = () => Diag.cancelAll();

/** `cuantos` descansos de `segundos`, con `serie` segundos de serie entre uno y otro. Devuelve el número del descanso. */
export const iniciar = async ({ segundos, cuantos = 1, serie = 60 }) => {
  await cancelarTodo();
  const ahora = Date.now();
  const items = Array.from({ length: cuantos }, (_, n) => ({ id: 201 + n, plan: ahora + (n * (segundos + serie) + segundos) * 1000 }));
  const grupo = siguienteGrupo();
  await Diag.start({ grupo, finales: items.map((i) => i.plan), ids: items.map((i) => i.id), sigue: SIGUE });
  return grupo;
};

export const descansos = async () => JSON.parse((await Diag.runs()).json);

export const borrarDescansos = () => Diag.clearRuns();
