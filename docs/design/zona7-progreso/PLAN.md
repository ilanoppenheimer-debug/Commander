# Zona 7 — Progreso

**Estado: por implementar.** Aprobado por Ilan (24 diciembre 2026). Mockup: `progreso.png` / `progreso.html`. En lo visual manda el mockup; en el comportamiento, este texto. Solo con «Diseño nuevo»; con el viejo, 0 diff.

**Qué es:** la pestaña Progreso de Historial. Reemplaza tres pantallas: Tendencias (`TrendList`), el modal Progreso 1RM (`TrendModal`) y **Mis 1RM**, que sale de Fuerza. Muestra datos, no los interpreta: sin récords marcados, sin «+15 en 10 semanas».

## 1. Elegir el ejercicio
- Arriba, los fijados, en filas que se envuelven, y «Otros ▾». Son los de `tracked1RM`, con la misma regla de `favoritosDe1RM`.
- Al abrir: el último que miraste en esta visita; si no, el primer fijado. Uno elegido en «Otros» que no está fijado se agrega a la fila mientras lo miras.
- **«Otros ▾»** es una hoja con buscador (sin tildes ni mayúsculas) y **todos** los ejercicios del historial, también los de peso corporal y tiempo, por número de sesiones. Cada variante de implemento va aparte cuando el nombre tiene más de una, como hoy en `trendEntries`.
- **La estrella fija o quita** un ejercicio. Tocar el nombre lo abre; tocar la estrella no. Es el reemplazo de «Editar» en Mis 1RM: sin esto, al sacar esa pantalla no habría dónde marcarlos.
  - La marca es por nombre (`setTracked1RM`), igual que hoy: vale para todas las variantes.
  - **La primera vez** que se toca una estrella, los que se estaban mostrando por defecto se marcan también; si no, desaparecerían de la fila.

## 2. Con 1RM (barra, mancuerna, Smith, landmine)
- **El número grande es el mismo que recibe el Coach:** `computeExercise1RM` con 12 semanas e igual redondeo que `buildExerciseShareText`. No es el último punto de la curva; pueden diferir. Sin series válidas en 12 semanas: «—».
- «Mejor X · fecha»: el punto más alto de la curva **en todo el historial**, sin depender del período.
- Curva: `buildTrendPoints`, sin tocar el cálculo. Período 3 meses · 1 año · Todo. El eje horizontal va por **fecha real**, no por número de sesión. Con un punto: solo el punto. Sin puntos en el período: «Sin series en este período».
- Tocar la curva muestra fecha y valor del punto más cercano; no abre nada.

## 3. Máquina y polea
Igual, sin número grande: en su lugar «Referencia de esta máquina», como hoy.

## 4. Peso corporal y tiempo
Hoy no aparecen en ninguna parte. Sin número ni curva: solo la lista.

## 5. La lista: Recientes | Mejores
- Una fila por sesión. Tocarla abre el detalle; al volver, el mismo ejercicio, la misma pestaña y la misma posición.
- **Con 1RM, máquina y polea:** la mejor serie de esa sesión, su RPE y, a la derecha, su estimado, si lo tiene.
- **Peso corporal:** todas las series («PC × 8 · 8 · 7»; con lastres distintos, cada una con el suyo) y el RPE más alto.
- **Tiempo:** la serie más larga, con su FC o dificultad según lo guardado en la serie (zona 6, H1).
- **Mejores:** la mejor serie de cada sesión, ordenadas de mayor a menor. Con 1RM, por estimado; peso corporal, por lastre y después reps; tiempo, por duración. A igualdad, la más reciente. Las 10 primeras.
- **Recientes:** 20, y «Ver más». Las dos listas usan todo el historial, no el período de la curva.
- Solo series hechas; sin calentamiento, salvo que la sesión no tenga otra cosa. Una serie sin peso anotado en un ejercicio con barra dice «— × 5», no «PC».

## 6. Enviar al Coach
El ícono de arriba manda el ejercicio con `sendExerciseToCoach`. Texto exportado: 0 diff.

## 7. Lo que se conecta
- La curva del detalle de una sesión abre esta misma vista encima del detalle, sin las fichas de arriba y con «volver».
- **Fuerza queda solo como calculadora** con el diseño nuevo: sin el selector Mis 1RM | Calculadora. «Calcular series de trabajo» se conserva: en Progreso, tocar el número grande abre la calculadora con ese ejercicio y ese 1RM.
- El ajuste «Ordenar por» de Mis 1RM deja de usarse con el diseño nuevo. No se borra: el viejo lo lee y va en los respaldos.

## Qué no cambia
Cálculos de 1RM, textos exportados, schema y datos. Lo único que se escribe son las estrellas.

## Cortes (un PR cada uno, base main)
- **P1 — Datos:** funciones puras para las listas y la primera estrella, con pruebas. Sin cambio visible.
- **P2 — Pantalla** (secciones 1 a 6).
- **P3 — Conexiones** (sección 7). Mis 1RM se saca aquí, cuando P2 ya esté mergeado.

## Pruebas
- Diseño viejo: goldens 0 diff.
- El número grande es idéntico al que sale en el texto para el Coach, con varios historiales.
- Un nombre con dos implementos, uno renombrado, series sin RPE, sin peso y sin `completed`, sesiones importadas de Strong.
- 500 sesiones: medir abrir la pestaña y cambiar de ejercicio.
- Capturas a 360×640 y 360×760 de cada tipo, con nombre largo, un solo registro y ninguno.
