# Zona 1 · Series de tiempo y barra inferior (diseño nuevo)

**v1.4 · 21 diciembre 2026.** Aprobado por Ilan (v1.4: superset con un miembro de tiempo, Z1-F3). Antes: **v1.3 · 20 diciembre 2026.** Aprobado por Ilan (v1.1: opción B del reloj; v1.2: decisiones de implementación de Z1-F2; v1.3: ajustes tras probar el preview). Complementa `../README.md`. Mockups: `W1`–`W4` (PNG + HTML con medidas, 390 px).

> **Manda la sección «Cambios de la v1.3» (al final) sobre todo lo anterior** (STOP dentro del reloj, sin «✕ Cancelar», siempre temporizador, objetivo editable que se guarda en la serie, compañero por defecto). Donde un punto de arriba la contradice, está marcado con «(v1.3)».
>
> **Manda este texto sobre los mockups.** `W1`–`W4` son anteriores a la opción B: `W2` y `W3` todavía muestran el **stop** dentro del reloj y el **texto chico bajo el número grande** (`quedan · obj 0:45`, `obj 0:45 · toca para corregir`); ninguno de los dos va. Ver «Cambios de la v1.1».

## Serie de tiempo en la tarjeta (sin pantalla aparte)
Todo ocurre en la tarjeta del ejercicio; no hay overlay de pantalla completa por defecto.

- **Izquierda: un cronómetro** (cuerpo, corona arriba, botón lateral; dibujo propio, SVG). El interior cambia con el estado:
  - **reposo** → **play** volt; un toque inicia;
  - **cuenta de 5 s** → **el número de la cuenta** (5, 4, 3…); tocarlo cancela;
  - **corriendo** → el arco interior volt que avanza con el tiempo y **STOP** (v1.3; antes: punto volt sin acción): detiene **sin guardar** y deja el tiempo pendiente, como el «Detener» de la vista actual. **HECHA** sigue deteniendo y guardando de un toque;
  - **detenida con tiempo** (pendiente o ya guardado) → **Repetir** (descarta ese tiempo y vuelve a reposo; si ya había un tiempo guardado, pide confirmación como hoy: «¿Reiniciar el timer?»).
- ~~**Debajo del reloj, solo mientras corre: «✕ Cancelar»**~~ **(v1.3: se quita; ya no existe.)** Descartar un tiempo se hace con STOP y luego Repetir. Texto de la v1.1, ya sin uso: «✕ Cancelar» (chico, contorno). Descarta el tiempo en curso **sin guardar** (el mismo camino que el descarte de hoy: borra la clave del hold, suelta el Wake Lock, no escribe `seconds`) y vuelve a reposo. Fuera de «corriendo» no aparece.
- **Derecha: el tiempo grande** (`font-cond`), editable al tocarlo (`SecondsNumPad`; línea punteada = se puede tocar). **Sin texto debajo del número.** Debajo, **−15 / +15** (±1:00 desde 3:00, como hoy). Al pasar el objetivo: suena como hoy y el número pasa a **volt «+0:06»** (se guarda el total); eso es lo único que se escribe junto al número.
- **`máx s`**: cronómetro hacia arriba, sin objetivo ni «+0:06» (el número simplemente sube).
- **Compañero, siempre visible debajo** (se puede elegir antes o después):
  - dificultad: tres botones **Baja** (verde) · **Media** (amarillo) · **Alta** (rojo), siempre con texto; el elegido con borde blanco;
  - FC: fila «♥ FC media ___ lpm» editable con el teclado (W4, cardio).
- **HECHA** (el botón se sigue llamando HECHA) va **gris mientras no haya un tiempo**: en reposo sin tiempo y durante la cuenta de 5 s. **Corriendo, o con un tiempo detenido/guardado, va volt**. Corriendo, **detiene y guarda el tiempo en un toque** y completa con `completeTimedSet` (descanso como hoy): es el mismo camino de completar-con-el-hold-corriendo de hoy. La dificultad/FC es opcional, como hoy.
- **Lista de series**: tiempo + puntos de dificultad (o «♥ 128») y ✓.
- Sin pausa (no existe hoy).
- Unilaterales: un set por lado, como hoy.

## Superset con un miembro de tiempo
Se muestra como tarjeta de grupo (hoy se muestra de a uno). Cuando el que toca es de tiempo, el bloque de arriba de la tarjeta es el de esta sección; en la fila del miembro, sus series como `0:45`.

## Barra inferior durante la sesión
Con el diseño nuevo y sesión activa: barra **compacta, solo íconos** (~52 px, sin etiquetas), siempre visible (no se esconde con el scroll). Al salir de la sesión vuelve a su tamaño normal.

## Cambios de la v1.1 (opción B del reloj, decisión de Ilan)
- **Corriendo, el reloj no lleva stop**: arco volt que avanza + punto volt al centro. Se termina con **HECHA**.
- (v1.3: se quita) «✕ Cancelar» chico bajo el reloj mientras corre.
- Interior del reloj por estado: reposo → play; cuenta de 5 s → el número (tocar cancela); corriendo → arco + punto; detenida con tiempo → Repetir.
- **Sin texto bajo el número grande** (se van «objetivo», «quedan · obj 0:45», «obj 0:45 · toca para corregir» y «último 0:52»); solo queda **«+0:06»** en volt al pasar el objetivo.
- **HECHA corriendo** detiene y guarda de un toque (se resuelve así la pregunta de si debía estar deshabilitada corriendo).

## Decisiones de implementación (v1.2 · Z1-F2)
Respuestas de Ilan a las preguntas abiertas al pasar el diseño a código. La lógica del hold es **la misma** de la vista actual (`useTimedSetHold`, un solo hook para las dos vistas); la tarjeta nueva solo la dibuja.
1. ~~**−15/+15 antes de iniciar** en memoria~~ **(v1.3: reemplazado; ver «Objetivo de la serie».)** Antes de iniciar el objetivo se escribe en la serie (`goalSeconds`) y sobrevive a recargar.
2. **El número grande escribe SIEMPRE el resultado (`seconds`)**, como hoy, en cualquier estado (reposo, detenida con tiempo, guardado); el objetivo **solo** se mueve con −15/+15. En reposo sin tiempo el número muestra el objetivo, pero tocarlo abre el teclado de segundos del **resultado**. Con la cuenta o el hold corriendo el número es el tiempo en vivo y **no se edita**. Con un tiempo detenido sin confirmar, tocarlo abre el teclado con ese valor y lo guarda (descarta el pendiente y borra la clave).
3. ~~**Cronómetro / Temporizador:** una fila **«Cronómetro / Temporizador»** en la hoja «Implemento, descanso y tipo», **solo en ejercicios de tiempo**, que escribe con `setExerciseTimedMode` (la metadata de siempre; `máx s` sigue siendo cronómetro siempre). Sin elección guardada se decide por el objetivo (con objetivo, temporizador).~~ **(v1.3: se quita la fila y el modo cronómetro de la vista nueva.)**
4. **HECHA corriendo detiene y guarda** (opción B), y completa con `completeTimedSet` (descanso como hoy). El descanso **no** arranca mientras hay un hold corriendo; sí al completar con el hold corriendo (la clave ya se borró).
5. **Repetir sobre un tiempo guardado pide confirmación** («¿Reiniciar el timer?», el mismo diálogo de hoy); **nunca se borra `seconds` sin confirmar**: si se acepta, empieza la cuenta y el tiempo anterior solo se reemplaza cuando se guarda el nuevo. Repetir sobre un tiempo detenido sin confirmar lo descarta sin preguntar (como el descarte de hoy).
6. **La cuenta de 5 s va dentro del reloj** (el número 5, 4, 3…); **tocarla cancela** (sin tiempo, sin clave, Wake Lock soltado).
7. **FC:** input nativo `inputMode="numeric"` («♥ FC media ___ lpm»); escribe al salir del campo o con Enter y solo si es mayor que 0 (la misma regla de hoy).

### Bloqueo de ejercicio mientras hay un hold
La tarjeta es la dueña del hold (su Wake Lock, su tick y su clave): plegarla desmontaría el hook. Por eso, **con un hold corriendo o detenido sin confirmar, la tarjeta de ese ejercicio queda abierta** y tocar la fila de otro ejercicio **no lo abre** (aviso corto **«Tiempo en curso»** escrito en la propia fila tocada, en volt, ~2 s; no es un toast: el toast de arriba taparía la cabecera). Si por cualquier razón hay un hold en un ejercicio que no es el abierto (p. ej. quedó de la vista actual), **su fila plegada muestra el tiempo corriendo** en volt con un punto (o gris si está detenido sin confirmar). El resto de las filas se pliegan y abren como siempre. Al terminar, cancelar o confirmar el hold, el bloqueo se suelta.

### Capturas (390 px, @2x) — `../capturas/`
| | |
|---|---|
| W1 reposo | `zf2_w1_reposo.png` |
| cuenta de 5 s | `zf2_cuenta.png` |
| W2 corriendo | `zf2_w2_corriendo.png` |
| pasó el objetivo (+0:06) | `zf2_pasado_objetivo.png` |
| W3 detenida con tiempo (Repetir) | `zf2_w3_terminada.png` |
| W4 cardio (FC) | `zf2_w4_bicicleta.png` |
| bloqueo con hold corriendo | `zf2_bloqueo.png` |
| hoja con «Cronómetro / Temporizador» | `zf2_hoja_modo.png` |
| línea gris sin objetivo (cardio) | `zf2b_linea_sin_objetivo.png` |
| fila plegada de tiempo sin dibujo de carga | `zf2b_fila_sin_dibujo.png` |
| aviso «Tiempo en curso» en la fila | `zf2b_bloqueo.png` |

### Menos texto (v1.2, revisión de Ilan)
- **Línea gris de un ejercicio de tiempo:** sin «· objetivo 45 s» / «· objetivo 10 min» (el número grande ya es el objetivo): queda «Peso corporal · 1:00».
- **Aviso del bloqueo:** «Tiempo en curso», en la fila tocada (no tapa la cabecera).
- **Sin dibujo de carga** en ejercicios de tiempo, ni en la tarjeta ni en la fila plegada (Bicicleta ya no muestra la pila de placas).

## Cambios de la v1.3 (Z1-F5, ajustes tras probar el preview)
1. **Compañero siempre visible, con dificultad por defecto.** Si el ejercicio de tiempo no tiene compañero configurado se muestran Baja/Media/Alta. Mostrarlos **no escribe nada**. Al **primer toque** se guarda `companionValue` en la serie (`'1'`/`'2'`/`'3'`) y la ficha del ejercicio queda en «Dificultad» (`setExerciseCompanion('difficulty')`, solo si no tenía compañero), así el historial, la exportación y el reporte lo leen como siempre. Un ejercicio con FC no cambia su ficha.
2. **Dentro del reloj:** reposo → play · cuenta de 5 s → el número (tocar cancela) · **corriendo → STOP** (detiene sin guardar: queda pendiente, igual que el Detener de hoy; la clave del hold lleva `stoppedAt`) · con tiempo → Repetir. **Se quita «✕ Cancelar».** **HECHA** sigue guardando, también corriendo. Repetir sobre un tiempo detenido sin confirmar lo descarta; sobre uno guardado pide «¿Reiniciar el timer?».
3. **Siempre temporizador.** Fuera la fila «Cronómetro / Temporizador» de la hoja y el modo cronómetro de la vista nueva (la elección guardada en la ficha se ignora ahí; la vista actual no cambia). Al pasar el objetivo sigue «+0:06» en volt. **Solo `máx s` cuenta hacia arriba**, y también una serie **sin objetivo**.
4. **Objetivo de la serie (`goalSeconds`).** Objetivo efectivo: **`goalSeconds` → `targetSeconds` (Coach) → último registro → sin objetivo.** Sin objetivo (se quita el 0:30 por defecto, que era una meta inventada; la vista actual lo conserva): el reloj cuenta hacia arriba desde 0:00, sin pitido, como `máx s`; en reposo el número grande muestra **0:00** y tocarlo permite escribir un objetivo, y con objetivo escrito pasa a temporizador.
   - **En reposo, tocar el número grande edita el OBJETIVO** de esa serie (teclado de segundos, «OBJETIVO»). **Con un tiempo hecho o detenido, corrige el RESULTADO.** Con la cuenta o el hold corriendo el número no se edita. En `máx s` (sin objetivo) el teclado escribe el resultado.
   - **Tocar una serie de la lista escribe su resultado** (registrar un tiempo hecho sin usar el reloj).
   - **−15/+15 en reposo y el objetivo escrito a mano** se guardan en `goalSeconds` de la serie actual **y de las siguientes sin hacer** del ejercicio; **las hechas no se tocan**. Desde «sin objetivo», −15 no hace nada y +15 deja 0:15. Con un tiempo hecho o detenido no se muestran (el número es el resultado).
   - **Corriendo, ±15 ajusta solo ese hold** (`targetAdjust` de la clave, como hoy); no toca `goalSeconds`. Sin objetivo no hay ±15 corriendo.
   - **«+ Serie» hereda `goalSeconds`** de la serie anterior.
   - **Dónde vive:** campo nuevo de la serie `goalSeconds` (segundos). Es **de la sesión en curso**: `stripRuntimeFields` lo quita (no viaja a plantillas ni a la sesión siguiente, igual que `seconds` y `companionValue`). **`targetSeconds`, `planned`, `plannedRpe` y `coachPlan` no se tocan nunca**; **al sustituir un ejercicio (`exerciseSwap`) `goalSeconds` se descarta igual que `targetSeconds`** (es el objetivo de ese ejercicio: Plancha 1:00 no pasa a Bicicleta) y **volver al original no lo restaura** (sí restaura el plan del Coach); la exportación de sesión, el CONTEXTO PARA COACH y el reporte de bloque **no lo leen** (prueba: `tests/goalSecondsInert.test.js`, misma salida con y sin el campo). Se guarda con la sesión (Dexie) y **sobrevive a recargar**.

### Capturas v1.3 (390 px, @2x) — `../capturas/`
| | |
|---|---|
| reposo con objetivo del Coach | `zf5_reposo.png` |
| corriendo con STOP | `zf5_corriendo_stop.png` |
| detenida (pendiente) con Repetir | `zf5_pendiente.png` |
| sin objetivo (0:00) | `zf5_sin_objetivo.png` |
| teclado «OBJETIVO» | `zf5_teclado_objetivo.png` |
| compañero por defecto (ejercicio sin compañero) | `zf5_companero_defecto.png` |
| hoja sin la fila de modo | `zf5_hoja_sin_modo.png` |

## Superset con un miembro de tiempo — implementado (v1.4 · Z1-F3)
Es **una tarjeta de grupo** como la de los supersets de reps (DUETO / TRÍO · ronda N de M, cadena y ⋯, una fila por miembro, «Descanso al terminar X · m:ss» del último, «Finalizar superset»). Se quita el caso especial de antes («con un ejercicio por tiempo los miembros van de a uno»).
- **Cuando toca un miembro de tiempo**, arriba va **el bloque del reloj** de este documento (reloj, tiempo grande, −15/+15, compañero, objetivo `goalSeconds`) en lugar del peso grande, **sin dibujo de carga**. Cuando toca uno de reps, arriba va su peso grande como siempre.
- **HECHA · SIGUE X** igual que en reps: el nombre del que sigue sale de las mismas reglas de turno; la última serie del grupo dice solo «HECHA». Gris sin tiempo y en la cuenta; volt corriendo o con tiempo; corriendo detiene, guarda y pasa el turno. Completa con `completeTimedSet`.
- **Descanso:** solo tras el último miembro de la ronda (el que diga «Descanso al terminar X»), con su `restSeconds`; **no arranca mientras hay un hold corriendo** y sí al completar con el hold corriendo. Desmarcar un tiempo hecho no arranca descanso.
- **Fila del miembro de tiempo:** sus series como **`0:45`** (el tiempo real una vez hecha; si no, el objetivo de esa serie: `goalSeconds` → `targetSeconds`), con ✓ (tocarlo la desmarca). **Tocar una serie escribe su resultado** con el teclado de segundos. La hoja del miembro (nombre, series, + Serie) lista tiempos con sus puntos de dificultad o «♥ FC», no peso × reps.
- **Un hold corriendo en el miembro de tiempo bloquea el cambio de ejercicio** igual que en el ejercicio suelto (la tarjeta del grupo queda abierta; «Tiempo en curso» en la fila tocada). Cada miembro de tiempo tiene su propio bloque: al pasar el turno el reloj, el objetivo y el compañero parten limpios.

### Capturas v1.4 (390 px, @2x) — `../capturas/`
| | |
|---|---|
| toca A (reps): HECHA · SIGUE B | `zf3_turno_reps.png` |
| toca B (tiempo): bloque del reloj arriba, HECHA · SIGUE A, series `0:45` | `zf3_turno_tiempo.png` |
| B corriendo | `zf3_tiempo_corriendo.png` |
| bloqueo con el hold corriendo | `zf3_bloqueo.png` |
| hoja de series del miembro de tiempo | `zf3_hoja_miembro.png` |
