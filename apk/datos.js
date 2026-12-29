// Datos inventados para la app de prueba. Solo se cargan sobre una base sin sesiones ni plantillas.
import { db } from '../src/db/database';
import { saveRoutine } from '../src/db/repository';

const serie = (weight, reps, completed) => ({ type: 'normal', weight: String(weight), reps: String(reps), rpe: completed ? '8' : '', completed });
const ejercicio = (name, equipment, weight, reps, completed) => ({
  id: `ex-${name}`, name, equipment, restSeconds: 90,
  sets: [1, 2, 3].map((n) => ({ id: `${name}-${n}`, ...serie(weight, reps, completed) })),
});

const PLANTILLAS = [
  ['prueba-empuje', 'Empuje de prueba', [['Press Banca', 'barbell', 60, 8], ['Press Militar', 'barbell', 35, 8]]],
  ['prueba-pierna', 'Pierna de prueba', [['Sentadilla', 'barbell', 80, 5], ['Peso Muerto Rumano', 'barbell', 70, 8]]],
];

export const cargarDatos = async () => {
  if ((await db.history.count()) || (await db.routines.count())) return 'Ya hay datos: no se cargó nada';
  for (const [id, name, ejs] of PLANTILLAS) {
    await saveRoutine({ id, name, exercises: ejs.map((e) => ejercicio(...e, false)), createdAt: new Date().toISOString() });
    for (let semana = 1; semana <= 3; semana++) {
      const completedAt = new Date(Date.now() - semana * 7 * 86_400_000).toISOString();
      await db.history.add({
        historyId: `${id}-${semana}`, id: `${id}-${semana}`, name, completedAt, startedAt: completedAt,
        exercises: ejs.map((e) => ejercicio(e[0], e[1], e[2] - semana * 2.5, e[3], true)),
      });
    }
  }
  return 'ok';
};
