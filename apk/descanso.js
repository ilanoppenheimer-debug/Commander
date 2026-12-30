// Las dos variantes que quedan del aviso de fin de descanso (A, el plugin de notificaciones, se descartó).
//  B: notificación propia con cronómetro + setAlarmClock (Java).
//  C: servicio en primer plano propio, con setAlarmClock de respaldo (Java).
import { registerPlugin } from '@capacitor/core';
import { siguienteGrupo } from './registro';

export const Diag = registerPlugin('Diag');

const SIGUE = 'Sigue: Press Banca · serie 3 de 4 · 60 kg × 8';
const BASE = { B: 100, C: 200 };

export const cancelarTodo = () => Diag.cancelAll();

/** `cuantos` descansos de `segundos`, con `serie` segundos de serie entre uno y otro. Devuelve el número del descanso. */
export const iniciar = async ({ variante, segundos, volumen, cuantos = 1, serie = 60 }) => {
  await cancelarTodo();
  const ahora = Date.now();
  const items = Array.from({ length: cuantos }, (_, n) => ({ id: BASE[variante] + n + 1, plan: ahora + (n * (segundos + serie) + segundos) * 1000 }));
  const grupo = siguienteGrupo();
  await Diag.start({ variante, grupo, finales: items.map((i) => i.plan), ids: items.map((i) => i.id), sigue: SIGUE, volumen });
  return grupo;
};

export const descansos = async () => JSON.parse((await Diag.runs()).json);

export const borrarDescansos = () => Diag.clearRuns();
