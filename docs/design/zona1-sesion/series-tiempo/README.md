# Zona 1 · Series de tiempo y barra inferior (diseño nuevo)

**v1.2 · 18 diciembre 2026.** Aprobado por Ilan (v1.1: opción B del reloj; v1.2: decisiones de implementación de Z1-F2). Complementa `../README.md`. Mockups: `W1`–`W4` (PNG + HTML con medidas, 390 px).

> **Manda este texto sobre los mockups.** `W1`–`W4` son anteriores a la opción B: `W2` y `W3` todavía muestran el **stop** dentro del reloj y el **texto chico bajo el número grande** (`quedan · obj 0:45`, `obj 0:45 · toca para corregir`); ninguno de los dos va. Ver «Cambios de la v1.1».

## Serie de tiempo en la tarjeta (sin pantalla aparte)
Todo ocurre en la tarjeta del ejercicio; no hay overlay de pantalla completa por defecto.

- **Izquierda: un cronómetro** (cuerpo, corona arriba, botón lateral; dibujo propio, SVG). El interior cambia con el estado:
  - **reposo** → **play** volt; un toque inicia;
  - **cuenta de 5 s** → **el número de la cuenta** (5, 4, 3…); tocarlo cancela;
  - **corriendo** → **el arco interior volt que avanza con el tiempo y un punto volt al centro**. **No hay stop ni ninguna acción adentro**: el hold se termina con **HECHA** (detiene y guarda de un toque);
  - **detenida con tiempo** (pendiente o ya guardado) → **Repetir** (descarta ese tiempo y vuelve a reposo; si ya había un tiempo guardado, pide confirmación como hoy: «¿Reiniciar el timer?»).
- **Debajo del reloj, solo mientras corre: «✕ Cancelar»** (chico, contorno). Descarta el tiempo en curso **sin guardar** (el mismo camino que el descarte de hoy: borra la clave del hold, suelta el Wake Lock, no escribe `seconds`) y vuelve a reposo. Fuera de «corriendo» no aparece.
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
- **«✕ Cancelar» chico bajo el reloj mientras corre** (descarta sin guardar y vuelve a reposo).
- Interior del reloj por estado: reposo → play; cuenta de 5 s → el número (tocar cancela); corriendo → arco + punto; detenida con tiempo → Repetir.
- **Sin texto bajo el número grande** (se van «objetivo», «quedan · obj 0:45», «obj 0:45 · toca para corregir» y «último 0:52»); solo queda **«+0:06»** en volt al pasar el objetivo.
- **HECHA corriendo** detiene y guarda de un toque (se resuelve así la pregunta de si debía estar deshabilitada corriendo).

## Decisiones de implementación (v1.2 · Z1-F2)
Respuestas de Ilan a las preguntas abiertas al pasar el diseño a código. La lógica del hold es **la misma** de la vista actual (`useTimedSetHold`, un solo hook para las dos vistas); la tarjeta nueva solo la dibuja.
1. **−15/+15 antes de iniciar:** se guardan **en memoria por serie** y, al iniciar, pasan a la clave del hold como `targetAdjust` (igual que si se hubieran tocado corriendo). Recargar antes de iniciar los pierde; después de iniciar se restauran. Nunca tocan `targetSeconds`, `planned` ni el historial.
2. **El número grande escribe SIEMPRE el resultado (`seconds`)**, como hoy, en cualquier estado (reposo, detenida con tiempo, guardado); el objetivo **solo** se mueve con −15/+15. En reposo sin tiempo el número muestra el objetivo, pero tocarlo abre el teclado de segundos del **resultado**. Con la cuenta o el hold corriendo el número es el tiempo en vivo y **no se edita**. Con un tiempo detenido sin confirmar, tocarlo abre el teclado con ese valor y lo guarda (descarta el pendiente y borra la clave).
3. **Cronómetro / Temporizador:** una fila **«Cronómetro / Temporizador»** en la hoja «Implemento, descanso y tipo», **solo en ejercicios de tiempo**, que escribe con `setExerciseTimedMode` (la metadata de siempre; `máx s` sigue siendo cronómetro siempre). Sin elección guardada se decide por el objetivo (con objetivo, temporizador).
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
