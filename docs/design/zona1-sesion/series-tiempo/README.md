# Zona 1 · Series de tiempo y barra inferior (diseño nuevo)

**v1 · 17 diciembre 2026.** Aprobado por Ilan. Complementa `../README.md`. Mockups: `W1`–`W4` (PNG + HTML con medidas, 390 px).

## Serie de tiempo en la tarjeta (sin pantalla aparte)
Todo ocurre en la tarjeta del ejercicio; no hay overlay de pantalla completa por defecto.

- **Izquierda: un cronómetro** (cuerpo, corona arriba, botón lateral; dibujo propio, SVG). Adentro, **una sola acción**:
  - lista → **play** volt; un toque inicia (con la cuenta de 5 s actual);
  - corriendo → **stop** blanco; el arco interior volt avanza con el tiempo;
  - detenida → **Repetir** (descarta ese tiempo y vuelve a lista).
- **Derecha: el tiempo grande** (`font-cond`), editable al tocarlo (`SecondsNumPad`; línea punteada = se puede tocar). Debajo, texto chico: «objetivo», «quedan · obj 0:45» o «obj 0:45 · toca para corregir». Debajo, **−15 / +15** (±1:00 desde 3:00, como hoy). Al pasar 0: suena como hoy y el número sigue en volt «+0:06»; se guarda el total.
- **`máx s`**: cronómetro hacia arriba, sin objetivo; texto «último 0:52».
- **Compañero, siempre visible debajo** (se puede elegir antes o después):
  - dificultad: tres botones **Baja** (verde) · **Media** (amarillo) · **Alta** (rojo), siempre con texto; el elegido con borde blanco;
  - FC: fila «♥ FC media ___ lpm» editable con el teclado (W4, cardio).
- **HECHA** gris hasta que haya un tiempo; luego volt. Completa con `completeTimedSet` (descanso como hoy). La dificultad/FC es opcional, como hoy.
- **Lista de series**: tiempo + puntos de dificultad (o «♥ 128») y ✓.
- Sin pausa (no existe hoy).
- Unilaterales: un set por lado, como hoy.

## Superset con un miembro de tiempo
Se muestra como tarjeta de grupo (hoy se muestra de a uno). Cuando el que toca es de tiempo, el bloque de arriba de la tarjeta es el de esta sección; en la fila del miembro, sus series como `0:45`.

## Barra inferior durante la sesión
Con el diseño nuevo y sesión activa: barra **compacta, solo íconos** (~52 px, sin etiquetas), siempre visible (no se esconde con el scroll). Al salir de la sesión vuelve a su tamaño normal.
