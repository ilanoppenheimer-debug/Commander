# Zona 1 · Series de tiempo y barra inferior (diseño nuevo)

**v1.1 · 17 diciembre 2026.** Aprobado por Ilan (v1.1: opción B del reloj). Complementa `../README.md`. Mockups: `W1`–`W4` (PNG + HTML con medidas, 390 px).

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
