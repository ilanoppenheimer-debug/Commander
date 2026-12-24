// @vitest-environment jsdom
// Zona 7 · P1: los datos de Progreso. Historiales inventados.
import { describe, it, expect, beforeEach } from 'vitest';
import * as P from '../src/utils/progresoData.js';
import { buildExerciseShareText } from '../src/utils/exerciseHistoryLines.js';
import { computeExercise1RM } from '../src/utils/strengthMath.js';
import { saveExerciseMeta, getTracked1RM, setTracked1RM } from '../src/constants/exerciseMetadata.js';
import { trendEntries } from '../src/utils/trendData.js';

const DIA = 86400000;
const hace = (d) => new Date(Date.now() - d * DIA).toISOString();
const s = (weight, reps, rpe = 8, extra = {}) => ({ type: 'normal', weight, reps, rpe, completed: true, ...extra });
const sesion = (dias, ...exercises) => ({ historyId: `h${dias}`, completedAt: hace(dias), exercises });
const ex = (name, equipment, ...sets) => ({ name, ...(equipment ? { equipment } : {}), sets });

const HISTORIA = [
  sesion(3, ex('Sentadilla', 'barbell', s(60, 5, 0, { type: 'warmup' }), s(100, 4), s(105, 2, 9)), ex('Dominadas', 'bodyweight', s('', 8), s('', 8), s(5, 6, 9)), ex('Bicicleta', 'machine', { seconds: '1200', companionValue: '142' }, { seconds: '600' })),
  sesion(10, ex('sentadilla', 'barbell', s(97.5, 4), s(97.5, 4, '')), ex('Curl', 'barbell', s(30, 10)), ex('Press Banca', 'barbell', s(70, 5)), ex('Remo', 'cable', s(70, 10))),
  sesion(20, ex('Sentadilla', 'barbell', s(105, 3, 8.5)), ex('Curl', 'dumbbell', s(14, 12)), ex('Press Banca', 'barbell', s('', 5)), ex('Peso Muerto', 'barbell', s(120, 3))),
  sesion(200, ex('Sentadilla', 'barbell', s(130, 3, 9)), ex('Peso Muerto', 'barbell', s(140, 2)), ex('Swing', 'kettlebell', s(24, 15))),
  // Importada de Strong: sin implemento, sin `completed`.
  { historyId: 'st', completedAt: hace(400), source: 'strong', exercises: [{ name: 'Press Banca', sets: [{ weight: 80, reps: 5 }] }] },
  sesion(5, ex('Press Banca', 'barbell', s(75, 5), s(80, 3, 8, { completed: false }))),
];
const entrada = (label, h = HISTORIA) => P.ejercicios(h).find((e) => e.label === label);

beforeEach(() => {
  localStorage.clear?.();
  saveExerciseMeta('Bicicleta', { measurement: 'time', companion: 'hr' });
});

describe('la lista de ejercicios', () => {
  it('todos, también peso corporal y tiempo; con dos implementos va separado; por sesiones', () => {
    const e = P.ejercicios(HISTORIA);
    expect(e.map((x) => [x.label, x.kind, x.count])).toEqual([
      ['Press Banca', 'comparable', 4], ['Sentadilla', 'comparable', 4], ['Peso Muerto', 'comparable', 2],
      ['Bicicleta', 'tiempo', 1], ['Curl · barra', 'comparable', 1], ['Curl · mancuerna', 'comparable', 1], ['Dominadas', 'corporal', 1], ['Remo', 'reference', 1], ['Swing', 'otro', 1],
    ]);
  });
  it('en lo que se grafica coincide con trendEntries: mismo nombre, implemento y clase', () => {
    const nuevos = P.ejercicios(HISTORIA);
    for (const t of trendEntries(HISTORIA)) {
      expect(nuevos.find((x) => x.label === t.label)).toMatchObject({ name: t.name, equipment: t.equipment, kind: t.kind });
    }
  });
  it('buscar sin tildes ni mayúsculas', () => {
    expect(P.buscar(P.ejercicios(HISTORIA), 'PRÉSS').map((x) => x.label)).toEqual(['Press Banca']);
  });
});

describe('estrellas', () => {
  const nombres = () => P.fijados(HISTORIA).map((e) => e.label);
  it('sin marcas, los tres de barra o mancuerna más repetidos', () => {
    expect(nombres()).toEqual(['Sentadilla', 'Press Banca', 'Curl · barra', 'Curl · mancuerna']); // el orden de favoritosDe1RM
  });
  it('la primera estrella conserva los que se veían', () => {
    expect(P.alternarEstrella(HISTORIA, 'Dominadas')).toBe(true);
    expect(nombres()).toEqual(['Curl · barra', 'Curl · mancuerna', 'Dominadas', 'Press Banca', 'Sentadilla']);
    expect(getTracked1RM('Peso Muerto')).toBeUndefined();
  });
  it('la primera estrella puede quitar uno de los de por defecto, y los otros quedan', () => {
    expect(P.alternarEstrella(HISTORIA, 'Press Banca')).toBe(false);
    expect(nombres()).toEqual(['Curl · barra', 'Curl · mancuerna', 'Sentadilla']);
  });
  it('con marcas, solo cambia la tocada', () => {
    setTracked1RM('Peso Muerto', true);
    P.alternarEstrella(HISTORIA, 'Sentadilla'); P.alternarEstrella(HISTORIA, 'Peso Muerto');
    expect(nombres()).toEqual(['Sentadilla']);
    expect(getTracked1RM('Press Banca')).toBeUndefined();
  });
});

describe('el número grande es el del Coach', () => {
  const variado = [
    ...HISTORIA,
    sesion(1, ex('Press Banca', 'dumbbell', s(30, 8))),
    sesion(2, ex('Fondos', 'bodyweight', s(20, 5))), sesion(30, ex('Fondos', 'barbell', s(40, 5))),
    sesion(2, { name: 'Hip Thrust', sets: [s(90, 5)] }), sesion(9, ex('Hip Thrust', 'barbell', s(100, 5))),
    sesion(100, ex('Militar', 'barbell', s(50, 5))),
    sesion(4, ex('Zancada', 'smith', s(62.5, 7, 7.5))),
  ];
  it.each([[HISTORIA], [variado]])('en cada ejercicio, igual a la línea del texto; y con 1RM, al cálculo redondeado a 0,5', (h) => {
    let conNumero = 0;
    for (const e of P.ejercicios(h)) {
      const texto = buildExerciseShareText(e.name, h, { equipment: e.equipment });
      const linea = texto?.split('\n').find((l) => l.startsWith('1RM estimado'));
      const n = P.numeroDelCoach(h, e);
      expect(n == null ? undefined : `1RM estimado: ${n} kg`).toBe(linea?.split(' (N=')[0]);
      if (n != null) { conNumero++; expect(n).toBe(Math.round(computeExercise1RM(e.name, h, { weeksBack: 12, equipment: e.equipment }).current1RM * 2) / 2); }
    }
    expect(conNumero).toBeGreaterThan(3);
  });
  it('null si no hay series válidas en 12 semanas, o si el Coach no lo recibe', () => {
    expect(P.numeroDelCoach(variado, entrada('Militar', variado))).toBeNull();
    expect(P.numeroDelCoach(variado, entrada('Hip Thrust', variado))).toBeNull(); // la última no dice implemento: el texto no lo trae
    expect(P.numeroDelCoach(HISTORIA, entrada('Dominadas'))).toBeNull();
  });
});

describe('curva y listas', () => {
  const de = (label) => { const e = entrada(label); const puntos = P.curva(HISTORIA, e); return { e, puntos, filas: P.filas(HISTORIA, e, puntos) }; };
  const corta = (f) => [f.mejor.weight, f.mejor.reps, f.est];

  it('mejor punto de toda la historia; el período filtra por fecha', () => {
    const { puntos } = de('Sentadilla');
    expect(puntos).toHaveLength(4);
    expect(P.mejorPunto(puntos).est1RM).toBe(Math.max(...puntos.map((p) => p.est1RM)));
    expect(P.enPeriodo(puntos, '3m')).toHaveLength(3);
    expect(P.enPeriodo(puntos, '1a')).toHaveLength(4);
    expect(P.enPeriodo(puntos, 'todo')).toHaveLength(4);
  });

  it('mejor punto a igualdad: el más reciente', () => {
    expect(P.mejorPunto([{ est1RM: 100, n: 1 }, { est1RM: 100, n: 2 }, { est1RM: 90, n: 3 }]).n).toBe(2);
  });

  it('una fila por sesión, sin calentamiento; la mejor serie es la del estimado del día', () => {
    const { filas, puntos } = de('Sentadilla');
    expect(filas.map((f) => f.series.length)).toEqual([2, 2, 1, 1]);
    for (const f of filas) expect(puntos.map((p) => p.est1RM)).toContain(f.est);
    expect(corta(filas[0])).toEqual([100, 4, filas[0].est]); // 100×4@8 estima más que 105×2@9
    expect(filas[0].rpe).toBe(9);
  });

  it('sin series no hechas; sin estimado queda la de más peso; sin peso no inventa', () => {
    const { filas } = de('Press Banca');
    expect(filas[0].series.map((x) => x.weight)).toEqual([75]); // el 80 sin marcar no cuenta
    expect(filas.map((f) => [f.mejor.weight, f.est == null])).toEqual([[75, false], [70, false], ['', true], [80, true]]); // la importada sin implemento no está en la curva, como hoy
  });

  it('una serie con peso y sin reps no le gana a una hecha', () => {
    const h = [sesion(1, ex('Dominadas', 'bodyweight', s(5, 6), s(20, '')))];
    const [f] = P.filas(h, P.ejercicios(h)[0]);
    expect([f.mejor.reps, f.series.length]).toEqual([6, 1]);
  });

  it('solo calentamiento: se muestra igual', () => {
    const h = [sesion(1, ex('X', 'barbell', s(20, 10, 0, { type: 'warmup' })))];
    expect(P.filas(h, P.ejercicios(h)[0])[0].series).toHaveLength(1);
  });

  it('Mejores: por estimado; peso corporal por lastre y reps; tiempo por duración; empate, la más reciente; 10', () => {
    const { e, filas } = de('Sentadilla');
    const est = P.mejores(filas, e).map((f) => f.est);
    expect(est).toEqual([...est].sort((a, b) => b - a));
    const h = Array.from({ length: 12 }, (_, i) => sesion(i + 1, ex('Dominadas', 'bodyweight', s(i === 7 ? 10 : '', i % 3 === 0 ? 9 : 7))));
    const d = P.ejercicios(h)[0];
    const top = P.mejores(P.filas(h, d), d);
    expect(top).toHaveLength(10);
    expect(top.slice(0, 3).map((f) => f.sesion.historyId)).toEqual(['h8', 'h1', 'h4']);
    const t = [sesion(1, ex('Bicicleta', 'machine', { seconds: 60 })), sesion(2, ex('Bicicleta', 'machine', { seconds: 90 }, { seconds: 30 }))];
    const b = P.ejercicios(t)[0];
    expect(P.mejores(P.filas(t, b), b).map((f) => f.mejor.seconds)).toEqual([90, 60]);
  });

  it('no escribe nada', () => {
    const antes = JSON.stringify([HISTORIA, { ...localStorage }]);
    for (const e of P.ejercicios(HISTORIA)) { P.numeroDelCoach(HISTORIA, e); P.filas(HISTORIA, e); }
    P.fijados(HISTORIA);
    expect(JSON.stringify([HISTORIA, { ...localStorage }])).toBe(antes);
  });
});
