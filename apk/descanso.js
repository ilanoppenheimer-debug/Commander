// Las tres variantes del aviso de fin de descanso.
//  A: @capacitor/local-notifications (alarma exacta del plugin).
//  B: notificación propia con cronómetro + setAlarmClock (Java).
//  C: servicio en primer plano propio (Java).
import { registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { hora } from './registro';

export const Diag = registerPlugin('Diag');

const SIGUE = 'Sigue: Press Banca · serie 3 de 4 · 60 kg × 8';
const CLAVE_A = 'diag:descansosA';
const BASE = { A: 300, B: 100, C: 200 };
const FIJA_A = 30;

const leerA = () => { try { return JSON.parse(localStorage.getItem(CLAVE_A)) || []; } catch { return []; } };
const guardarA = (l) => localStorage.setItem(CLAVE_A, JSON.stringify(l));

export const prepararA = async () => {
  await LocalNotifications.registerActionTypes({
    types: [
      { id: 'DESCANSO', actions: [{ id: 'saltar', title: 'Saltar' }, { id: 'mas15', title: '+15' }] },
      { id: 'FIN', actions: [{ id: 'apagar', title: 'Apagar' }] },
    ],
  });
  await LocalNotifications.createChannel({ id: 'cuenta-a', name: 'A: descanso en curso', importance: 2, visibility: 1 });
  await LocalNotifications.createChannel({ id: 'fin-a', name: 'A: fin del descanso', importance: 5, visibility: 1, sound: 'fin.wav', vibration: true });
  await LocalNotifications.addListener('localNotificationActionPerformed', accionA);
};

const programarA = async (items) => {
  await LocalNotifications.schedule({
    notifications: items.map((i) => ({
      id: i.id, title: 'Descanso terminado (A)', body: SIGUE, channelId: 'fin-a', actionTypeId: 'FIN',
      schedule: { at: new Date(i.plan), allowWhileIdle: true },
    })),
  });
  await LocalNotifications.schedule({
    notifications: [{ id: FIJA_A, title: `Descanso hasta ${hora(items[0].plan)} (A)`, body: SIGUE, channelId: 'cuenta-a', actionTypeId: 'DESCANSO', ongoing: true, autoCancel: false }],
  });
};

async function accionA({ actionId, notification }) {
  const lista = leerA();
  // La fija actúa sobre el primer pendiente; la de término, sobre el suyo.
  const fila = notification.id === FIJA_A ? [...lista].reverse().find((r) => !r.real && r.plan > Date.now()) : lista.findLast((r) => r.id === notification.id);
  if (!fila || actionId === 'tap') return;
  fila.eventos.push(actionId);
  if (actionId === 'saltar') await LocalNotifications.cancel({ notifications: [{ id: fila.id }, { id: FIJA_A }] });
  if (actionId === 'mas15') {
    await LocalNotifications.cancel({ notifications: [{ id: fila.id }, { id: FIJA_A }] });
    fila.plan += 15000;
    await programarA([fila]);
  }
  if (actionId === 'apagar') await LocalNotifications.cancel({ notifications: [{ id: fila.id }] });
  guardarA(lista);
}

export const cancelarTodo = async () => {
  await completarA(); // antes de vaciar la bandeja, se anota la hora real de lo que ya sonó
  const pendientes = (await LocalNotifications.getPending()).notifications;
  if (pendientes.length) await LocalNotifications.cancel({ notifications: pendientes.map((n) => ({ id: n.id })) });
  await Diag.cancelAll();
};

/** `cuantos` descansos de `segundos`, con `serie` segundos de serie entre uno y otro. */
export const iniciar = async ({ variante, segundos, volumen, cuantos = 1, serie = 60 }) => {
  await cancelarTodo();
  const ahora = Date.now();
  const items = Array.from({ length: cuantos }, (_, n) => ({ id: BASE[variante] + n + 1, plan: ahora + (n * (segundos + serie) + segundos) * 1000 }));
  if (variante === 'A') {
    guardarA([...leerA(), ...items.map((i) => ({ variante: 'A', ...i, eventos: [] }))]);
    await programarA(items);
  } else {
    await Diag.start({ variante, finales: items.map((i) => i.plan), ids: items.map((i) => i.id), sigue: SIGUE, volumen });
  }
};

/** A no avisa a la app cuando suena: la hora real se lee de la notificación que quedó en la bandeja. */
const completarA = async () => {
  const lista = leerA();
  const enBandeja = JSON.parse((await Diag.delivered()).json);
  for (const n of enBandeja) {
    const fila = lista.findLast((r) => r.id === n.id);
    if (fila && !fila.real && n.hora >= fila.plan - 5000) fila.real = n.hora;
  }
  guardarA(lista);
  return lista;
};

export const descansos = async () => [...(await completarA()), ...JSON.parse((await Diag.runs()).json)].sort((a, b) => a.plan - b.plan);

export const borrarDescansos = async () => { guardarA([]); await Diag.clearRuns(); };
